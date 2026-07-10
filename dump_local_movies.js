const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
  connectionString: 'postgresql://cuanflix_user:cuanflix_pass@localhost:5432/cuanflix_v2'
});

const escape = (s) => s ? s.replace(/'/g, "''") : null;
const t = (v) => v !== null && v !== undefined && v !== '' ? `'${escape(String(v))}'` : 'NULL';

async function main() {
  const result = await pool.query('SELECT * FROM "Movie" ORDER BY "createdAt" ASC');
  console.log(`Total movies in local DB: ${result.rows.length}`);

  // First delete all existing movies, then re-insert fresh from local
  let sql = `-- CuanFlix Movie Seed SQL (from local DB)\n-- Generated: ${new Date().toISOString()}\n-- Total: ${result.rows.length} movies\n\n`;
  sql += `-- Hapus semua film lama dulu biar tidak konflik\nDELETE FROM "Movie";\n\n`;

  for (const m of result.rows) {
    sql += `INSERT INTO "Movie" (id, title, thumbnail, synopsis, "videoUrl", "downloadUrl", director, actors, genre, duration, quality, "releaseDate", "blogspotUrl", "imdbId", "tmdbId", rating, language, country, "isTester", "createdAt", "updatedAt")\n`;
    sql += `VALUES (${t(m.id)}, ${t(m.title)}, ${t(m.thumbnail)}, ${t(m.synopsis)}, ${t(m.videoUrl)}, ${t(m.downloadUrl)}, ${t(m.director)}, ${t(m.actors)}, ${t(m.genre)}, ${t(m.duration)}, ${t(m.quality)}, ${t(m.releaseDate)}, ${t(m.blogspotUrl)}, ${t(m.imdbId)}, ${m.tmdbId !== null ? m.tmdbId : 'NULL'}, ${m.rating !== null ? m.rating : 'NULL'}, ${t(m.language)}, ${t(m.country)}, ${m.isTester}, NOW(), NOW());\n\n`;
  }

  fs.writeFileSync('movies_from_local.sql', sql);
  console.log(`✅ SQL saved to movies_from_local.sql`);
  await pool.end();
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });
