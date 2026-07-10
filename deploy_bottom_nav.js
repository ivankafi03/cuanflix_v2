// deploy_bottom_nav.js — upload BottomNavbar.tsx + rebuild
const { Client } = require('ssh2');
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
  console.log('SSH connected. Uploading BottomNavbar.tsx...');

  conn.sftp((err, sftp) => {
    if (err) { console.error('SFTP error:', err); conn.end(); return; }

    sftp.fastPut(
      'D:/folder_coding/cuanflix_v2/src/components/layout/BottomNavbar.tsx',
      `${remoteAppDir}/src/components/layout/BottomNavbar.tsx`,
      async (err) => {
        if (err) { console.error('Upload error:', err); conn.end(); return; }
        console.log('✅ BottomNavbar.tsx uploaded!');

        try {
          console.log('\n=== Rebuilding Next.js (3-5 min) ===');
          await runRemote(conn, `cd ${remoteAppDir} && npx next build 2>&1`);
          await runRemote(conn, 'pm2 restart cuanflix && pm2 save', 'Restart PM2');
          await new Promise(r => setTimeout(r, 8000));
          await runRemote(conn, 'curl -s -o /dev/null -w "HTTP: %{http_code}\\n" http://127.0.0.1:3001', 'HTTP Check');
          console.log('\n✅ Done! Refresh browser (Ctrl+Shift+R)');
        } catch(e) {
          console.error('Error:', e.message);
        } finally {
          conn.end();
        }
      }
    );
  });
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
