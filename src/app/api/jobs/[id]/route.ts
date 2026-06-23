import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  try {
    const { id } = await params
    const job = await prisma.jobListing.findUnique({
      where: { id },
      include: { creator: { select: { id: true, name: true, avatar: true } } }
    })

    if (!job) {
      return NextResponse.json({ message: 'Loker tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({
      ...job,
      salaryMin: job.salaryMin ? Number(job.salaryMin) : null,
      salaryMax: job.salaryMax ? Number(job.salaryMax) : null,
      feePaid: Number(job.feePaid)
    })
  } catch (error) {
    console.error('Get job listing error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
