// restart_app.js
const { Client } = require('ssh2');
const conn = new Client();

function runRemote(conn, cmd, label) {
  return new Promise((resolve) => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err); return resolve(''); }
      let out = '';
      stream.on('data', d => { process.stdout.write(d.toString()); out += d.toString(); })
            .stderr.on('data', d => { process.stderr.write(d.toString()); out += d.toString(); });
      stream.on('close', () => resolve(out));
    });
  });
}

conn.on('ready', async () => {
  console.log('SSH connected.\n');

  // Kill anything still on port 3001
  await runRemote(conn, 'pm2 kill 2>/dev/null || true; fuser -k 3001/tcp 2>/dev/null || true; sleep 2', 'Kill stale processes');

  // Check what files exist
  await runRemote(conn, 'ls /root/cuanflix_v2_deploy/ | head -20', 'Check deploy dir');

  // Check if .next build exists
  await runRemote(conn, 'ls /root/cuanflix_v2_deploy/.next/ 2>/dev/null | head -5 && echo "BUILD OK" || echo "NO BUILD"', 'Check .next');

  // Start PM2
  await runRemote(conn,
    'pm2 start /root/cuanflix_v2_deploy/node_modules/.bin/next --name "cuanflix" --cwd "/root/cuanflix_v2_deploy" -- start -p 3001 && pm2 save',
    'Start PM2'
  );

  // Wait and verify
  console.log('\n=== Waiting 10 seconds ===');
  await new Promise(r => setTimeout(r, 10000));

  await runRemote(conn, 'pm2 list', 'PM2 Status');
  await runRemote(conn, 'pm2 logs cuanflix --lines 15 --nostream 2>&1', 'PM2 Logs');
  await runRemote(conn, 'curl -s -o /dev/null -w "HTTP_CODE:%{http_code}" http://127.0.0.1:3001', 'HTTP Check');

  conn.end();
}).on('error', err => {
  console.error('SSH error:', err.message);
  process.exit(1);
}).connect({
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 30000
});
