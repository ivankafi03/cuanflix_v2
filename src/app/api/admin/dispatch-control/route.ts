import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// Get all daily missions (for admin)
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const missions = await prisma.dailyMission.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(missions)
  } catch (error) {
    console.error('Get dispatch-control error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// Create a new daily mission
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { title, description, targetValue, bonusAmount, bonusXp, missionType } = await req.json()

    if (!title || !description || !targetValue || !bonusAmount || !missionType) {
      return NextResponse.json({ message: 'Harap isi semua field wajib!' }, { status: 400 })
    }

    const mission = await prisma.dailyMission.create({
      data: {
        title,
        description,
        targetValue: Number(targetValue),
        bonusAmount: Number(bonusAmount),
        bonusXp: Number(bonusXp || 0),
        missionType,
        isActive: true,
      }
    })

    return NextResponse.json({ message: 'Misi harian berhasil dibuat!', mission }, { status: 201 })
  } catch (error) {
    console.error('Create dispatch-control error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
