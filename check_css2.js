// check_css2.js — check the actual CSS chunk for responsive classes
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
    await runRemote(conn, `find ${appDir}/.next/static/chunks -name "*.css" 2>/dev/null`, 'CSS chunk files');

    await runRemote(conn, `
CSS_FILE=$(find ${appDir}/.next/static/chunks -name "*.css" 2>/dev/null | head -1)
echo "CSS file: $CSS_FILE"
if [ -f "$CSS_FILE" ]; then
  echo "File size: $(wc -c < $CSS_FILE) bytes"
  echo "--- min-width values ---"
  grep -o 'min-width:[^;)]*' "$CSS_FILE" | sort -u | head -20
  echo "--- hidden class ---"
  grep -o '[^{]*hidden[^}]*}' "$CSS_FILE" | head -5
fi
`, 'CSS responsive check');

    await runRemote(conn, `
CSS_PATH=$(curl -s http://127.0.0.1:3001 | grep -o '/_next/static/chunks/[^"]*\.css' | head -1)
echo "CSS path from HTML: $CSS_PATH"
SIZE=$(curl -s "http://127.0.0.1:3001$CSS_PATH" | wc -c)
echo "CSS served size: $SIZE bytes"
curl -s "http://127.0.0.1:3001$CSS_PATH" | grep -o 'min-width:[^;)]*' | sort -u | head -10
`, 'CSS served via HTTP');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
