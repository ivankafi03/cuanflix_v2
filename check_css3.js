// check_css3.js — get full content of media query section from CSS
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
const CSS = '/root/cuanflix_v2_deploy/.next/static/chunks/0x61tn124t4vx.css';

conn.on('ready', async () => {
  console.log('SSH connected.\n');
  try {
    // Extract everything after @media (min-width:768px)
    await runRemote(conn, `grep -o '@media[^@]*' ${CSS}`, 'All @media rules in CSS');

    // Check if specific utility classes exist
    await runRemote(conn, `
echo "Checking specific Tailwind utilities:"
grep -c "hidden" ${CSS} && echo "contains 'hidden'" || echo "no 'hidden'"
grep -c "md.hidden" ${CSS} && echo "contains 'md:hidden'" || echo "no 'md:hidden'"
grep -c "md.block" ${CSS} && echo "contains 'md:block'" || echo "no 'md:block'"
grep -c "md.flex" ${CSS} && echo "contains 'md:flex'" || echo "no 'md:flex'"
grep -c "display:none" ${CSS} && echo "contains display:none" || echo "no display:none"
`, 'Utility class presence');

    // Print last 500 chars of CSS to see what's at the end
    await runRemote(conn, `tail -c 2000 ${CSS}`, 'End of CSS file');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
