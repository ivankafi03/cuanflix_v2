import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const feeSetting = await prisma.systemSetting.findUnique({
      where: { key: 'MARKETPLACE_FEE_PERCENT' }
    })
    const feePercent = feeSetting ? parseFloat(feeSetting.value) : 5
    return NextResponse.json({ feePercent })
  } catch (error) {
    console.error('Get marketplace fee config error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
