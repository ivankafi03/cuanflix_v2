// import_to_vps.js — import local DB data to VPS PostgreSQL via SSH tunnel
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

// Tables to import (in order, respecting FK constraints)
// Skip user-specific data (User, Session, Transaction, etc.)
const TABLES_TO_IMPORT = [
  'Level',
  'Achievement',
  'SystemSetting',
  'Movie',
  'Task',
  'DailyMission',
];

async function main() {
  console.log('Reading local export...');
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'local_db_export.json'), 'utf-8'));

  // Connect SSH
  const ssh = new Client();
  
  await new Promise((resolve, reject) => {
    ssh.on('ready', resolve);
    ssh.on('error', reject);
    ssh.connect(sshConfig);
  });
  
  console.log('SSH connected. Setting up tunnel to VPS PostgreSQL...');

  // Create SSH tunnel to VPS PostgreSQL
  const localPort = 5433; // use different port to avoid conflict with local PG
  
  const server = net.createServer((socket) => {
    ssh.forwardOut(
      '127.0.0.1', localPort,
      '127.0.0.1', 5432,
      (err, stream) => {
        if (err) { socket.destroy(); return; }
        socket.pipe(stream);
        stream.pipe(socket);
      }
    );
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
    connectionTimeoutMillis: 10000
  });

  const client = await vpsPool.connect();
  console.log('Connected to VPS PostgreSQL!\n');

  try {
    for (const table of TABLES_TO_IMPORT) {
      const rows = data[table];
      if (!rows || rows.length === 0) {
        console.log(`  ${table}: skipped (empty)`);
        continue;
      }

      // Truncate table first
      await client.query(`TRUNCATE TABLE "${table}" CASCADE`);
      console.log(`  ${table}: truncated, inserting ${rows.length} rows...`);

      // Insert in batches of 100
      const batchSize = 100;
      let inserted = 0;
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const cols = Object.keys(batch[0]);
        const colList = cols.map(c => `"${c}"`).join(', ');

        for (const row of batch) {
          const vals = cols.map(c => row[c]);
          const placeholders = vals.map((_, idx) => `$${idx + 1}`).join(', ');
          await client.query(`INSERT INTO "${table}" (${colList}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`, vals);
          inserted++;
        }
      }
      console.log(`  ✅ ${table}: ${inserted} rows inserted`);
    }

    console.log('\n✅ Import complete!');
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
