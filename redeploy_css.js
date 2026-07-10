// redeploy_css.js — upload updated globals.css + rebuild
const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 300000
};

const remoteAppDir = '/root/cuanflix_v2_deploy';

function runRemote(conn, cmd, label) {
  return new Promise((resolve) => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err); return resolve(1); }
      stream.on('close', (code) => resolve(code))
        .on('data', (d) => process.stdout.write(d.toString()))
        .stderr.on('data', (d) => process.stderr.write(d.toString()));
    });
  });
}

const conn = new Client();

conn.on('ready', () => {
  console.log('SSH connected. Uploading globals.css...\n');

  conn.sftp((err, sftp) => {
    if (err) { console.error('SFTP error:', err); conn.end(); return; }

    const localFile = path.join('D:/folder_coding/cuanflix_v2/src/app/globals.css');
    const remoteFile = `${remoteAppDir}/src/app/globals.css`;

    sftp.fastPut(localFile, remoteFile, async (err) => {
      if (err) { console.error('Upload error:', err); conn.end(); return; }
      console.log('✅ globals.css uploaded!');

      try {
        // Verify the change
        await runRemote(conn, `grep -A2 "bg-card" ${remoteAppDir}/src/app/globals.css | head -6`, 'Verify CSS change');

        // Rebuild Next.js
        console.log('\n=== Rebuilding Next.js (3-5 min) ===');
        await runRemote(conn, `cd ${remoteAppDir} && npx next build 2>&1`);

        // Restart PM2
        await runRemote(conn, 'pm2 restart cuanflix && pm2 save', 'Restart PM2');

        // Wait and verify
        await new Promise(r => setTimeout(r, 10000));
        await runRemote(conn, 'curl -s -o /dev/null -w "HTTP: %{http_code}\\n" http://127.0.0.1:3001', 'HTTP Check');

        console.log('\n✅ Done! Hard refresh browser (Ctrl+Shift+R)');
      } catch(e) {
        console.error('Error:', e.message);
      } finally {
        conn.end();
      }
    });
  });
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
