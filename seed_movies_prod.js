// Seed movies from Blogspot mussmov21 to production DB
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Manual parse .env.production.local
function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.substring(0, eqIdx).trim();
    let val = trimmed.substring(eqIdx + 1).trim();
    // Remove surrounding quotes
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv(path.join('d:\\folder_coding\\cuanflix_v2', '.env.production.local'));

async function main() {
  const dbUrl = process.env.cuanflix_v2_POSTGRES_URL_NON_POOLING
    || process.env.cuanflix_v2_DATABASE_URL_UNPOOLED
    || process.env.cuanflix_v2_POSTGRES_URL;

  if (!dbUrl) {
    console.error('❌ Production DB URL not found.');
    process.exit(1);
  }

  console.log('🔗 Connecting to production DB...');
  const pool = new Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
  });

  console.log('🎬 Fetching movies from Blogspot...');
  const res = await fetch('https://mussmov21.blogspot.com/feeds/posts/default?alt=json&max-results=50', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
    }
  });

  if (!res.ok) throw new Error(`Blogspot fetch failed: ${res.status}`);
  const feed = await res.json();
  const entries = feed.feed.entry || [];
  console.log(`📋 Found ${entries.length} entries in feed`);

  let count = 0;
  let skipped = 0;

  for (const entry of entries) {
    const title = entry.title.$t;
    const categories = (entry.category || []).map(c => c.term).join(', ');
    const contentHtml = entry.content.$t;
    const blogspotUrl = (entry.link || []).find(l => l.rel === 'alternate')?.href || null;

    if (!blogspotUrl) { skipped++; continue; }

    // Extract Thumbnail
    let thumbnail = '';
    const imgMatch = contentHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch) {
      thumbnail = imgMatch[1].replace(/\/(s\d+|w\d+|s\d+-c)\//, '/s1600/');
    }

    // Extract Video URL
    let videoUrl = '';
    const iframeMatch = contentHtml.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframeMatch) {
      videoUrl = iframeMatch[1].split('"')[0].split(' ')[0];
    }

    // Extract Synopsis
    let synopsis = '';
    const synMatch = contentHtml.match(/<div class="datanime">[\s\S]*?<div class="smokettl">Synopsis<\/div>[\s\S]*?<p>([\s\S]*?)<\/p>/i);
    if (synMatch) synopsis = synMatch[1].replace(/<[^>]*>/g, '').trim();

    // Extract Details
    let director = '', actors = '', duration = '', quality = '', releaseDate = '';
    const dirMatch = contentHtml.match(/<li><b>Director<\/b>:\s*(.*?)\s*<\/li>/i);
    if (dirMatch) director = dirMatch[1].replace(/Sutradara:\s*/i, '').trim();
    const actMatch = contentHtml.match(/<li><b>Actors<\/b>:\s*(.*?)\s*<\/li>/i);
    if (actMatch) actors = actMatch[1].replace(/Artis:\s*/i, '').trim();
    const durMatch = contentHtml.match(/<li><b>Duration<\/b>:\s*(.*?)\s*<\/li>/i);
    if (durMatch) duration = durMatch[1].trim();
    const qualMatch = contentHtml.match(/<li><b>Quality<\/b>:\s*(.*?)\s*<\/li>/i);
    if (qualMatch) quality = qualMatch[1].trim();
    const relMatch = contentHtml.match(/<li><b>Release<\/b>:\s*(.*?)\s*<\/li>/i);
    if (relMatch) releaseDate = relMatch[1].replace(/Dirilis:\s*/i, '').trim();

    // Extract Download URL
    let downloadUrl = '';
    const dlMatch = contentHtml.match(/<div class="dlbod">[\s\S]*?<a[^>]+href=["']([^"']+)["']/i);
    if (dlMatch) downloadUrl = dlMatch[1];

    try {
      await pool.query(`
        INSERT INTO "Movie" (id, title, thumbnail, synopsis, "videoUrl", "downloadUrl", director, actors, genre, duration, quality, "releaseDate", "blogspotUrl", "createdAt", "updatedAt")
        VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
        ON CONFLICT ("blogspotUrl") DO UPDATE SET
          title = EXCLUDED.title,
          thumbnail = EXCLUDED.thumbnail,
          synopsis = EXCLUDED.synopsis,
          "videoUrl" = EXCLUDED."videoUrl",
          "downloadUrl" = EXCLUDED."downloadUrl",
          director = EXCLUDED.director,
          actors = EXCLUDED.actors,
          genre = EXCLUDED.genre,
          duration = EXCLUDED.duration,
          quality = EXCLUDED.quality,
          "releaseDate" = EXCLUDED."releaseDate",
          "updatedAt" = NOW()
      `, [
        title,
        thumbnail || null,
        synopsis || null,
        videoUrl || null,
        downloadUrl || null,
        director || null,
        actors || null,
        categories || null,
        duration || null,
        quality || 'HD',
        releaseDate || null,
        blogspotUrl
      ]);
      count++;
      console.log(`  ✅ [${count}] ${title}`);
    } catch (err) {
      console.error(`  ❌ Failed "${title}":`, err.message);
      skipped++;
    }
  }

  await pool.end();
  console.log(`\n🎉 Done! Inserted/updated ${count} movies, skipped ${skipped}`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
