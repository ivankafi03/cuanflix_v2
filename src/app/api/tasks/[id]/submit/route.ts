import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

const ALLOWED_SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ALLOWED_SCREENSHOT_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
}
const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024 // 5MB

export async function POST(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const { id: taskId } = await params

  try {
    const formData = await req.formData()
    const file = formData.get('screenshot') as File | null
    const note = formData.get('note') as string | null

    // Validate task exists and is active
    const task = await prisma.task.findFirst({
      where: { id: taskId, status: 'ACTIVE', remainingSlots: { gt: 0 } }
    })
    if (!task) return NextResponse.json({ message: 'Tugas tidak ditemukan atau tidak aktif' }, { status: 404 })

    // Check if already submitted
    const existing = await prisma.taskSubmission.findUnique({
      where: { taskId_workerId: { taskId, workerId: session.user.id } }
    })
    if (existing) return NextResponse.json({ message: 'Kamu sudah mengerjakan tugas ini' }, { status: 400 })

    // Check not own task
    if (task.creatorId === session.user.id) {
      return NextResponse.json({ message: 'Kamu tidak bisa mengerjakan tugas sendiri' }, { status: 400 })
    }

    // Upload screenshot
    let screenshotUrl: string | undefined
    if (file) {
      // Validasi ukuran file
      if (file.size > MAX_SCREENSHOT_SIZE) {
        return NextResponse.json({ message: 'Ukuran screenshot maksimal 5MB' }, { status: 400 })
      }
      // Validasi MIME type
      if (!ALLOWED_SCREENSHOT_TYPES.includes(file.type)) {
        return NextResponse.json({ message: 'Hanya file gambar (JPG, PNG, WebP, GIF) yang diizinkan' }, { status: 400 })
      }
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'proofs')
      await mkdir(uploadsDir, { recursive: true })
      // Paksa ekstensi aman dari MIME type
      const safeExt = ALLOWED_SCREENSHOT_EXT[file.type] || '.jpg'
      const filename = `${Date.now()}-${session.user.id}${safeExt}`
      await writeFile(path.join(uploadsDir, filename), buffer)
      screenshotUrl = `/uploads/proofs/${filename}`
    }

    const autoApproveAt = new Date()
    autoApproveAt.setHours(autoApproveAt.getHours() + 24)

    const submission = await prisma.taskSubmission.create({
      data: {
        taskId,
        workerId: session.user.id,
        screenshotUrl,
        note,
        submittedAt: new Date(),
        autoApproveAt,
        status: 'PENDING',
      }
    })

    // Decrease remaining slots
    await prisma.task.update({
      where: { id: taskId },
      data: { remainingSlots: { decrement: 1 } }
    })

    // Notify advertiser
    await prisma.notification.create({
      data: {
        userId: task.creatorId,
        title: 'Bukti Tugas Diterima ',
        message: `Ada worker yang mengirim bukti untuk tugas "${task.title}". Silakan review.`,
        type: 'submission_received',
        refId: submission.id,
      }
    })

    return NextResponse.json({ message: 'Bukti berhasil dikirim, menunggu review advertiser', submissionId: submission.id }, { status: 201 })
  } catch (error) {
    console.error('Submit task error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
