const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log("Connecting to VPS to verify final deployment status...");

conn.on('ready', () => {
  console.log("SSH connection established!");
  
  const commands = [
    "echo '=== VPS FILES ==='",
    "ls -la /root",
    "echo '=== DEPLOY DIR ==='",
    "ls -la /root/cuanflix_v2_deploy || true",
    "echo '=== PM2 PROCESSES ==='",
    "pm2 list",
    "echo '=== NEXT.JS SERVICE RESPONSE ==='",
    "curl -I http://127.0.0.1:3001 || true"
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
