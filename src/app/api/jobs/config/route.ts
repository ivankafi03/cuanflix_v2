import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const feeSetting = await prisma.systemSetting.findUnique({
      where: { key: 'JOB_POSTING_FEE_AMOUNT' }
    })
    const feeAmount = feeSetting ? parseFloat(feeSetting.value) : 10000
    return NextResponse.json({ feeAmount })
  } catch (error) {
    console.error('Get job posting fee config error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
