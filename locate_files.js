const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log("Connecting to VPS to locate schema.prisma file...");

conn.on('ready', () => {
  console.log("SSH connection established!");
  
  const commands = [
    "find / -name 'schema.prisma' 2>/dev/null",
    "pm2 list",
    "ps aux | grep next"
  ].join(' && ');

  conn.exec(commands, (err, stream) => {
    if (err) {
      console.error("Locate command execution failed:", err);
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
