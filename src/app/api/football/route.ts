import { NextResponse } from "next/server"

const SCOREBAT_URL = "https://www.scorebat.com/video-api/v3/"

// Daftar CORS proxy fallback
const PROXIES = [
  `https://api.allorigins.win/raw?url=${encodeURIComponent(SCOREBAT_URL)}`,
  `https://corsproxy.io/?url=${encodeURIComponent(SCOREBAT_URL)}`,
  `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(SCOREBAT_URL)}`,
]

export const dynamic = "force-dynamic"

async function fetchWithFallback(): Promise<any> {
  let lastError: Error | null = null

  for (const proxyUrl of PROXIES) {
    try {
      const res = await fetch(proxyUrl, {
        cache: "no-store",
        headers: { "Accept": "application/json" },
        signal: AbortSignal.timeout(10000), // 10s timeout per proxy
      })
      if (!res.ok) continue
      const text = await res.text()
      const data = JSON.parse(text)
      return data
    } catch (e: any) {
      lastError = e
      console.warn(`[/api/football] Proxy ${proxyUrl} failed:`, e?.message)
      continue
    }
  }

  throw lastError ?? new Error("Semua proxy gagal")
}

export async function GET() {
  try {
    const data = await fetchWithFallback()
    const matches = data?.response ?? (Array.isArray(data) ? data : [])

    const cleaned = matches.map((m: any) => ({
      title: m.title ?? "",
      competition: m.competition ?? "",
      competitionUrl: m.competitionUrl ?? "",
      matchviewUrl: m.matchviewUrl ?? "",
      thumbnail: m.thumbnail ?? null,
      date: m.date ?? null,
      homeTeam: m.homeTeam ?? null,
      awayTeam: m.awayTeam ?? null,
      videos: (m.videos ?? []).map((v: any) => ({
        id: v.id,
        title: v.title,
        embed: v.embed,
      })),
    }))

    return NextResponse.json(cleaned, {
      headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=86400" },
    })
  } catch (err: any) {
    console.error("[/api/football] All proxies failed:", err?.message)
    return NextResponse.json(
      { error: "Gagal mengambil data highlight. Coba lagi nanti." },
      { status: 500 }
    )
  }
}
