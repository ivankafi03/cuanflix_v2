import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import * as fs from "fs"
import * as path from "path"

// Parse .env.production.local manually
function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return
  const content = fs.readFileSync(filePath, "utf8")
  for (const line of content.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eqIdx = trimmed.indexOf("=")
    if (eqIdx === -1) continue
    const key = trimmed.substring(0, eqIdx).trim()
    let val = trimmed.substring(eqIdx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

loadEnvFile(path.resolve(".env.production.local"))

async function main() {
  const dbUrl =
    process.env.cuanflix_v2_POSTGRES_URL_NON_POOLING ||
    process.env.cuanflix_v2_DATABASE_URL_UNPOOLED ||
    process.env.cuanflix_v2_POSTGRES_URL ||
    process.env.cuanflix_v2_DATABASE_URL

  if (!dbUrl || dbUrl.trim() === "") {
    console.error("❌ DB URL kosong atau tidak ditemukan.")
    console.log("Env keys found:", Object.keys(process.env).filter(k => k.includes("cuanflix")).join(", "))
    process.exit(1)
  }

  console.log("🔗 Connecting:", dbUrl.substring(0, 50) + "...")
  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  console.log("🎬 Fetching movies from Blogspot...")
  const res = await fetch(
    "https://mussmov21.blogspot.com/feeds/posts/default?alt=json&max-results=50",
    {
      headers: { "User-Agent": "Mozilla/5.0 Chrome/115.0.0.0" },
    }
  )
  if (!res.ok) throw new Error(`Blogspot error: ${res.status}`)
  const feed = await res.json() as any
  const entries = feed.feed.entry || []
  console.log(`📋 ${entries.length} entries found`)

  let count = 0
  let skipped = 0

  for (const entry of entries) {
    const title: string = entry.title.$t
    const categories = (entry.category || []).map((c: any) => c.term).join(", ")
    const contentHtml: string = entry.content.$t
    const blogspotUrl: string | null = (entry.link || []).find((l: any) => l.rel === "alternate")?.href || null

    if (!blogspotUrl) { skipped++; continue }

    let thumbnail = ""
    const imgMatch = contentHtml.match(/<img[^>]+src=["']([^"']+)["']/i)
    if (imgMatch) thumbnail = imgMatch[1].replace(/\/(s\d+|w\d+|s\d+-c)\//, "/s1600/")

    let videoUrl = ""
    const iframeMatch = contentHtml.match(/<iframe[^>]+src=["']([^"']+)["']/i)
    if (iframeMatch) videoUrl = iframeMatch[1].split('"')[0].split(" ")[0]

    let synopsis = ""
    const synMatch = contentHtml.match(/<div class="datanime">[\s\S]*?<div class="smokettl">Synopsis<\/div>[\s\S]*?<p>([\s\S]*?)<\/p>/i)
    if (synMatch) synopsis = synMatch[1].replace(/<[^>]*>/g, "").trim()

    let director = "", actors = "", duration = "", quality = "", releaseDate = ""
    const dirMatch = contentHtml.match(/<li><b>Director<\/b>:\s*(.*?)\s*<\/li>/i)
    if (dirMatch) director = dirMatch[1].replace(/Sutradara:\s*/i, "").trim()
    const actMatch = contentHtml.match(/<li><b>Actors<\/b>:\s*(.*?)\s*<\/li>/i)
    if (actMatch) actors = actMatch[1].replace(/Artis:\s*/i, "").trim()
    const durMatch = contentHtml.match(/<li><b>Duration<\/b>:\s*(.*?)\s*<\/li>/i)
    if (durMatch) duration = durMatch[1].trim()
    const qualMatch = contentHtml.match(/<li><b>Quality<\/b>:\s*(.*?)\s*<\/li>/i)
    if (qualMatch) quality = qualMatch[1].trim()
    const relMatch = contentHtml.match(/<li><b>Release<\/b>:\s*(.*?)\s*<\/li>/i)
    if (relMatch) releaseDate = relMatch[1].replace(/Dirilis:\s*/i, "").trim()

    let downloadUrl = ""
    const dlMatch = contentHtml.match(/<div class="dlbod">[\s\S]*?<a[^>]+href=["']([^"']+)["']/i)
    if (dlMatch) downloadUrl = dlMatch[1]

    try {
      await prisma.movie.upsert({
        where: { blogspotUrl },
        update: {
          title,
          thumbnail: thumbnail || null,
          synopsis: synopsis || null,
          videoUrl: videoUrl || null,
          downloadUrl: downloadUrl || null,
          director: director || null,
          actors: actors || null,
          genre: categories || null,
          duration: duration || null,
          quality: quality || "HD",
          releaseDate: releaseDate || null,
        },
        create: {
          title,
          thumbnail: thumbnail || null,
          synopsis: synopsis || null,
          videoUrl: videoUrl || null,
          downloadUrl: downloadUrl || null,
          director: director || null,
          actors: actors || null,
          genre: categories || null,
          duration: duration || null,
          quality: quality || "HD",
          releaseDate: releaseDate || null,
          blogspotUrl,
        },
      })
      count++
      console.log(`  ✅ [${count}] ${title}`)
    } catch (err: any) {
      console.error(`  ❌ "${title}": ${err.message}`)
      skipped++
    }
  }

  await prisma.$disconnect()
  console.log(`\n🎉 Done! ${count} movies seeded, ${skipped} skipped.`)
}

main().catch(e => { console.error(e); process.exit(1) })
