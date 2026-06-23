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
      where: { key: 'JOB_POSTING_FEE_AMOUNT' }
    })
    const feeAmount = feeSetting ? parseFloat(feeSetting.value) : 10000
    return NextResponse.json({ feeAmount })
  } catch (error) {
    console.error('Admin get scheduler-jobs fee config error:', error)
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
    const { feeAmount } = body

    const parsedFee = parseFloat(feeAmount)
    if (isNaN(parsedFee) || parsedFee < 0) {
      return NextResponse.json({ message: 'Nominal fee tidak valid' }, { status: 400 })
    }

    const updatedSetting = await prisma.systemSetting.upsert({
      where: { key: 'JOB_POSTING_FEE_AMOUNT' },
      update: { value: parsedFee.toString() },
      create: {
        key: 'JOB_POSTING_FEE_AMOUNT',
        value: parsedFee.toString(),
        label: 'Biaya Posting Loker ($)'
      }
    })

    return NextResponse.json({
      message: 'Biaya posting loker berhasil diperbarui',
      feeAmount: parseFloat(updatedSetting.value)
    })
  } catch (error) {
    console.error('Admin update scheduler-jobs fee config error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
