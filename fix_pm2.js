// fix_pm2.js — kill all PM2 processes and restart cuanflix cleanly
const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 60000
};

const remoteAppDir = '/root/cuanflix_v2_deploy';

const commands = [
  // 1. Kill PM2 daemon completely (wipes all running processes)
  'pm2 kill || true',
  'sleep 2',

  // 2. Make sure port 3001 is free
  'fuser -k 3001/tcp || true',
  'sleep 1',

  // 3. Start fresh
  `pm2 start npm --name "cuanflix" --cwd "${remoteAppDir}" -- run start -- -p 3001`,
  'pm2 save',

  // 4. Wait and check
  'sleep 10',
  'echo "=== PM2 STATUS ==="',
  'pm2 list',
  'echo "=== PM2 LOGS (last 30 lines) ==="',
  'pm2 logs cuanflix --lines 30 --nostream || true',
  'echo "=== HTTP CHECK ==="',
  'curl -s -o /dev/null -w "HTTP status: %{http_code}\\n" http://127.0.0.1:3001 || echo "Port 3001 not responding"',
  'echo "=== LISTENING PORTS ==="',
  'ss -tlnp | grep -E "3001|80" || echo "No ports found"'
].join(' && ');

console.log('Connecting to VPS...');
const conn = new Client();

conn.on('ready', () => {
  console.log('SSH connected. Fixing PM2...\n');
  conn.exec(commands, (err, stream) => {
    if (err) {
      console.error('Exec error:', err);
      conn.end();
      process.exit(1);
    }
    stream.on('close', (code) => {
      console.log(`\nDone (exit code ${code})`);
      conn.end();
      process.exit(code);
    }).on('data', (data) => {
      process.stdout.write(data.toString());
    }).stderr.on('data', (data) => {
      process.stderr.write(data.toString());
    });
  });
}).on('error', (err) => {
  console.error('SSH error:', err);
  process.exit(1);
}).connect(config);
