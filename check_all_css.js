// check_all_css.js — find ALL css files in .next
const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 30000
};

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
const appDir = '/root/cuanflix_v2_deploy';

conn.on('ready', async () => {
  console.log('SSH connected.\n');
  try {
    await runRemote(conn, `find ${appDir}/.next -name "*.css" 2>/dev/null`, 'All CSS files in .next');
    await runRemote(conn, `find ${appDir}/.next/static -name "*.js" | xargs grep -l "md:hidden\|mdHidden" 2>/dev/null | head -5`, 'JS chunks with md:hidden');
    await runRemote(conn, `
      for f in $(find ${appDir}/.next/static -name "*.js" | head -20); do
        if grep -q "768" "$f" 2>/dev/null; then
          echo "$f contains 768px breakpoint"
        fi
      done
    `, 'JS chunks with 768px');
    await runRemote(conn, `cat ${appDir}/next.config.ts`, 'next.config.ts');
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
