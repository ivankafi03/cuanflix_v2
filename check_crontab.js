const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log("Connecting to VPS to check crontabs and systemd timers...");

conn.on('ready', () => {
  console.log("SSH connection established!");
  
  const commands = [
    "echo '=== SYSTEM CRONTAB ==='",
    "cat /etc/crontab || true",
    "echo '=== ROOT CRONTAB ==='",
    "crontab -l || true",
    "echo '=== CRON JOBS LIST ==='",
    "ls -la /etc/cron.d /etc/cron.daily /etc/cron.hourly /etc/cron.monthly /etc/cron.weekly || true",
    "echo '=== SYSTEMD TIMERS ==='",
    "systemctl list-timers --all || true",
    "echo '=== PM2 PROCESSES IN DETAIL ==='",
    "pm2 list",
    "pm2 show cuanflix || true"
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
