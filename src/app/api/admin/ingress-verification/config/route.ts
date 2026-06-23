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
      where: { key: 'ADMIN_DANA_NUMBER' }
    })
    const adminDanaNumber = setting ? setting.value : '0812-3456-7890'
    return NextResponse.json({ adminDanaNumber })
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
    const { adminDanaNumber } = body

    if (!adminDanaNumber || typeof adminDanaNumber !== 'string') {
      return NextResponse.json({ message: 'Nomor DANA tidak valid' }, { status: 400 })
    }

    const updatedSetting = await prisma.systemSetting.upsert({
      where: { key: 'ADMIN_DANA_NUMBER' },
      update: { value: adminDanaNumber },
      create: {
        key: 'ADMIN_DANA_NUMBER',
        value: adminDanaNumber,
        label: 'Nomor DANA Admin'
      }
    })

    return NextResponse.json({ 
      message: 'Nomor DANA Admin berhasil diperbarui', 
      adminDanaNumber: updatedSetting.value
    })
  } catch (error) {
    console.error('Failed to save ingress-verification config:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
