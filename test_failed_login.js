// test_failed_login.js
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
    // Check current state of worker@cuanflix.com
    await runRemote(conn, `
PGPASSWORD=cuanflix_secure_pass_2026 psql -h 127.0.0.1 -U cuanflix_user -d cuanflix -c "
SELECT email, \\"loginAttempts\\", \\"lockedAt\\" FROM \\"User\\" WHERE email = 'worker@cuanflix.com';
"
`, 'Current state of worker');

    // Simulate failed login on VPS using nextjs prisma client or direct query
    // Wait, let's just use the server's node environment to run a script that does the same prisma update as the auth authorize callback!
    await runRemote(conn, `
cd /root/cuanflix_v2_deploy
node -e "
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://cuanflix_user:cuanflix_secure_pass_2026@localhost:5432/cuanflix?schema=public',
  ssl: false
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function run() {
  const user = await prisma.user.findUnique({ where: { email: 'worker@cuanflix.com' } });
  console.log('User before:', user.email, 'attempts:', user.loginAttempts);
  
  const newAttempts = (user.loginAttempts ?? 0) + 1;
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { loginAttempts: newAttempts }
  });
  console.log('User after update 1:', updated.email, 'attempts:', updated.loginAttempts);
  
  // Try another update
  const newAttempts2 = (updated.loginAttempts ?? 0) + 1;
  const updated2 = await prisma.user.update({
    where: { id: user.id },
    data: { loginAttempts: newAttempts2 }
  });
  console.log('User after update 2:', updated2.email, 'attempts:', updated2.loginAttempts);
}
run().catch(console.error).finally(() => prisma.\\$disconnect());
" 2>&1
`, 'Simulate Prisma Updates on VPS');

  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    conn.end();
  }
}).on('error', err => { console.error('SSH error:', err); process.exit(1); }).connect(config);
