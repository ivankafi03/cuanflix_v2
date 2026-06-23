import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const movies = await prisma.movie.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(movies)
  } catch (error) {
    console.error('Admin fetch movies error:', error)
    return NextResponse.json({ message: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ message: 'ID film diperlukan' }, { status: 400 })
  }

  try {
    await prisma.movie.delete({
      where: { id }
    })
    return NextResponse.json({ success: true, message: 'Film berhasil dihapus' })
  } catch (error) {
    console.error('Admin delete movie error:', error)
    return NextResponse.json({ message: 'Gagal menghapus film' }, { status: 500 })
  }
}
