import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'MIN_WITHDRAW' }
    })
    const minWithdraw = setting ? parseInt(setting.value) : 50000
    return NextResponse.json({ minWithdraw })
  } catch (error) {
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
    const { minWithdraw } = body

    if (minWithdraw === undefined || isNaN(minWithdraw) || minWithdraw < 0) {
      return NextResponse.json({ message: 'Batas minimal withdraw tidak valid' }, { status: 400 })
    }

    const updatedSetting = await prisma.systemSetting.upsert({
      where: { key: 'MIN_WITHDRAW' },
      update: { value: minWithdraw.toString() },
      create: {
        key: 'MIN_WITHDRAW',
        value: minWithdraw.toString(),
        label: 'Minimal Withdraw Limit'
      }
    })

    return NextResponse.json({ 
      message: 'Konfigurasi minimal withdraw berhasil diperbarui', 
      minWithdraw: parseInt(updatedSetting.value) 
    })
  } catch (error) {
    console.error('Failed to save admin config:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
