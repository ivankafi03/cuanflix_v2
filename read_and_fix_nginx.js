// read_and_fix_nginx.js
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

  // Read current cuanflix nginx config
  await run(conn, 'cat /etc/nginx/sites-available/cuanflix', 'Current cuanflix nginx config');

  // Check if port 443 is blocked (try connecting)
  await run(conn, 'curl -sI --max-time 5 https://cuanflix.site 2>&1 | head -10', 'HTTPS test');
  
  // Check if there is a certbot or acme.sh setup
  await run(conn, 'which certbot 2>/dev/null && certbot certificates 2>/dev/null || echo "certbot not found"', 'Certbot status');
  await run(conn, 'ls ~/.acme.sh/ 2>/dev/null | head -10 || echo "acme.sh not found"', 'acme.sh status');
  
  // Check UFW/iptables
  await run(conn, 'ufw status 2>/dev/null || echo "no ufw"; iptables -L INPUT -n --line-numbers 2>/dev/null | head -20', 'Firewall rules');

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
