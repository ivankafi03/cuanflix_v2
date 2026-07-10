// check_env_smtp.js — check current .env on VPS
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
    await runRemote(conn, `cat /root/cuanflix_v2_deploy/.env | grep -v "^#" | grep -v "^$"`, 'Full .env on VPS');

    // Test SMTP connection
    await runRemote(conn, `
cd /root/cuanflix_v2_deploy
node -e "
const nodemailer = require('nodemailer');
const t = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});
t.verify((err, ok) => {
  if (err) console.log('SMTP ERROR:', err.message);
  else console.log('SMTP OK:', ok);
  process.exit(0);
});
" 2>&1
`, 'Test SMTP connection');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
