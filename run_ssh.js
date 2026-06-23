const { Client } = require('ssh2');

const conn = new Client();
const cmd = process.argv.slice(2).join(' ');

if (!cmd) {
  console.error("Please provide a command to execute.");
  process.exit(1);
}

console.log(`[SSH] Connecting to 103.253.212.89...`);
conn.on('ready', () => {
  console.log(`[SSH] Connection established. Executing: ${cmd}`);
  conn.exec(cmd, (err, stream) => {
    if (err) {
      console.error("[SSH] Execution error:", err);
      conn.end();
      process.exit(1);
    }
    stream.on('close', (code, signal) => {
      console.log(`[SSH] Command exited with code ${code}`);
      conn.end();
      process.exit(code);
    }).on('data', (data) => {
      process.stdout.write(data.toString());
    }).stderr.on('data', (data) => {
      process.stderr.write(data.toString());
    });
  });
}).on('error', (err) => {
  console.error("[SSH] Connection error:", err);
  process.exit(1);
}).connect({
  host: '103.253.212.89',
  port: 22,
  username: 'root',
  password: '0sx$Z%4Z0aC5Qw',
  readyTimeout: 10000
});
