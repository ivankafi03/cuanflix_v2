// deploy_build_on_server.js
// Upload source files (no .next), then build + start on VPS
const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 120000
};

const localZipPath = path.join(__dirname, 'cuanflix_src.tar.gz');
const remoteZipPath = '/root/cuanflix_src.tar.gz';
const remoteAppDir = '/root/cuanflix_v2_deploy';

// ─── STEP 1: Zip source files (NO .next, NO node_modules) ───
console.log('\n=== STEP 1: Zipping source files ===');
try {
  if (fs.existsSync(localZipPath)) fs.unlinkSync(localZipPath);

  // Paths to include in zip (source only)
  const srcPaths = [
    'src',
    'prisma',
    'public',
    'package.json',
    'package-lock.json',
    'next.config.ts',
    'tsconfig.json',
    'prisma.config.ts',
    'postcss.config.mjs',
    'postcss.config.js',
    'postcss.config.ts',
    'scripts'
  ].filter(p => fs.existsSync(path.join(__dirname, p)));

  const tarCommand = `tar -czf "${localZipPath}" ${srcPaths.join(' ')}`;
  execSync(tarCommand, { stdio: 'inherit', cwd: __dirname });

  const sizeMB = (fs.statSync(localZipPath).size / 1024 / 1024).toFixed(2);
  console.log(`✅ Source tar.gz created: ${sizeMB} MB`);
} catch (e) {
  console.error('❌ Zip failed:', e.message);
  process.exit(1);
}

// ─── STEP 2: Upload + Server build ───
// Baca AUTH_SECRET dari file .env lokal
const localEnvPath = path.join(__dirname, '.env');
let authSecretVal = '8ef17359abee55f6bdfe493d5275c4a0ffbb3abdf5fca0a67c4cca97ded8878f4cffd37b9e545f0643d9f30588edaba1fe46ed2dd1211f39255d762c29ffbf50';
if (fs.existsSync(localEnvPath)) {
  const envContent = fs.readFileSync(localEnvPath, 'utf8');
  const match = envContent.match(/^AUTH_SECRET=["']?([a-zA-Z0-9_-]+)["']?/m);
  if (match && match[1]) {
    authSecretVal = match[1];
  }
}

const conn = new Client();

function runRemote(conn, cmd, label) {
  return new Promise((resolve, reject) => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      stream.on('close', (code) => resolve(code))
        .on('data', (d) => process.stdout.write(d.toString()))
        .stderr.on('data', (d) => process.stderr.write(d.toString()));
    });
  });
}

