// check_html.js — get full HTML and find all CSS/JS links + check tailwind version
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
    // All CSS references in page HTML
    await runRemote(conn, `curl -s http://127.0.0.1:3001 | grep -o '<link[^>]*css[^>]*>' | head -20`, 'CSS links in HTML');

    // Tailwind version
    await runRemote(conn, `cat ${appDir}/node_modules/tailwindcss/package.json | grep '"version"' | head -3`, 'Tailwind version');

    // Check postcss config
    await runRemote(conn, `ls ${appDir}/postcss* 2>/dev/null || echo "No postcss config found"`, 'postcss config');

    // Check if globals.css is being processed - look for tailwind output in .next
    await runRemote(conn, `find ${appDir}/.next -name "*.css" -exec wc -c {} \\;`, 'All CSS file sizes');

    // Check the page JS chunk for hidden/display styles
    await runRemote(conn, `grep -o '"hidden","display","none"\|\.hidden{display:none\|"md:hidden"' ${appDir}/.next/static/chunks/04m5j9g9-4mof.js 2>/dev/null | head -5 || echo "not in that file"`, 'Check JS for hidden styles');

    // Check globals.css src directive resolution
    await runRemote(conn, `ls ${appDir}/src/app/globals.css && echo "globals.css found"`, 'globals.css on server');

    // Check package.json tailwindcss
    await runRemote(conn, `grep -i "tailwind" ${appDir}/package.json`, 'tailwindcss in package.json');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
