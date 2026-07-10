// verify_import.js — verify SystemSettings and logo file on VPS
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
conn.on('ready', async () => {
  try {
    // Check SystemSetting count + logo
    await runRemote(conn, `
PGPASSWORD=cuanflix_secure_pass_2026 psql -U cuanflix_user -d cuanflix -c "
SELECT key, value FROM \\"SystemSetting\\" 
WHERE key IN ('SYSTEM_LOGO_URL','SYSTEM_FAVICON_URL','GAME_AD_URLS','PLATFORM_NAME')
ORDER BY key;
"
`, 'Key SystemSettings on VPS');

    await runRemote(conn, `
PGPASSWORD=cuanflix_secure_pass_2026 psql -U cuanflix_user -d cuanflix -c "SELECT COUNT(*) as total FROM \\"SystemSetting\\";"
`, 'Total SystemSettings');

    // Check logo file exists
    await runRemote(conn, `ls -la /root/cuanflix_v2_deploy/public/logo-default.svg 2>/dev/null || echo "FILE NOT FOUND"`, 'Logo SVG file');
    await runRemote(conn, `ls -la /root/cuanflix_v2_deploy/public/logo-default.png 2>/dev/null || echo "FILE NOT FOUND"`, 'Logo PNG file');

    // Test logo API
    await runRemote(conn, `curl -s -o /dev/null -w "Logo API: %{http_code} (%{size_download} bytes)\\n" http://127.0.0.1:3001/api/system/logo`, 'Test Logo API');
    
    // Movie count
    await runRemote(conn, `PGPASSWORD=cuanflix_secure_pass_2026 psql -U cuanflix_user -d cuanflix -c "SELECT COUNT(*) as movies FROM \\"Movie\\";"`, 'Movie count');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
