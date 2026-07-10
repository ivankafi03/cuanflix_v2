// check_css_content.js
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

  // Check if flex class exists in generated CSS
  await run(conn, 'grep -o "\.flex{[^}]*}" /root/cuanflix_v2_deploy/.next/static/chunks/0kopu_y-menfp.css | head -5', 'flex class in CSS');
  await run(conn, 'grep -o "\.flex-col{[^}]*}" /root/cuanflix_v2_deploy/.next/static/chunks/0kopu_y-menfp.css', 'flex-col class in CSS');
  await run(conn, 'grep -o "\.gap-[0-9]" /root/cuanflix_v2_deploy/.next/static/chunks/0kopu_y-menfp.css | head -10', 'gap classes in CSS');
  
  // What does the CSS actually contain?
  await run(conn, 'wc -c /root/cuanflix_v2_deploy/.next/static/chunks/0kopu_y-menfp.css', 'CSS file size bytes');
  await run(conn, 'head -c 500 /root/cuanflix_v2_deploy/.next/static/chunks/0kopu_y-menfp.css', 'CSS first 500 chars');

  // Check if sidebar is really being served properly (test the static CSS URL)
  await run(conn, 'curl -sI http://127.0.0.1:3001/_next/static/chunks/0kopu_y-menfp.css | head -10', 'CSS served by Next.js');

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
