import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await req.json()
    const { isActive } = body

    const job = await prisma.jobListing.findUnique({
      where: { id }
    })

    if (!job) {
      return NextResponse.json({ message: 'Loker tidak ditemukan' }, { status: 404 })
    }

    const data: any = {}
    if (typeof isActive === 'boolean') {
      data.isActive = isActive
    }

    const updatedJob = await prisma.jobListing.update({
      where: { id },
      data
    })

    return NextResponse.json({
      message: 'Status loker berhasil diperbarui oleh admin',
      job: {
        ...updatedJob,
        salaryMin: updatedJob.salaryMin ? Number(updatedJob.salaryMin) : null,
        salaryMax: updatedJob.salaryMax ? Number(updatedJob.salaryMax) : null,
        feePaid: Number(updatedJob.feePaid)
      }
    })
  } catch (error) {
    console.error('Admin update job listing error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
