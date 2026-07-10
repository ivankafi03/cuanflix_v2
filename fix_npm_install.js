// fix_npm_install.js — reinstall all deps (including next) and restart PM2 cleanly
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
  // 1. Stop all PM2 processes
  'pm2 kill || true',
  'sleep 2',
  'fuser -k 3001/tcp || true',

  // 2. Full npm install (including devDependencies so 'next' binary is available)
  `cd ${remoteAppDir} && npm install --ignore-engines`,

  // 3. Verify next binary exists
  `ls -la ${remoteAppDir}/node_modules/.bin/next`,

  // 4. Check .next build dir exists
  `ls -la ${remoteAppDir}/.next/BUILD_ID 2>/dev/null && echo ".next/BUILD_ID found" || echo "WARNING: .next/BUILD_ID missing"`,

  // 5. Start PM2 using the binary directly (bypass npm run)
  `pm2 start ${remoteAppDir}/node_modules/.bin/next --name "cuanflix" --cwd "${remoteAppDir}" -- start -p 3001`,
  'pm2 save',

  'sleep 10',

  'echo "=== PM2 STATUS ==="',
  'pm2 list',
  'echo "=== PM2 ERROR LOG ==="',
  'pm2 logs cuanflix --lines 20 --nostream || true',
  'echo "=== HTTP CHECK ==="',
  'curl -s -o /dev/null -w "HTTP status: %{http_code}\\n" http://127.0.0.1:3001 || echo "Port 3001 not responding"',
  'echo "=== LISTENING PORTS ==="',
  'ss -tlnp | grep -E "3001|80" || echo "No ports found"'
].join(' && ');

console.log('Connecting to VPS...');
const conn = new Client();

conn.on('ready', () => {
  console.log('SSH connected. Running npm install + PM2 restart...\n');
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
