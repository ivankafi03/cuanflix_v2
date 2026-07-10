// check_firewall.js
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
    await runRemote(conn, 'systemctl status nginx | head -20', 'Nginx Status');
    await runRemote(conn, 'ss -tlnp | grep -E ":80|:443|:3001"', 'Listening Ports');
    await runRemote(conn, 'ufw status', 'UFW Firewall');
    await runRemote(conn, 'iptables -L INPUT -n --line-numbers | head -30', 'iptables INPUT');
    await runRemote(conn, 'curl -s -o /dev/null -w "Internal HTTP: %{http_code}\\n" http://127.0.0.1', 'Internal check');
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
