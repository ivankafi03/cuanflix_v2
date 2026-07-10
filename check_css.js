// check_css.js — check if Tailwind responsive classes were generated on VPS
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
    // Check CSS files in .next/static/css
    await runRemote(conn, `ls ${appDir}/.next/static/css/`, 'CSS files in .next/static/css');

    // Check if md:hidden is in the generated CSS
    await runRemote(conn, `grep -r "md\\\\:hidden\\|\\@media.*768\\|min-width.*768\\|min-width.*48rem" ${appDir}/.next/static/css/ | head -5`, 'md responsive classes check');

    // Check if viewport meta is correct in layout
    await runRemote(conn, `grep -A3 "viewport" ${appDir}/src/app/layout.tsx | head -10`, 'Viewport meta tag');

    // Check nginx config - is it serving the right headers?
    await runRemote(conn, `curl -sI http://127.0.0.1:3001 | head -20`, 'Response headers');

    // What does the actual HTML page contain for viewport?
    await runRemote(conn, `curl -s http://127.0.0.1:3001 | grep -o 'viewport[^"]*"[^"]*"' | head -5`, 'Viewport meta in HTML');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
