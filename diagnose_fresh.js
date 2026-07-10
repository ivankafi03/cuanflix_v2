// diagnose_fresh.js — clear PM2 logs, restart, get fresh errors
const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 60000
};

const remoteAppDir = '/root/cuanflix_v2_deploy';

function runRemote(conn, cmd, label) {
  return new Promise((resolve) => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err); return resolve(1); }
      stream.on('close', (code) => resolve(code))
        .on('data', (d) => process.stdout.write(d.toString()))
        .stderr.on('data', (d) => process.stderr.write(d.toString()));
    });
  });
}

const conn = new Client();
conn.on('ready', async () => {
  console.log('SSH connected.\n');
  try {
    // Show what .next BUILD_ID the server has
    await runRemote(conn, `cat ${remoteAppDir}/.next/BUILD_ID`, 'SERVER BUILD_ID');

    // Clear PM2 logs
    await runRemote(conn, 'pm2 flush cuanflix || true', 'Flush PM2 logs');

    // Restart PM2
    await runRemote(conn, 'pm2 restart cuanflix || true', 'Restart PM2');

    // Wait 20 seconds for next.js to fully start and handle first request
    console.log('\nWaiting 20 seconds...');
    await new Promise(r => setTimeout(r, 8000));

    // Trigger a request to generate the error
    await runRemote(conn, 'curl -s http://127.0.0.1:3001 > /dev/null', 'Trigger request');
    await new Promise(r => setTimeout(r, 5000));

    // Get FRESH error logs
    await runRemote(conn, 'cat /root/.pm2/logs/cuanflix-error.log | tail -40', 'FRESH PM2 ERROR LOG');
    await runRemote(conn, 'cat /root/.pm2/logs/cuanflix-out.log | tail -20', 'FRESH PM2 OUT LOG');

    // Final HTTP check
    await runRemote(conn, 'curl -s -o /dev/null -w "HTTP: %{http_code}\\n" http://127.0.0.1:3001', 'HTTP Status');

    // Check if prisma.ts is the source
    await runRemote(conn, `head -30 ${remoteAppDir}/src/lib/prisma.ts 2>/dev/null || cat ${remoteAppDir}/lib/prisma.ts 2>/dev/null | head -30`, 'src/lib/prisma.ts content');

    // Check prisma.config.ts
    await runRemote(conn, `cat ${remoteAppDir}/prisma.config.ts`, 'prisma.config.ts');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