conn.on('ready', () => {
  console.log('\n=== STEP 2: Connected to VPS. Starting SFTP upload ===');

  conn.sftp((err, sftp) => {
    if (err) { console.error('SFTP error:', err); conn.end(); process.exit(1); }

    console.log('Starting fastPut upload...');
    sftp.fastPut(localZipPath, remoteZipPath, {
      concurrency: 64,
      chunkSize: 32768,
      step: (total_transferred, chunk, total) => {
        process.stdout.write(`\rUpload: ${((total_transferred / total) * 100).toFixed(1)}% (${(total_transferred / 1024 / 1024).toFixed(1)} MB)`);
      }
    }, async (putErr) => {
      if (putErr) {
        console.error('\n❌ SFTP Upload failed:', putErr);
        conn.end();
        process.exit(1);
      }
      console.log('\n✅ Upload complete. Building on server...\n');
      try {
        // Stop PM2
        await runRemote(conn, 'pm2 kill || true; fuser -k 3001/tcp 2>/dev/null || true', 'Stop existing processes');

        await runRemote(conn, [
          `mkdir -p ${remoteAppDir}`,
          `cd ${remoteAppDir} && rm -rf src prisma public scripts package.json package-lock.json next.config.ts tsconfig.json prisma.config.ts .env`,
          `tar -xzf ${remoteZipPath} -C ${remoteAppDir}`,
          `rm -f ${remoteZipPath}`
        ].join(' && '), 'Extract source files');

        // Fix .env
        await runRemote(conn, [
          `cd ${remoteAppDir}`,
          `sed -i 's|DATABASE_URL=.*|DATABASE_URL="postgresql://cuanflix_user:cuanflix_secure_pass_2026@localhost:5432/cuanflix?schema=public"|g' .env`,
          `grep -q "NEXTAUTH_URL" .env && sed -i 's|NEXTAUTH_URL=.*|NEXTAUTH_URL="https://cuanflix.site"|g' .env || (echo "" >> .env && echo 'NEXTAUTH_URL="https://cuanflix.site"' >> .env)`,
          `grep -q "AUTH_URL=" .env && sed -i 's|AUTH_URL=.*|AUTH_URL="https://cuanflix.site"|g' .env || (echo "" >> .env && echo 'AUTH_URL="https://cuanflix.site"' >> .env)`,
          `grep -q "AUTH_SECRET=" .env && sed -i 's|AUTH_SECRET=.*|AUTH_SECRET="${authSecretVal}"|g' .env || (echo "" >> .env && echo 'AUTH_SECRET="${authSecretVal}"' >> .env)`,
          `grep -q "AUTH_TRUST_HOST" .env && sed -i 's|AUTH_TRUST_HOST=.*|AUTH_TRUST_HOST=true|g' .env || (echo "" >> .env && echo 'AUTH_TRUST_HOST=true' >> .env)`,
          `grep -q "AUTH_REDIRECT_PROXY_URL=" .env && sed -i 's|AUTH_REDIRECT_PROXY_URL=.*|AUTH_REDIRECT_PROXY_URL="https://cuanflix.site/api/auth"|g' .env || (echo "" >> .env && echo 'AUTH_REDIRECT_PROXY_URL="https://cuanflix.site/api/auth"' >> .env)`,
          `sed -i 's|NEXT_PUBLIC_APP_URL=.*|NEXT_PUBLIC_APP_URL="https://cuanflix.site"|g' .env`,
          `echo "--- DB/URL vars ---"`,
          `grep -E "DATABASE_URL|NEXTAUTH_URL|AUTH_URL|NEXT_PUBLIC_APP_URL|AUTH_SECRET" .env`
        ].join(' && '), 'Fix .env');

        // npm install (full)
        await runRemote(conn, `cd ${remoteAppDir} && npm install --ignore-engines 2>&1`, 'npm install');

        // Prisma generate + DB update + build (the critical step - builds on the VPS itself!)
        await runRemote(conn, `cd ${remoteAppDir} && npx prisma db push --accept-data-loss && npx prisma generate && node scripts/update_ad_settings.js && npx next build 2>&1`);

        // Start PM2
        await runRemote(conn, [
          `pm2 start ${remoteAppDir}/node_modules/.bin/next --name "cuanflix" --cwd "${remoteAppDir}" -- start -p 3001`,
          `pm2 save`
        ].join(' && '), 'Start PM2');

        // Wait and verify
        console.log('\n=== Waiting 15 seconds ===');
        await new Promise(r => setTimeout(r, 15000));

        await runRemote(conn, 'pm2 list', 'PM2 Status');
        await runRemote(conn, 'pm2 logs cuanflix --lines 10 --nostream 2>&1 | tail -15');
        await runRemote(conn, 'curl -s -o /dev/null -w "HTTP Status: %{http_code}\\n" http://127.0.0.1:3001', 'HTTP Check');

        // Cleanup local zip
        try { fs.unlinkSync(localZipPath); } catch(e) {}
        console.log('\n✅ ALL DONE!');
      } catch(e) {
        console.error('\n❌ Error:', e.message);
      } finally {
        conn.end();
      }
    });
  });
}).on('error', (err) => {
  console.error('SSH error:', err);
  process.exit(1);
}).connect(config);
