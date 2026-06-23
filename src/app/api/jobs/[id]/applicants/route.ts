import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// GET — Ambil semua pelamar untuk loker ini (hanya pembuat loker)
export async function GET(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  const { id: jobId } = await params

  const job = await prisma.jobListing.findUnique({ where: { id: jobId } })
  if (!job) return NextResponse.json({ message: "Lowongan tidak ditemukan" }, { status: 404 })
  if (job.creatorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ message: "Akses ditolak" }, { status: 403 })
  }

  const applications = await prisma.jobApplication.findMany({
    where: { jobId },
    orderBy: { appliedAt: "desc" },
    include: {
      applicant: { select: { name: true, email: true, avatar: true } }
    }
  })

  return NextResponse.json({ applications })
}

// PATCH — Update status lamaran (hanya pembuat loker)
export async function PATCH(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  const { id: jobId } = await params

  try {
    const { applicationId, status, adminNote } = await req.json()
    if (!applicationId || !status) return NextResponse.json({ message: "Data tidak lengkap" }, { status: 400 })

    const application = await prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: { job: true }
    })
    if (!application) return NextResponse.json({ message: "Lamaran tidak ditemukan" }, { status: 404 })
    if (application.job.creatorId !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 })
    }

    const updated = await prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status, adminNote: adminNote || null }
    })

    // Kirim notifikasi ke pelamar
    const statusLabel: Record<string, string> = {
      REVIEWED: "sedang ditinjau",
      ACCEPTED: "DITERIMA ✅",
      REJECTED: "tidak lolos seleksi"
    }
    if (statusLabel[status]) {
      await prisma.notification.create({
        data: {
          userId: application.applicantId,
          title: status === "ACCEPTED" ? "Selamat! Lamaran Diterima 🎉" : `Update Status Lamaran`,
          message: `Lamaran Anda untuk posisi "${application.job.title}" di ${application.job.company} ${statusLabel[status]}.${adminNote ? ` Catatan: ${adminNote}` : ""}`,
          type: "job_application_update",
          refId: application.jobId,
        }
      })
    }

    return NextResponse.json({ message: "Status lamaran berhasil diperbarui", application: updated })
  } catch (error) {
    console.error("Update application error:", error)
    return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 })
  }
}
