// fix_prisma_gen.js — fix .env + run prisma generate + restart PM2
const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 120000
};

const remoteAppDir = '/root/cuanflix_v2_deploy';

function runRemote(conn, cmd, label) {
  return new Promise((resolve, reject) => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      stream.on('close', (code) => {
        // Don't fail on non-zero for informational commands
        resolve(code);
      }).on('data', (data) => {
        process.stdout.write(data.toString());
      }).stderr.on('data', (data) => {
        process.stderr.write(data.toString());
      });
    });
  });
}

const conn = new Client();

conn.on('ready', async () => {
  console.log('SSH connected.\n');
  try {
    // Step 1: Fix .env with correct values
    console.log('=== STEP 1: Fix .env ===');
    const fixEnvCmds = [
      `cd ${remoteAppDir}`,
      `sed -i 's|DATABASE_URL=.*|DATABASE_URL="postgresql://cuanflix_user:cuanflix_secure_pass_2026@localhost:5432/cuanflix?schema=public"|g' .env`,
      `grep -q "NEXTAUTH_URL" .env && sed -i 's|NEXTAUTH_URL=.*|NEXTAUTH_URL="https://cuanflix.site"|g' .env || echo 'NEXTAUTH_URL="https://cuanflix.site"' >> .env`,
      `grep -q "AUTH_URL" .env && sed -i 's|AUTH_URL=.*|AUTH_URL="https://cuanflix.site"|g' .env || echo 'AUTH_URL="https://cuanflix.site"' >> .env`,
      `sed -i 's|NEXT_PUBLIC_APP_URL=.*|NEXT_PUBLIC_APP_URL="https://cuanflix.site"|g' .env`,
      `echo "--- .env DB/URL vars ---"`,
      `grep -E "DATABASE_URL|NEXTAUTH_URL|AUTH_URL|NEXT_PUBLIC_APP_URL" .env`
    ].join(' && ');
    await runRemote(conn, fixEnvCmds);

    // Step 2: Run prisma generate on server (CRITICAL - generates client with correct hash)
    console.log('\n=== STEP 2: npx prisma generate ===');
    await runRemote(conn, `cd ${remoteAppDir} && npx prisma generate 2>&1`);

    // Step 3: Verify Prisma client exists
    console.log('\n=== STEP 3: Verify @prisma/client ===');
    await runRemote(conn, `ls ${remoteAppDir}/node_modules/@prisma/client/ | head -10`);
    await runRemote(conn, `ls ${remoteAppDir}/node_modules/.prisma/client/ | head -10 || echo "No .prisma/client found"`);

    // Step 4: Stop PM2 and restart
    console.log('\n=== STEP 4: Restart PM2 ===');
    await runRemote(conn, 'pm2 kill || true');
    await new Promise(r => setTimeout(r, 2000));
    await runRemote(conn, `fuser -k 3001/tcp 2>/dev/null || true`);
    await new Promise(r => setTimeout(r, 1000));
    await runRemote(conn, `pm2 start ${remoteAppDir}/node_modules/.bin/next --name "cuanflix" --cwd "${remoteAppDir}" -- start -p 3001 && pm2 save`);

    // Step 5: Wait and verify
    console.log('\n=== Waiting 15 seconds for Next.js to boot ===');
    await new Promise(r => setTimeout(r, 15000));

    console.log('\n=== STEP 5: Final status ===');
    await runRemote(conn, 'pm2 list');
    await runRemote(conn, 'pm2 logs cuanflix --lines 15 --nostream 2>&1 | tail -20');
    await runRemote(conn, 'curl -s -o /dev/null -w "HTTP Status: %{http_code}\\n" http://127.0.0.1:3001');
    await runRemote(conn, 'curl -s http://127.0.0.1:3001 | head -c 200');

    console.log('\n✅ Done!');
  } catch (e) {
    console.error('\n❌ Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', (err) => {
  console.error('SSH error:', err);
  process.exit(1);
}).connect(config);
