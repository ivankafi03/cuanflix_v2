import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') || ''
  const genre = searchParams.get('genre') || ''

  try {
    const where: any = {}

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { synopsis: { contains: q, mode: 'insensitive' } },
        { actors: { contains: q, mode: 'insensitive' } },
      ]
    }

    if (genre && genre !== 'Semua') {
      where.genre = { contains: genre, mode: 'insensitive' }
    }

    const movies = await prisma.movie.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        thumbnail: true,
        synopsis: true,
        genre: true,
        duration: true,
        quality: true,
        releaseDate: true,
        director: true,
        actors: true,
        isTester: true,
      }
    })

    return NextResponse.json(movies)
  } catch (error) {
    console.error('Fetch movies list error:', error)
    return NextResponse.json({ message: 'Server error' }, { status: 500 })
  }
}
