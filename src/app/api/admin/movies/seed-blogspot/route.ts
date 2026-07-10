import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
// Extend function timeout to 60s for bulk seeding
export const maxDuration = 60

// Temporary seed endpoint - callable with secret key
// DELETE THIS FILE after seeding is done
export async function POST(req: NextRequest) {
  // Simple secret key auth (no session required)
  const secret = req.headers.get("x-seed-secret")
  const expectedSecret = process.env.AUTH_SECRET?.substring(0, 32) || "cuanflix-seed-secret-2024"

  if (secret !== expectedSecret) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    console.log("🎬 Fetching movies from Blogspot...")
    const resFeed = await fetch(
      "https://mussmov21.blogspot.com/feeds/posts/default?alt=json&max-results=50",
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
        },
        next: { revalidate: 0 },
      }
    )

    if (!resFeed.ok) throw new Error(`Blogspot feed error: ${resFeed.status}`)
    const feed = await resFeed.json()
    const entries = feed.feed.entry || []

    let count = 0
    let skipped = 0
    const errors: string[] = []

    for (const entry of entries) {
      const title: string = entry.title.$t
      const categories = (entry.category || []).map((c: any) => c.term).join(", ")
      const contentHtml: string = entry.content.$t
      const blogspotUrl: string | null =
        (entry.link || []).find((l: any) => l.rel === "alternate")?.href || null

      if (!blogspotUrl) { skipped++; continue }

      // Extract Thumbnail
      let thumbnail = ""
      const imgMatch = contentHtml.match(/<img[^>]+src=["']([^"']+)["']/i)
      if (imgMatch) thumbnail = imgMatch[1].replace(/\/(s\d+|w\d+|s\d+-c)\//, "/s1600/")

      // Extract Video URL
      let videoUrl = ""
      const iframeMatch = contentHtml.match(/<iframe[^>]+src=["']([^"']+)["']/i)
      if (iframeMatch) videoUrl = iframeMatch[1].split('"')[0].split(" ")[0]

      // Extract Synopsis
      let synopsis = ""
      const synMatch = contentHtml.match(
        /<div class="datanime">[\s\S]*?<div class="smokettl">Synopsis<\/div>[\s\S]*?<p>([\s\S]*?)<\/p>/i
      )
      if (synMatch) synopsis = synMatch[1].replace(/<[^>]*>/g, "").trim()

      // Extract Details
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
      } catch (err: any) {
        errors.push(`"${title}": ${err.message}`)
        skipped++
      }
    }

    return NextResponse.json({
      success: true,
      message: `✅ Berhasil seed ${count} film dari Blogspot! (${skipped} dilewati)`,
      count,
      skipped,
      errors: errors.slice(0, 5),
    })
  } catch (error: any) {
    console.error("Seed movies error:", error)
    return NextResponse.json(
      { success: false, message: "Gagal: " + error.message },
      { status: 500 }
    )
  }
}
