// fix_buildtools.js — install build-essential, then npm install, then start PM2
const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 120000
};

const remoteAppDir = '/root/cuanflix_v2_deploy';

// Run commands sequentially, piping output live
function runRemote(conn, cmd) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      stream.on('close', (code) => {
        if (code !== 0) return reject(new Error(`Command exited with code ${code}: ${cmd}`));
        resolve();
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
    console.log('=== STEP 1: Kill PM2 and free port ===');
    await runRemote(conn, 'pm2 kill || true; fuser -k 3001/tcp 2>/dev/null || true');

    console.log('\n=== STEP 2: Install build tools ===');
    await runRemote(conn, 'apt-get install -y build-essential python3 make g++ 2>&1');

    console.log('\n=== STEP 3: npm install (full, with native builds) ===');
    await runRemote(conn, `cd ${remoteAppDir} && npm install --ignore-engines 2>&1`);

    console.log('\n=== STEP 4: Verify next binary ===');
    await runRemote(conn, `ls -la ${remoteAppDir}/node_modules/.bin/next`);

    console.log('\n=== STEP 5: Check .next/BUILD_ID ===');
    await runRemote(conn, `ls ${remoteAppDir}/.next/BUILD_ID && echo "BUILD_ID OK: $(cat ${remoteAppDir}/.next/BUILD_ID)" || echo "ERROR: .next/BUILD_ID missing!"`);

    console.log('\n=== STEP 6: Start PM2 with next binary directly ===');
    await runRemote(conn, `pm2 start ${remoteAppDir}/node_modules/.bin/next --name "cuanflix" --cwd "${remoteAppDir}" -- start -p 3001 && pm2 save`);

    console.log('\n=== Waiting 12 seconds for Next.js to boot ===');
    await new Promise(r => setTimeout(r, 12000));

    console.log('\n=== STEP 7: Status check ===');
    await runRemote(conn, 'pm2 list');
    await runRemote(conn, 'pm2 logs cuanflix --lines 20 --nostream || true');
    await runRemote(conn, 'curl -s -o /dev/null -w "HTTP status: %{http_code}\\n" http://127.0.0.1:3001 || echo "Not responding"');
    await runRemote(conn, 'ss -tlnp | grep 3001 || echo "Port 3001 not listening"');

    console.log('\n✅ All steps completed successfully!');
  } catch (e) {
    console.error('\n❌ Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', (err) => {
  console.error('SSH error:', err);
  process.exit(1);
}).connect(config);
