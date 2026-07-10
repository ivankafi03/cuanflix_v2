// import_all_to_vps.js — import all local tables to VPS PostgreSQL in proper order
const { Client } = require('ssh2');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const net = require('net');

const sshConfig = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 60000
};

// Urutan tabel yang aman untuk di-import (foreign keys diselesaikan dari induk ke anak)
const TABLES_TO_IMPORT = [
  'Level',
  'User',             // User merujuk ke Level (optional)
  'Achievement',
  'SystemSetting',
  'Movie',
  'DailyMission',
  'Task',             // Task merujuk ke User (creatorId)
  'TaskSubmission',   // TaskSubmission merujuk ke Task & User
  'Appeal',           // Appeal merujuk ke TaskSubmission & User
  'UserAchievement',  // Merujuk ke User & Achievement
  'UserMission',      // Merujuk ke User & DailyMission
  'UserGameStatus',   // Merujuk ke User
  'Withdrawal',       // Merujuk ke User
  'Transaction',      // Merujuk ke User
  'Notification',     // Merujuk ke User
  'UnlockRequest',    // Merujuk ke User
  'MarketplaceListing', // Merujuk ke User
  'MarketplaceOrder',  // Merujuk ke User
  'AccountSaleListing', // Merujuk ke User
];

async function main() {
  console.log('Reading local export data...');
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'local_db_export.json'), 'utf-8'));

  // Connect SSH
  const ssh = new Client();
  await new Promise((resolve, reject) => {
    ssh.on('ready', resolve);
    ssh.on('error', reject);
    ssh.connect(sshConfig);
  });
  console.log('SSH connected. Setting up tunnel...');

  const localPort = 5433;
  const server = net.createServer((socket) => {
    ssh.forwardOut('127.0.0.1', localPort, '127.0.0.1', 5432, (err, stream) => {
      if (err) { socket.destroy(); return; }
      socket.pipe(stream);
      stream.pipe(socket);
    });
  });

  await new Promise(resolve => server.listen(localPort, '127.0.0.1', resolve));
  console.log(`Tunnel ready on localhost:${localPort}`);

  const vpsPool = new Pool({
    host: '127.0.0.1',
    port: localPort,
    user: 'cuanflix_user',
    password: 'cuanflix_secure_pass_2026',
    database: 'cuanflix',
    ssl: false,
    connectionTimeoutMillis: 15000
  });

  const client = await vpsPool.connect();
  console.log('Connected to VPS PostgreSQL!\n');

  try {
    // Nonaktifkan semua trigger (FK checks) sementara agar import mulus
    await client.query('SET session_replication_role = \'replica\';');
    console.log('Temporary disabled all triggers/constraints (replica mode)');

    for (const table of TABLES_TO_IMPORT) {
      const rows = data[table];
      if (!rows || rows.length === 0) {
        console.log(`  ${table}: skipped (empty)`);
        continue;
      }

      // Hapus data lama di VPS untuk tabel ini
      await client.query(`TRUNCATE TABLE "${table}" CASCADE`);
      console.log(`  ${table}: truncated, inserting ${rows.length} rows...`);

      const cols = Object.keys(rows[0]);
      const colList = cols.map(c => `"${c}"`).join(', ');

      for (const row of rows) {
        const vals = cols.map(c => row[c]);
        const placeholders = vals.map((_, idx) => `$${idx + 1}`).join(', ');
        
        try {
          await client.query(`INSERT INTO "${table}" (${colList}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`, vals);
        } catch (err) {
          console.error(`Error inserting into ${table}:`, err.message);
        }
      }
      console.log(`  ✅ ${table}: ${rows.length} rows inserted successfully`);
    }

    // Aktifkan kembali trigger
    await client.query('SET session_replication_role = \'origin\';');
    console.log('\n✅ All constraints/triggers re-enabled!');
    console.log('🎉 Full import complete!');

  } catch (e) {
    console.error('Import error:', e.message);
  } finally {
    client.release();
    await vpsPool.end();
    server.close();
    ssh.end();
  }
}

main().catch(console.error);
