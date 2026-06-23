import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// TMDB API helper
const TMDB_API_KEY = process.env.TMDB_API_KEY || ''
const TMDB_BASE = 'https://api.themoviedb.org/3'

async function fetchTMDB(path: string) {
  const url = `${TMDB_BASE}${path}&api_key=${TMDB_API_KEY}`
  const res = await fetch(url, { next: { revalidate: 0 } })
  if (!res.ok) throw new Error(`TMDB error: ${res.status}`)
  return res.json()
}

// GET /api/admin/movies/sync?query=avengers
// Searches TMDB and returns results for admin to pick from
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const query = searchParams.get('query')

  if (!query) {
    return NextResponse.json({ message: 'Parameter query diperlukan' }, { status: 400 })
  }

  if (!TMDB_API_KEY) {
    return NextResponse.json({ message: 'TMDB_API_KEY belum dikonfigurasi di .env' }, { status: 500 })
  }

  try {
    const data = await fetchTMDB(`/search/movie?query=${encodeURIComponent(query)}&language=id-ID&include_adult=false`)
    
    const results = (data.results || []).slice(0, 10).map((m: any) => ({
      tmdbId: m.id,
      title: m.title,
      originalTitle: m.original_title,
      releaseDate: m.release_date,
      overview: m.overview,
      posterPath: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : null,
      backdropPath: m.backdrop_path ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}` : null,
      rating: m.vote_average,
      language: m.original_language,
    }))

    return NextResponse.json({ results })
  } catch (error: any) {
    return NextResponse.json({ message: 'Gagal mencari film: ' + error.message }, { status: 500 })
  }
}

// POST /api/admin/movies/sync
// Body: { source: 'blogspot' } OR { source: 'tmdb', tmdbId: number }
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { source, tmdbId } = body

    // Option 1: Blogspot sync
    if (source === 'blogspot') {
      const resFeed = await fetch('https://mussmov21.blogspot.com/feeds/posts/default?alt=json&max-results=50', {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
        },
        next: { revalidate: 0 }
      })
      
      if (!resFeed.ok) throw new Error(`Blogspot feed error: ${resFeed.status}`)
      const feed = await resFeed.json()
      const entries = feed.feed.entry || []

      let count = 0
      for (const entry of entries) {
        const title = entry.title.$t
        const categories = (entry.category || []).map((c: any) => c.term).join(', ')
        const contentHtml = entry.content.$t
        const blogspotUrl = (entry.link || []).find((l: any) => l.rel === 'alternate')?.href || null

        if (!blogspotUrl) continue

        // 1. Extract Thumbnail
        let thumbnail = ''
        const imgRegex = /<img[^>]+src=["']([^"']+)["']/i
        const imgMatch = contentHtml.match(imgRegex)
        if (imgMatch) {
          thumbnail = imgMatch[1]
          // Upgrade Blogger images to high-resolution (s1600) instead of low-res
          thumbnail = thumbnail.replace(/\/(s\d+|w\d+|s\d+-c)\//, '/s1600/')
        }

        // 2. Extract Iframe Video URL
        let videoUrl = ''
        const iframeRegex = /<iframe[^>]+src=["']([^"']+)["']/i
        const iframeMatch = contentHtml.match(iframeRegex)
        if (iframeMatch) {
          videoUrl = iframeMatch[1].split('"')[0].split(' ')[0]
        }

        // 3. Extract Synopsis
        let synopsis = ''
        const synRegex = /<div class="datanime">[\s\S]*?<div class="smokettl">Synopsis<\/div>[\s\S]*?<p>([\s\S]*?)<\/p>/i
        const synMatch = contentHtml.match(synRegex)
        if (synMatch) {
          synopsis = synMatch[1].replace(/<[^>]*>/g, '').trim()
        }

        // 4. Extract Details
        let director = ''
        let actors = ''
        let duration = ''
        let quality = ''
        let releaseDate = ''

        const dirRegex = /<li><b>Director<\/b>:\s*(.*?)\s*<\/li>/i
        const actRegex = /<li><b>Actors<\/b>:\s*(.*?)\s*<\/li>/i
        const durRegex = /<li><b>Duration<\/b>:\s*(.*?)\s*<\/li>/i
        const qualRegex = /<li><b>Quality<\/b>:\s*(.*?)\s*<\/li>/i
        const relRegex = /<li><b>Release<\/b>:\s*(.*?)\s*<\/li>/i

        const dirMatch = contentHtml.match(dirRegex)
        if (dirMatch) director = dirMatch[1].replace(/Sutradara:\s*/i, '').trim()

        const actMatch = contentHtml.match(actRegex)
        if (actMatch) actors = actMatch[1].replace(/Artis:\s*/i, '').trim()

        const durMatch = contentHtml.match(durRegex)
        if (durMatch) duration = durMatch[1].trim()

        const qualMatch = contentHtml.match(qualRegex)
        if (qualMatch) quality = qualMatch[1].trim()

        const relMatch = contentHtml.match(relRegex)
        if (relMatch) releaseDate = relMatch[1].replace(/Dirilis:\s*/i, '').trim()

        // 5. Extract Download Url
        let downloadUrl = ''
        const dlRegex = /<div class="dlbod">[\s\S]*?<a[^>]+href=["']([^"']+)["']/i
        const dlMatch = contentHtml.match(dlRegex)
        if (dlMatch) {
          downloadUrl = dlMatch[1]
        }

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
            quality: quality || 'HD',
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
            quality: quality || 'HD',
            releaseDate: releaseDate || null,
            blogspotUrl,
          }
        })
        count++
      }

      return NextResponse.json({
        success: true,
        message: `Berhasil mensinkronkan ${count} film dari MussMov21!`,
      })
    }

    // Option 2: TMDB Sync
    if (!TMDB_API_KEY) {
      return NextResponse.json({ message: 'TMDB_API_KEY belum dikonfigurasi di .env' }, { status: 500 })
    }

    if (!tmdbId) {
      return NextResponse.json({ message: 'tmdbId diperlukan' }, { status: 400 })
    }

    // Fetch full movie details including external IDs
    const [details, externalIds, credits] = await Promise.all([
      fetchTMDB(`/movie/${tmdbId}?language=id-ID`),
      fetchTMDB(`/movie/${tmdbId}/external_ids?`),
      fetchTMDB(`/movie/${tmdbId}/credits?language=id-ID`),
    ])

    const imdbId = externalIds.imdb_id || null
    const title = details.title || details.original_title
    const thumbnail = details.poster_path
      ? `https://image.tmdb.org/t/p/w500${details.poster_path}`
      : null
    const synopsis = details.overview || ''
    const genre = (details.genres || []).map((g: any) => g.name).join(', ') || 'Lainnya'
    const duration = details.runtime ? `${details.runtime} min` : ''
    const releaseDate = details.release_date || ''
    const rating = details.vote_average || null
    const language = details.original_language || ''
    const country = (details.production_countries || []).map((c: any) => c.name).join(', ')

    // Director from credits
    const director = (credits.crew || [])
      .filter((c: any) => c.job === 'Director')
      .map((c: any) => c.name)
      .slice(0, 2)
      .join(', ')

    // Top 5 actors
    const actors = (credits.cast || [])
      .slice(0, 5)
      .map((c: any) => c.name)
      .join(', ')

    const movie = await prisma.movie.upsert({
      where: { tmdbId },
      update: {
        title,
        thumbnail,
        synopsis,
        genre,
        duration,
        releaseDate,
        director,
        actors,
        rating,
        language,
        country,
        imdbId,
        quality: 'HD',
      },
      create: {
        title,
        thumbnail,
        synopsis,
        genre,
        duration,
        releaseDate,
        director,
        actors,
        rating,
        language,
        country,
        imdbId,
        tmdbId,
        quality: 'HD',
      }
    })

    return NextResponse.json({
      success: true,
      message: `Film "${title}" berhasil ditambahkan!`,
      movie,
    })
  } catch (error: any) {
    console.error('Error adding movie:', error)
    return NextResponse.json({
      success: false,
      message: 'Gagal sinkronisasi: ' + (error.message || '')
    }, { status: 500 })
  }
}
