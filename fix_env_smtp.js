// fix_env_smtp.js — fix .env newline bug + test SMTP properly
const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 60000
};

const remoteAppDir = '/root/cuanflix_v2_deploy';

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
    // Fix the .env file - add newline before AUTH_URL if missing
    await runRemote(conn, `
cd ${remoteAppDir}

# Fix broken line: ADMIN_EMAIL...AUTH_URL on same line
sed -i 's|ADMIN_EMAIL=\\(.*\\)AUTH_URL=|ADMIN_EMAIL=\\1\\nAUTH_URL=|g' .env
# Also fix NEXTAUTH_URL if missing
grep -q "^NEXTAUTH_URL=" .env || echo 'NEXTAUTH_URL="https://cuanflix.site"' >> .env

echo "--- Fixed .env (relevant lines) ---"
grep -E "ADMIN_EMAIL|AUTH_URL|NEXTAUTH_URL|SMTP" .env
`, 'Fix .env newline bug');

    // Test SMTP by loading .env properly
    await runRemote(conn, `
cd ${remoteAppDir}
node -e "
require('dotenv').config();
const nodemailer = require('nodemailer');
console.log('SMTP_USER:', process.env.SMTP_USER);
console.log('SMTP_PASS length:', process.env.SMTP_PASS ? process.env.SMTP_PASS.length : 0);
const t = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '465'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: { 
    user: process.env.SMTP_USER, 
    pass: process.env.SMTP_PASS 
  }
});
t.verify((err, ok) => {
  if (err) console.log('SMTP ERROR:', err.message);
  else console.log('SMTP OK - Connection verified!');
  process.exit(0);
});
" 2>&1
`, 'Test SMTP with dotenv');

    // Restart PM2 to pick up .env fix
    await runRemote(conn, 'pm2 restart cuanflix && pm2 save', 'Restart PM2');

    console.log('\n✅ Done!');
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
