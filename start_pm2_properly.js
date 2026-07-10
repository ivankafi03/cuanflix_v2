const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log("Connecting to VPS to start PM2 process properly...");

conn.on('ready', () => {
  console.log("SSH connection established!");
  
  const commands = [
    "pm2 delete cuanflix || true",
    "pm2 start npm --name \"cuanflix\" --cwd \"/root/cuanflix_v2\" -- run start -- -p 3001",
    "pm2 save",
    "sleep 5", // wait 5 seconds for Next.js to boot
    "pm2 list",
    "echo '=== PM2 SHOW ==='",
    "pm2 show cuanflix",
    "echo '=== CURL TEST ==='",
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
