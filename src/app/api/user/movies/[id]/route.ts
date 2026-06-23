import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

function obfuscateUrl(url: string | null): string {
  if (!url) return ""
  const buffer = Buffer.from(url, 'utf-8')
  const obfuscated = buffer.map(b => b ^ 42) // XOR key 42
  return Buffer.from(obfuscated).toString('base64')
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  try {
    const movie = await prisma.movie.findUnique({
      where: { id }
    })

    if (!movie) {
      return NextResponse.json({ message: 'Film tidak ditemukan' }, { status: 404 })
    }

    // Check VIP and reward status (Admins bypass)
    const user = await prisma.user.findUnique({
      where: { id: session.user.id }
    })

    const isAdmin = user?.role === 'ADMIN'
    const isVip = isAdmin || (user?.vipUntil ? new Date(user.vipUntil) > new Date() : false)
    
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const hasClaimedToday = user?.lastMovieRewardAt ? new Date(user.lastMovieRewardAt) >= today : false

    // Obfuscate the video and download URLs
    const obfuscatedMovie = {
      ...movie,
      videoUrl: obfuscateUrl(movie.videoUrl),
      downloadUrl: obfuscateUrl(movie.downloadUrl || movie.videoUrl),
      isVip,
      hasClaimedToday,
    }

    return NextResponse.json(obfuscatedMovie)
  } catch (error) {
    console.error('Fetch movie detail error:', error)
    return NextResponse.json({ message: 'Server error' }, { status: 500 })
  }
}
