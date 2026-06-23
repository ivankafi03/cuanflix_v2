import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const applySchema = z.object({
  fullName: z.string().min(3, "Nama minimal 3 karakter"),
  email: z.string().email("Email tidak valid"),
  phone: z.string().min(8, "Nomor telepon tidak valid"),
  coverLetter: z.string().min(30, "Surat lamaran minimal 30 karakter"),
  cvUrl: z.string().optional(),
  portfolioUrl: z.string().optional(),
})

// POST — Submit lamaran
export async function POST(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  const { id: jobId } = await params

  try {
    const body = await req.json()
    const parsed = applySchema.safeParse(body)
    if (!parsed.success) {
      const firstError = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0] || "Data tidak valid"
      return NextResponse.json({ message: firstError }, { status: 400 })
    }

    const job = await prisma.jobListing.findUnique({ where: { id: jobId } })
    if (!job || !job.isActive) return NextResponse.json({ message: "Lowongan tidak ditemukan atau sudah ditutup" }, { status: 404 })

    // Cek apakah sudah pernah melamar
    const existing = await prisma.jobApplication.findUnique({
      where: { jobId_applicantId: { jobId, applicantId: session.user.id } }
    })
    if (existing) return NextResponse.json({ message: "Anda sudah pernah melamar pekerjaan ini" }, { status: 409 })

    const application = await prisma.jobApplication.create({
      data: {
        jobId,
        applicantId: session.user.id,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        coverLetter: parsed.data.coverLetter,
        cvUrl: parsed.data.cvUrl || null,
        portfolioUrl: parsed.data.portfolioUrl || null,
      }
    })

    // Notif ke pembuat loker
    await prisma.notification.create({
      data: {
        userId: job.creatorId,
        title: "Lamaran Kerja Baru! 📨",
        message: `${parsed.data.fullName} baru saja melamar untuk posisi "${job.title}" di ${job.company}.`,
        type: "job_application",
        refId: job.id,
      }
    })

    return NextResponse.json({ message: "Lamaran berhasil dikirim!", applicationId: application.id }, { status: 201 })
  } catch (error) {
    console.error("Apply job error:", error)
    return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 })
  }
}

// GET — Cek status lamaran user saat ini
export async function GET(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  const { id: jobId } = await params

  const application = await prisma.jobApplication.findUnique({
    where: { jobId_applicantId: { jobId, applicantId: session.user.id } }
  })

  return NextResponse.json({ application })
}
