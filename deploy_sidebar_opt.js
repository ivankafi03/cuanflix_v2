// deploy_sidebar_opt.js — upload optimized transition files + rebuild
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

function sftpPut(sftp, local, remote) {
  return new Promise((resolve, reject) => {
    sftp.fastPut(local, remote, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

const conn = new Client();
conn.on('ready', () => {
  console.log('SSH connected. Uploading optimized files...');

  conn.sftp(async (err, sftp) => {
    if (err) { console.error('SFTP error:', err); conn.end(); return; }

    try {
      // File 1: DashboardContainer
      const localCont = path.join('D:/folder_coding/cuanflix_v2/src/components/layout/DashboardContainer.tsx');
      const remoteCont = `${remoteAppDir}/src/components/layout/DashboardContainer.tsx`;
      await sftpPut(sftp, localCont, remoteCont);
      console.log('✅ DashboardContainer.tsx uploaded!');

      // File 2: Sidebar
      const localSidebar = path.join('D:/folder_coding/cuanflix_v2/src/components/layout/Sidebar.tsx');
      const remoteSidebar = `${remoteAppDir}/src/components/layout/Sidebar.tsx`;
      await sftpPut(sftp, localSidebar, remoteSidebar);
      console.log('✅ Sidebar.tsx uploaded!');

      // Rebuild Next.js
      console.log('\n=== Rebuilding Next.js (3-5 min) ===');
      await runRemote(conn, `cd ${remoteAppDir} && npx next build 2>&1`);
      await runRemote(conn, 'pm2 restart cuanflix && pm2 save', 'Restart PM2');

      await new Promise(r => setTimeout(r, 10000));
      await runRemote(conn, 'curl -s -o /dev/null -w "HTTP: %{http_code}\\n" http://127.0.0.1:3001', 'HTTP Check');

      console.log('\n✅ Done! Refresh browser (Ctrl+Shift+R)');
    } catch (e) {
      console.error('Error during upload/rebuild:', e.message);
    } finally {
      conn.end();
    }
  });
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
