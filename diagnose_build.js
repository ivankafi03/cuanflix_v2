// diagnose_build.js
// Check why Tailwind CSS is not being compiled on server
const { Client } = require('ssh2');
const conn = new Client();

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

  const dir = '/root/cuanflix_v2_deploy';

  // Check postcss.config.mjs exists
  await run(conn, `ls -la ${dir}/postcss.config.mjs ${dir}/postcss.config.js ${dir}/postcss.config.ts 2>/dev/null || echo "NO POSTCSS CONFIG"`, 'PostCSS config check');
  await run(conn, `cat ${dir}/postcss.config.mjs 2>/dev/null || cat ${dir}/postcss.config.js 2>/dev/null || echo "CANNOT READ POSTCSS CONFIG"`, 'PostCSS config content');
  
  // Check @tailwindcss/postcss installed
  await run(conn, `ls ${dir}/node_modules/@tailwindcss/postcss/ 2>/dev/null | head -5 || echo "NOT INSTALLED"`, '@tailwindcss/postcss check');
  
  // Check tailwindcss version
  await run(conn, `cat ${dir}/node_modules/tailwindcss/package.json 2>/dev/null | grep '"version"' || echo "tailwindcss not found"`, 'Tailwind version on server');
  
  // Check if the CSS filename changed
  await run(conn, `find ${dir}/.next/static -name "*.css" -exec ls -lh {} \\;`, 'All CSS files in .next');
  
  // Check raw content of first 300 chars of the CSS
  await run(conn, `head -c 300 ${dir}/.next/static/chunks/*.css 2>/dev/null | cat`, 'CSS file raw content');

  // Check next.config.ts for any postcss/css related config
  await run(conn, `cat ${dir}/next.config.ts`, 'next.config.ts');

  conn.end();
}).on('error', err => {
  console.error('SSH error:', err.message);
  process.exit(1);
}).connect({
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 30000
});
