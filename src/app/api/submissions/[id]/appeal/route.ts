import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const { id: submissionId } = await params

  try {
    const { reason } = await req.json()
    if (!reason || !reason.trim()) {
      return NextResponse.json({ message: 'Alasan banding wajib diisi' }, { status: 400 })
    }

    // Find submission
    const submission = await prisma.taskSubmission.findUnique({
      where: { id: submissionId },
      include: { task: true }
    })

    if (!submission) {
      return NextResponse.json({ message: 'Pengerjaan tidak ditemukan' }, { status: 404 })
    }

    if (submission.workerId !== session.user.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    if (submission.status !== 'REJECTED') {
      return NextResponse.json({ message: 'Hanya pengerjaan yang ditolak yang dapat diajukan banding' }, { status: 400 })
    }

    // Check if already appealed
    const existingAppeal = await prisma.appeal.findUnique({
      where: { submissionId }
    })
    if (existingAppeal) {
      return NextResponse.json({ message: 'Banding sudah diajukan untuk pengerjaan ini' }, { status: 400 })
    }

    // Create appeal and update status
    await prisma.$transaction([
      prisma.appeal.create({
        data: {
          submissionId,
          workerId: session.user.id,
          workerReason: reason,
        }
      }),
      prisma.taskSubmission.update({
        where: { id: submissionId },
        data: { status: 'APPEALING' }
      })
    ])

    return NextResponse.json({ message: 'Banding berhasil diajukan' }, { status: 201 })
  } catch (error) {
    console.error('Submit appeal error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
