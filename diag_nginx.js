const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log("Connecting to VPS to run Nginx and Network diagnostics...");

conn.on('ready', () => {
  console.log("SSH connection established!");
  
  const commands = [
    "echo '=== NGINX STATUS ==='",
    "systemctl status nginx || true",
    "echo '=== FIREWALL STATUS ==='",
    "ufw status || true",
    "echo '=== LISTENING PORTS ==='",
    "ss -tulpn || true",
    "echo '=== NEXT.JS LOCAL CURL ==='",
    "curl -I http://127.0.0.1:3001 || true",
    "echo '=== NGINX CONFIG TEST ==='",
    "nginx -t || true",
    "echo '=== NGINX ERROR LOGS ==='",
    "tail -n 20 /var/log/nginx/error.log || true",
    "echo '=== NGINX ACCESS LOGS ==='",
    "tail -n 20 /var/log/nginx/access.log || true"
  ].join(' && ');

  conn.exec(commands, (err, stream) => {
    if (err) {
      console.error("Command execution failed:", err);
      conn.end();
      process.exit(1);
    }

    stream.on('close', (code, signal) => {
      conn.end();
      process.exit(code);
    }).on('data', (data) => {
      process.stdout.write(data.toString());
    }).stderr.on('data', (data) => {
      process.stderr.write(data.toString());
    });
  });
}).on('error', (err) => {
  console.error("SSH Connection Error:", err);
  process.exit(1);
}).connect(config);
