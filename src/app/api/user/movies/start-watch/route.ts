import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { encryptToken } from "@/lib/crypto"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || !session.user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    const body = await req.json()
    const { movieId } = body

    if (!movieId) {
      return NextResponse.json({ message: 'Movie ID diperlukan' }, { status: 400 })
    }

    // Fetch user and check VIP status
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, vipUntil: true }
    })

    if (!user) {
      return NextResponse.json({ message: 'Pengguna tidak ditemukan' }, { status: 404 })
    }

    const isAdmin = user.role === 'ADMIN'
    const isVip = isAdmin || (user.vipUntil && new Date(user.vipUntil) > new Date())
    if (!isVip) {
      return NextResponse.json({ message: 'Status VIP diperlukan untuk menonton film' }, { status: 403 })
    }

    // Verify movie exists
    const movie = await prisma.movie.findUnique({
      where: { id: movieId }
    })

    if (!movie) {
      return NextResponse.json({ message: 'Film tidak ditemukan' }, { status: 404 })
    }

    // Generate cryptographic token
    const tokenPayload = {
      userId,
      movieId,
      startTime: new Date().toISOString()
    }
    const watchToken = encryptToken(tokenPayload)

    return NextResponse.json({
      success: true,
      token: watchToken
    })

  } catch (error: any) {
    console.error('Start watch session error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server: ' + (error.message || '') }, { status: 500 })
  }
}
