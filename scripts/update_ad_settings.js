const dotenv = require('dotenv');
dotenv.config();
const { Client } = require('pg');

async function main() {
  let dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("DATABASE_URL is not defined in process.env");
    process.exit(1);
  }
  
  dbUrl = dbUrl.trim();
  if (dbUrl.startsWith('"') && dbUrl.endsWith('"')) {
    dbUrl = dbUrl.slice(1, -1);
  }
  
  const client = new Client({
    connectionString: dbUrl,
    ssl: dbUrl.includes("localhost") || dbUrl.includes("127.0.0.1") ? false : { rejectUnauthorized: false }
  });
  
  await client.connect();
  
  const directLink = "https://www.effectivecpmnetwork.com/xzgfq5xkc8?key=55406436bb6e7d868ad1a2c1d9a3f4fc";
  
  const crypto = require('crypto');
  const id = crypto.randomUUID();
  
  // Upsert using raw SQL
  await client.query(`
    INSERT INTO "SystemSetting" ("id", "key", "value", "label", "updatedAt")
    VALUES ($1, 'GAME_AD_URLS', $2, 'Daftar URL Iklan Simulasi (koma)', NOW())
    ON CONFLICT ("key") 
    DO UPDATE SET "value" = $2, "updatedAt" = NOW()
  `, [id, directLink]);
  
  console.log("GAME_AD_URLS successfully updated to Adsterra Smartlink via pg!");
  await client.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
