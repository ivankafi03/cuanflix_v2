const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 120000
};

const conn = new Client();
conn.on('ready', () => {
  console.log('=== Connected to VPS to kill stuck build processes ===');
  
  // Mencari dan membunuh proses next build secara paksa
  const cmd = `
    echo "=== Searching for stuck next build processes ==="
    ps aux | grep -i "next" | grep -v "grep"
    
    echo "=== Force killing next build processes ==="
    pkill -9 -f "next-router-worker"
    pkill -9 -f "next"
    pkill -9 -f "node"
    
    echo "=== Verifying if clear ==="
    ps aux | grep -i "next" | grep -v "grep"
    
    echo "=== Restarting PM2 cuanflix ==="
    pm2 restart cuanflix || pm2 start npm --name "cuanflix" -- run start
  `;
  
  conn.exec(cmd, (err, stream) => {
    if (err) throw err;
    stream.on('close', (code, signal) => {
      console.log('✅ Processes killed and PM2 restarted!');
      conn.end();
    })
    .on('data', (d) => process.stdout.write(d.toString()))
    .stderr.on('data', (d) => process.stderr.write(d.toString()));
  });
}).connect(config);
