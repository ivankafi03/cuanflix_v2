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
  console.log('=== Connected to VPS to clean build cache and locks ===');
  
  // Perintah untuk menghapus folder .next, membunuh proses gantung, dan merestart
  const cmd = `
    echo "=== Force killing node processes ==="
    pkill -9 -f "next"
    pkill -9 -f "node"
    
    echo "=== Cleaning Next.js .next folder ==="
    rm -rf /root/cuanflix_v2_deploy/.next
    
    echo "=== Verification ==="
    ls -la /root/cuanflix_v2_deploy/
    
    echo "=== Clean cache complete ==="
  `;
  
  conn.exec(cmd, (err, stream) => {
    if (err) throw err;
    stream.on('close', (code, signal) => {
      console.log('✅ Next.js cache and lock files deleted!');
      conn.end();
    })
    .on('data', (d) => process.stdout.write(d.toString()))
    .stderr.on('data', (d) => process.stderr.write(d.toString()));
  });
}).connect(config);
