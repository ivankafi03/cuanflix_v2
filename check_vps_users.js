// check_vps_users.js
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
    await runRemote(conn, `
PGPASSWORD=cuanflix_secure_pass_2026 psql -h 127.0.0.1 -U cuanflix_user -d cuanflix -c "
SELECT email, \\"loginAttempts\\", \\"lockedAt\\" FROM \\"User\\" 
ORDER BY \\"loginAttempts\\" DESC, email LIMIT 10;
"
`, 'Top Users by Login Attempts');

    // Also check if ivankafipradana@gmail.com exists
    await runRemote(conn, `
PGPASSWORD=cuanflix_secure_pass_2026 psql -h 127.0.0.1 -U cuanflix_user -d cuanflix -c "
SELECT email, \\"loginAttempts\\", \\"lockedAt\\" FROM \\"User\\" 
WHERE email = 'ivankafipradana@gmail.com';
"
`, 'Check admin user');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
