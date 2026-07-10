// reset_vps_admin_pw.js
const { Client } = require('ssh2');
const bcrypt = require('bcryptjs');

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
    const defaultPw = 'password123';
    const hashed = await bcrypt.hash(defaultPw, 10);
    console.log(`Setting password to '${defaultPw}', hash: ${hashed}`);

    // Update in database on VPS
    await runRemote(conn, `
PGPASSWORD=cuanflix_secure_pass_2026 psql -h 127.0.0.1 -U cuanflix_user -d cuanflix -c "
UPDATE \\"User\\" 
SET password = '${hashed}', \\"loginAttempts\\" = 0, \\"lockedAt\\" = NULL 
WHERE email = 'ivankafipradana@gmail.com';
"
`, 'Reset Admin Password on VPS');

    // Verify again
    await runRemote(conn, `
PGPASSWORD=cuanflix_secure_pass_2026 psql -h 127.0.0.1 -U cuanflix_user -d cuanflix -c "
SELECT email, \\"loginAttempts\\", \\"lockedAt\\" FROM \\"User\\" WHERE email = 'ivankafipradana@gmail.com';
"
`, 'Verify Admin Status');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
