const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log("Connecting to VPS to run Next.js manually for 5 seconds...");

conn.on('ready', () => {
  console.log("SSH connection established!");
  
  const shellCommand = "cd /root/cuanflix_v2 && PORT=3001 npx next start -p 3001";
  
  conn.exec(shellCommand, (err, stream) => {
    if (err) {
      console.error("Command execution failed:", err);
      conn.end();
      process.exit(1);
    }

    // Set a timeout to close the connection after 6 seconds
    const timer = setTimeout(() => {
      console.log("\nTimeout reached, closing SSH connection.");
      stream.destroy();
      conn.end();
      process.exit(0);
    }, 6000);

    stream.on('close', (code, signal) => {
      clearTimeout(timer);
      console.log(`\nNext.js exited with code ${code}`);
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
