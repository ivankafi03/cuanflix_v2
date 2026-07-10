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

const localZipPath = path.join(__dirname, 'cuanflix_src.tar.gz');
const remoteZipPath = '/root/cuanflix_src.tar.gz';
const remoteAppDir = '/root/cuanflix_v2_deploy';

console.log('=== Zipping source files ===');
const srcPaths = [
  'src',
  'prisma',
  'public',
  'package.json',
  'package-lock.json',
  'next.config.ts',
  'tsconfig.json',
  'prisma.config.ts',
  'postcss.config.mjs',
  'postcss.config.js',
  'postcss.config.ts',
  'scripts'
].filter(p => fs.existsSync(path.join(__dirname, p)));

if (fs.existsSync(localZipPath)) fs.unlinkSync(localZipPath);
execSync(`tar -czf "${localZipPath}" ${srcPaths.join(' ')}`, { cwd: __dirname });

const conn = new Client();
conn.on('ready', () => {
  console.log('=== Connected to VPS. Starting SFTP upload ===');
  conn.sftp((err, sftp) => {
    if (err) { console.error(err); conn.end(); process.exit(1); }
    sftp.fastPut(localZipPath, remoteZipPath, {
      concurrency: 64,
      chunkSize: 32768
    }, (putErr) => {
      if (putErr) {
        console.error('Upload failed:', putErr);
      } else {
        console.log('✅ Upload complete! File saved as /root/cuanflix_src.tar.gz');
        console.log('You can now extract and build in PuTTY.');
      }
      conn.end();
      try { fs.unlinkSync(localZipPath); } catch(e) {}
    });
  });
}).connect(config);
