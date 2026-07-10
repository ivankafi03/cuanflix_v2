// rebuild_on_server.js
// Stop PM2, delete broken .next, rebuild, restart
const { Client } = require('ssh2');
const conn = new Client();

const remoteAppDir = '/root/cuanflix_v2_deploy';

function runRemote(conn, cmd, label) {
  return new Promise((resolve) => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err.message); return resolve(''); }
      stream.on('data', d => process.stdout.write(d.toString()))
            .stderr.on('data', d => process.stderr.write(d.toString()));
      stream.on('close', () => resolve());
    });
  });
}

conn.on('ready', async () => {
  console.log('SSH connected.\n');

  // Kill PM2 cleanly
  await runRemote(conn, 'pm2 kill 2>/dev/null || true; fuser -k 3001/tcp 2>/dev/null || true; sleep 1', 'Stop PM2');

  // Delete broken .next
  await runRemote(conn, `rm -rf ${remoteAppDir}/.next && echo "Deleted .next OK"`, 'Delete broken .next');

  // Check .env exists
  await runRemote(conn, `ls ${remoteAppDir}/.env 2>/dev/null && echo ".env OK" || echo "NO .ENV"`, 'Check .env');

  // Prisma generate
  await runRemote(conn, `cd ${remoteAppDir} && npx prisma generate 2>&1`, 'Prisma generate');

  // Build Next.js (this takes 3-5 minutes)
  console.log('\n=== Build Next.js (3-5 menit, mohon tunggu) ===');
  await runRemote(conn, `cd ${remoteAppDir} && NODE_ENV=production npx next build 2>&1`);

  // Verify BUILD_ID exists
  await runRemote(conn, `ls ${remoteAppDir}/.next/BUILD_ID 2>/dev/null && echo "BUILD OK" || echo "BUILD FAILED"`, 'Verify build');

  // Start PM2
  await runRemote(conn,
    `pm2 start ${remoteAppDir}/node_modules/.bin/next --name "cuanflix" --cwd "${remoteAppDir}" -- start -p 3001 && pm2 save`,
    'Start PM2'
  );

  // Wait and verify
  console.log('\n=== Waiting 15 seconds ===');
  await new Promise(r => setTimeout(r, 15000));

  await runRemote(conn, 'pm2 list', 'PM2 Status');
  await runRemote(conn, 'pm2 logs cuanflix --lines 10 --nostream 2>&1', 'PM2 Logs');
  await runRemote(conn, 'curl -s -o /dev/null -w "HTTP_CODE:%{http_code}" http://127.0.0.1:3001', 'HTTP Check');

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
