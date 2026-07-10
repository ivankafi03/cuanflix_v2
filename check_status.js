// check_status.js
const { Client } = require('ssh2');
const conn = new Client();

function runRemote(conn, cmd) {
  return new Promise((resolve) => {
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err); return resolve(''); }
      let out = '';
      stream.on('data', d => out += d.toString()).stderr.on('data', d => out += d.toString());
      stream.on('close', () => resolve(out));
    });
  });
}

conn.on('ready', async () => {
  console.log('SSH connected.\n');

  const pm2List = await runRemote(conn, 'pm2 list 2>&1');
  console.log('=== PM2 LIST ===');
  console.log(pm2List);

  const pm2Logs = await runRemote(conn, 'pm2 logs cuanflix --lines 30 --nostream 2>&1');
  console.log('=== PM2 LOGS ===');
  console.log(pm2Logs);

  const httpCheck = await runRemote(conn, 'curl -s -o /dev/null -w "HTTP_CODE:%{http_code}" http://127.0.0.1:3001');
  console.log('=== HTTP CHECK ===');
  console.log(httpCheck);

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
