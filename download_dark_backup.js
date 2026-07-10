const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 120000
};

const conn = new Client();
conn.on('ready', () => {
  console.log('=== Connected to VPS to pull dark theme backup ===');
  
  // Kompres folder src, public, prisma di server VPS menjadi backup.tar.gz
  const zipCmd = 'tar -czf /root/backup_dark.tar.gz -C /root/cuanflix_v2_deploy src public prisma package.json package-lock.json next.config.ts tsconfig.json prisma.config.ts';
  
  conn.exec(zipCmd, (err, stream) => {
    if (err) throw err;
    stream.on('close', () => {
      console.log('✅ Backup created on server. Starting download...');
      
      // SFTP download
      conn.sftp((sftpErr, sftp) => {
        if (sftpErr) throw sftpErr;
        
        const localDest = path.join(__dirname, 'backup_dark.tar.gz');
        sftp.fastGet('/root/backup_dark.tar.gz', localDest, (getErr) => {
          if (getErr) {
            console.error('Download failed:', getErr);
          } else {
            console.log('✅ Download complete! backup_dark.tar.gz saved locally.');
            
            // Ekstrak lokal
            console.log('=== Extracting backup locally ===');
            try {
              execSync(`tar -xzf "${localDest}" -C "${__dirname}"`, { stdio: 'inherit' });
              console.log('✅ Local source restored from VPS backup!');
              fs.unlinkSync(localDest);
            } catch(ex) {
              console.error('Local extract failed:', ex.message);
            }
          }
          conn.end();
        });
      });
    })
    .on('data', (d) => process.stdout.write(d.toString()))
    .stderr.on('data', (d) => process.stderr.write(d.toString()));
  });
}).connect(config);
