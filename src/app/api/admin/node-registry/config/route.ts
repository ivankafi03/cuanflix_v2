import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const feeSetting = await prisma.systemSetting.findUnique({
      where: { key: 'MARKETPLACE_FEE_PERCENT' }
    })
    const feePercent = feeSetting ? parseFloat(feeSetting.value) : 5
    return NextResponse.json({ feePercent })
  } catch (error) {
    console.error('Admin get node-registry fee config error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { feePercent } = body

    const parsedFee = parseFloat(feePercent)
    if (isNaN(parsedFee) || parsedFee < 0 || parsedFee > 100) {
      return NextResponse.json({ message: 'Persentase fee tidak valid (harus antara 0 - 100)' }, { status: 400 })
    }

    const updatedSetting = await prisma.systemSetting.upsert({
      where: { key: 'MARKETPLACE_FEE_PERCENT' },
      update: { value: parsedFee.toString() },
      create: {
        key: 'MARKETPLACE_FEE_PERCENT',
        value: parsedFee.toString(),
        label: 'Fee Marketplace (%)'
      }
    })

    return NextResponse.json({
      message: 'Persentase fee marketplace berhasil diperbarui',
      feePercent: parseFloat(updatedSetting.value)
    })
  } catch (error) {
    console.error('Admin update node-registry fee config error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
