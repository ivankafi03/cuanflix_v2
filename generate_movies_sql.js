// Fetch movies from Blogspot and generate SQL INSERT statements
const fs = require('fs');

async function main() {
  console.log('🎬 Fetching movies from Blogspot...');
  const res = await fetch(
    'https://mussmov21.blogspot.com/feeds/posts/default?alt=json&max-results=50',
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      }
    }
  );

  if (!res.ok) throw new Error(`Blogspot error: ${res.status}`);
  const feed = await res.json();
  const entries = feed.feed.entry || [];
  console.log(`📋 Found ${entries.length} entries`);

  const escape = (s) => s ? s.replace(/'/g, "''") : null;

  let sql = `-- CuanFlix Movie Seed SQL\n-- Paste this into Neon SQL Editor\n-- Generated: ${new Date().toISOString()}\n\n`;

  let count = 0;
  for (const entry of entries) {
    const title = entry.title.$t;
    const categories = (entry.category || []).map(c => c.term).join(', ');
    const contentHtml = entry.content.$t;
    const blogspotUrl = (entry.link || []).find(l => l.rel === 'alternate')?.href || null;

    if (!blogspotUrl) continue;

    let thumbnail = '';
    const imgMatch = contentHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch) thumbnail = imgMatch[1].replace(/\/(s\d+|w\d+|s\d+-c)\//, '/s1600/');

    let videoUrl = '';
    const iframeMatch = contentHtml.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframeMatch) videoUrl = iframeMatch[1].split('"')[0].split(' ')[0];

    let synopsis = '';
    const synMatch = contentHtml.match(/<div class="datanime">[\s\S]*?<div class="smokettl">Synopsis<\/div>[\s\S]*?<p>([\s\S]*?)<\/p>/i);
    if (synMatch) synopsis = synMatch[1].replace(/<[^>]*>/g, '').trim();

    let director = '', actors = '', duration = '', quality = 'HD', releaseDate = '';
    const dirMatch = contentHtml.match(/<li><b>Director<\/b>:\s*(.*?)\s*<\/li>/i);
    if (dirMatch) director = dirMatch[1].replace(/Sutradara:\s*/i, '').trim();
    const actMatch = contentHtml.match(/<li><b>Actors<\/b>:\s*(.*?)\s*<\/li>/i);
    if (actMatch) actors = actMatch[1].replace(/Artis:\s*/i, '').trim();
    const durMatch = contentHtml.match(/<li><b>Duration<\/b>:\s*(.*?)\s*<\/li>/i);
    if (durMatch) duration = durMatch[1].trim();
    const qualMatch = contentHtml.match(/<li><b>Quality<\/b>:\s*(.*?)\s*<\/li>/i);
    if (qualMatch) quality = qualMatch[1].trim() || 'HD';
    const relMatch = contentHtml.match(/<li><b>Release<\/b>:\s*(.*?)\s*<\/li>/i);
    if (relMatch) releaseDate = relMatch[1].replace(/Dirilis:\s*/i, '').trim();

    const t = (v) => v ? `'${escape(v)}'` : 'NULL';

    sql += `INSERT INTO "Movie" (id, title, thumbnail, synopsis, "videoUrl", director, actors, genre, duration, quality, "releaseDate", "blogspotUrl", "createdAt", "updatedAt")\n`;
    sql += `VALUES (gen_random_uuid()::text, ${t(title)}, ${t(thumbnail)}, ${t(synopsis)}, ${t(videoUrl)}, ${t(director)}, ${t(actors)}, ${t(categories)}, ${t(duration)}, ${t(quality)}, ${t(releaseDate)}, ${t(blogspotUrl)}, NOW(), NOW())\n`;
    sql += `ON CONFLICT ("blogspotUrl") DO UPDATE SET title=EXCLUDED.title, thumbnail=EXCLUDED.thumbnail, "updatedAt"=NOW();\n\n`;
    count++;
  }

  fs.writeFileSync('movies_seed.sql', sql);
  console.log(`\n✅ Generated SQL for ${count} movies → movies_seed.sql`);
  console.log('📋 Paste file ini ke Neon SQL Editor!');
}

main().catch(e => { console.error(e); process.exit(1); });
