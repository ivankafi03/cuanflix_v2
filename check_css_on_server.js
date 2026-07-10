// check_css_on_server.js
// Check if CSS build files exist and are correct size on VPS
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

  // Check CSS static files in .next build
  await run(conn, 'find /root/cuanflix_v2_deploy/.next/static -name "*.css" | head -10', 'CSS Files in .next');
  await run(conn, 'find /root/cuanflix_v2_deploy/.next/static -name "*.css" -exec ls -lh {} \\;', 'CSS File Sizes');
  
  // Check if nginx is configured
  await run(conn, 'cat /etc/nginx/sites-enabled/default 2>/dev/null || cat /etc/nginx/sites-enabled/* 2>/dev/null | head -60', 'Nginx Config');
  
  // Check nginx headers for a CSS file
  await run(conn, 'curl -sI http://127.0.0.1:3001 | head -20', 'HTTP Headers from Next.js');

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
