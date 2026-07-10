// pm2_restart.js
const { Client } = require('ssh2');
const conn = new Client();

function run(conn, cmd, label) {
  return new Promise(res => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err.message); return res(''); }
      stream.on('data', d => process.stdout.write(d.toString()))
            .stderr.on('data', d => process.stderr.write(d.toString()));
      stream.on('close', () => res());
    });
  });
}

conn.on('ready', async () => {
  console.log('SSH connected.');

  await run(conn, 'pm2 restart cuanflix && pm2 save', 'PM2 Restart');
  
  console.log('\n=== Waiting 8 seconds ===');
  await new Promise(r => setTimeout(r, 8000));

  await run(conn, 'pm2 list', 'PM2 Status');
  await run(conn, 'pm2 logs cuanflix --lines 10 --nostream 2>&1', 'PM2 Logs');
  await run(conn, 'curl -s -o /dev/null -w "HTTP_CODE:%{http_code}" http://127.0.0.1:3001', 'HTTP Check');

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
