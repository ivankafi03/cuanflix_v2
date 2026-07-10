// push_db.js — run prisma db push + seed, then restart PM2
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
    await runRemote(conn, `cd ${remoteAppDir} && npx prisma db push 2>&1`, 'prisma db push');
    await runRemote(conn, `cd ${remoteAppDir} && npx prisma db seed 2>&1`, 'prisma db seed');

    await runRemote(conn, 'pm2 flush cuanflix || true', 'Flush PM2 logs');
    await runRemote(conn, 'pm2 restart cuanflix', 'Restart PM2');

    console.log('\nWaiting 15 seconds...');
    await new Promise(r => setTimeout(r, 15000));

    await runRemote(conn, 'pm2 list', 'PM2 Status');
    await runRemote(conn, 'cat /root/.pm2/logs/cuanflix-error.log | tail -20', 'Error log');
    await runRemote(conn, 'curl -s -o /dev/null -w "HTTP: %{http_code}\\n" http://127.0.0.1:3001', 'HTTP Check');
    await runRemote(conn, 'curl -s http://127.0.0.1:3001 | head -c 300', 'Response body');

    console.log('\n✅ Done!');
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
