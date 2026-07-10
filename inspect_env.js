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
  console.log('=== Connected to VPS to inspect .env variables ===');
  conn.exec('cat /root/cuanflix_v2_deploy/.env | grep -E "URL|SECRET|TRUST"', (err, stream) => {
    if (err) throw err;
    stream.on('close', () => conn.end())
      .on('data', (d) => process.stdout.write(d.toString()))
      .stderr.on('data', (d) => process.stderr.write(d.toString()));
  });
}).connect(config);
