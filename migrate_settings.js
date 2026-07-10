// migrate_settings.js — read local SQLite SystemSettings + upload to VPS PostgreSQL
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Read local SQLite
const dbPath = path.join(__dirname, 'dev.db');
const db = new Database(dbPath, { readonly: true });

console.log('=== Local SystemSettings ===');
try {
  const rows = db.prepare('SELECT key, value FROM SystemSetting').all();
  rows.forEach(row => {
    const val = row.value ? row.value.substring(0, 100) : '(null)';
    console.log(`  ${row.key}: ${val}`);
  });
  
  // Save to JSON
  const output = path.join(__dirname, 'local_settings.json');
  fs.writeFileSync(output, JSON.stringify(rows, null, 2));
  console.log(`\nSaved to ${output}`);
} catch (e) {
  console.error('Error reading SQLite:', e.message);
  // Try different table name
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables:', tables.map(t => t.name).join(', '));
}

db.close();
