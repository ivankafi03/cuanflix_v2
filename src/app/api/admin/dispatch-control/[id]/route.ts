import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// Update/Toggle daily mission
export async function PUT(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id: missionId } = await params

  try {
    const { isActive, title, description, targetValue, bonusAmount, bonusXp, missionType } = await req.json()

    // Retrieve existing mission
    const existing = await prisma.dailyMission.findUnique({
      where: { id: missionId }
    })

    if (!existing) {
      return NextResponse.json({ message: 'Misi tidak ditemukan!' }, { status: 404 })
    }

    const updated = await prisma.dailyMission.update({
      where: { id: missionId },
      data: {
        isActive: isActive !== undefined ? isActive : existing.isActive,
        title: title || existing.title,
        description: description || existing.description,
        targetValue: targetValue !== undefined ? Number(targetValue) : existing.targetValue,
        bonusAmount: bonusAmount !== undefined ? Number(bonusAmount) : Number(existing.bonusAmount),
        bonusXp: bonusXp !== undefined ? Number(bonusXp) : existing.bonusXp,
        missionType: missionType || existing.missionType,
      }
    })

    return NextResponse.json({ message: 'Misi berhasil diperbarui!', mission: updated })
  } catch (error) {
    console.error('Update dispatch-control error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

// Delete daily mission
export async function DELETE(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id: missionId } = await params

  try {
    // Delete any dependent user missions first
    await prisma.userMission.deleteMany({
      where: { missionId }
    })

    await prisma.dailyMission.delete({
      where: { id: missionId }
    })

    return NextResponse.json({ message: 'Misi harian berhasil dihapus!' })
  } catch (error) {
    console.error('Delete dispatch-control error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
