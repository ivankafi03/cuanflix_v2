// upload_postcss_and_rebuild.js
// Upload postcss.config.mjs then rebuild on server
const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');

const conn = new Client();
const dir = '/root/cuanflix_v2_deploy';

function run(conn, cmd, label) {
  return new Promise(res => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err.message); return res(''); }
      stream.on('data', d => process.stdout.write(d.toString()))
            .stderr.on('data', d => process.stderr.write(d.toString()));
      stream.on('close', () => res());
    });
  });
}

conn.on('ready', async () => {
  console.log('SSH connected.\n');

  // Upload postcss.config.mjs via sftp
  const sftp = await new Promise((res, rej) => {
    conn.sftp((err, sftp) => err ? rej(err) : res(sftp));
  });

  const localFile = path.join(__dirname, 'postcss.config.mjs');
  const remoteFile = `${dir}/postcss.config.mjs`;

  console.log('=== Uploading postcss.config.mjs ===');
  await new Promise((res, rej) => {
    sftp.fastPut(localFile, remoteFile, {}, (err) => err ? rej(err) : res());
  });
  console.log('✅ postcss.config.mjs uploaded!');

  // Verify
  await run(conn, `cat ${dir}/postcss.config.mjs`, 'Verify postcss config');

  // Stop PM2
  await run(conn, 'pm2 kill 2>/dev/null || true; sleep 1', 'Stop PM2');

  // Delete .next and rebuild
  await run(conn, `rm -rf ${dir}/.next && echo "Deleted .next"`, 'Delete .next');

  console.log('\n=== Rebuilding Next.js (3-5 min) ===');
  await run(conn, `cd ${dir} && npx prisma generate && NODE_ENV=production npx next build 2>&1`);

  // Verify CSS is compiled
  await run(conn, `head -c 200 ${dir}/.next/static/chunks/*.css`, 'CSS output check');
  await run(conn, `grep -c "display:flex" ${dir}/.next/static/chunks/*.css && echo "CSS COMPILED OK" || echo "CSS NOT COMPILED"`, 'CSS compiled check');

  // Start PM2
  await run(conn,
    `pm2 start ${dir}/node_modules/.bin/next --name "cuanflix" --cwd "${dir}" -- start -p 3001 && pm2 save`,
    'Start PM2'
  );

  console.log('\n=== Waiting 12 seconds ===');
  await new Promise(r => setTimeout(r, 12000));

  await run(conn, 'pm2 list', 'PM2 Status');
  await run(conn, 'curl -s -o /dev/null -w "HTTP_CODE:%{http_code}" http://127.0.0.1:3001', 'HTTP Check');

  console.log('\n✅ ALL DONE!');
  conn.end();
}).on('error', err => {
  console.error('SSH error:', err.message);
  process.exit(1);
}).connect({
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 60000
});
