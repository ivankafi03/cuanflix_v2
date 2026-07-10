// export_local_db.js — connect to local PostgreSQL and export all data
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const localPool = new Pool({
  host: 'localhost',
  port: 5432,
  user: 'cuanflix_user',
  password: 'cuanflix_pass',
  database: 'cuanflix_v2',
  connectionTimeoutMillis: 5000
});

async function exportTable(client, tableName) {
  try {
    const res = await client.query(`SELECT * FROM "${tableName}"`);
    console.log(`  ${tableName}: ${res.rows.length} rows`);
    return res.rows;
  } catch (e) {
    console.log(`  ${tableName}: ERROR - ${e.message}`);
    return [];
  }
}

async function main() {
  let client;
  try {
    client = await localPool.connect();
    console.log('✅ Connected to local PostgreSQL!\n');

    // Get all tables
    const tablesRes = await client.query(`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename
    `);
    const tables = tablesRes.rows.map(r => r.tablename);
    console.log('Tables found:', tables.join(', '), '\n');

    const exportData = {};
    for (const table of tables) {
      exportData[table] = await exportTable(client, table);
    }

    // Save to JSON
    const outPath = path.join(__dirname, 'local_db_export.json');
    fs.writeFileSync(outPath, JSON.stringify(exportData, null, 2));
    console.log(`\n✅ Exported to ${outPath}`);
    console.log(`File size: ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB`);

  } catch (e) {
    console.error('❌ Connection failed:', e.message);
    console.log('\nPossible reasons:');
    console.log('- Docker container not running (try: docker-compose up -d)');
    console.log('- Local PostgreSQL not installed/running');
    console.log('- Different port or credentials');
  } finally {
    if (client) client.release();
    await localPool.end();
  }
}

main();
