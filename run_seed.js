const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log(`Connecting to VPS to run prisma db seed from correct directory on ${config.host}...`);

conn.on('ready', () => {
  console.log("SSH connection established!");
  
  const commands = [
    "ls -la /root",
    "cd /root/cuanflix_v2_deploy && npx prisma db seed"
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
