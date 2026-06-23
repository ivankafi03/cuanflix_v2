import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'ADMIN_DANA_NUMBER' }
    })
    const adminDanaNumber = setting ? setting.value : '0812-3456-7890'
    return NextResponse.json({ adminDanaNumber })
  } catch (error) {
    console.error('Failed to get topup config:', error)
    return NextResponse.json({ adminDanaNumber: '0812-3456-7890' })
  }
}
