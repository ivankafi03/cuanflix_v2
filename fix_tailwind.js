// fix_tailwind.js — upload postcss.config.mjs to VPS + rebuild Next.js
const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 120000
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
  console.log('SSH connected. Uploading postcss.config.mjs...\n');

  conn.sftp((err, sftp) => {
    if (err) { console.error('SFTP error:', err); conn.end(); return; }

    const localFile = path.join(__dirname, 'postcss.config.mjs');
    const remoteFile = `${remoteAppDir}/postcss.config.mjs`;

    sftp.fastPut(localFile, remoteFile, async (err) => {
      if (err) { console.error('Upload error:', err); conn.end(); return; }
      console.log('✅ postcss.config.mjs uploaded!');

      try {
        // Verify the file
        await runRemote(conn, `cat ${remoteAppDir}/postcss.config.mjs`, 'Verify postcss config on server');

        // Rebuild Next.js (build-essential already installed, npm install done)
        console.log('\n=== Rebuilding Next.js (3-5 min) ===');
        await runRemote(conn, `cd ${remoteAppDir} && npx prisma generate && npx next build 2>&1`);

        // Restart PM2
        await runRemote(conn, `pm2 restart cuanflix && pm2 save`, 'Restart PM2');

        // Wait and check
        console.log('\nWaiting 15 seconds...');
        await new Promise(r => setTimeout(r, 15000));

        await runRemote(conn, 'pm2 list', 'PM2 Status');
        await runRemote(conn, 'curl -s -o /dev/null -w "HTTP: %{http_code}\\n" http://127.0.0.1:3001', 'HTTP Check');

        // Verify CSS has utilities now
        await runRemote(conn, `
CSS=$(find ${remoteAppDir}/.next/static/chunks -name "*.css" | head -1)
echo "CSS: $CSS ($(wc -c < $CSS) bytes)"
grep -c "display:none" $CSS && echo "hidden utility found!" || echo "still no hidden"
grep -c "min-width" $CSS && echo "responsive found!" || echo "no responsive"
`, 'CSS utility check');

        console.log('\n✅ Done!');
      } catch(e) {
        console.error('Error:', e.message);
      } finally {
        conn.end();
      }
    });
  });
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
