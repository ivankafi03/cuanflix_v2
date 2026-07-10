// check_nginx_config.js
const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 30000
};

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
    await runRemote(conn, 'cat /etc/nginx/sites-enabled/*', 'Nginx site config');
    await runRemote(conn, 'cat /etc/nginx/nginx.conf | head -40', 'nginx.conf main');
    await runRemote(conn, 'nginx -T 2>&1 | grep -E "listen|server_name|proxy_pass" | head -30', 'Nginx listen/proxy settings');
    await runRemote(conn, 'tail -20 /var/log/nginx/error.log', 'Nginx error log');
    await runRemote(conn, 'tail -10 /var/log/nginx/access.log', 'Nginx access log');
    // Test binding on actual public IP
    await runRemote(conn, 'curl -s -o /dev/null -w "HTTP via public IP: %{http_code}\\n" http://194.147.58.103', 'Curl via public IP');
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
