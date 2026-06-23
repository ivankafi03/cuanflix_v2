import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const withdrawCount = await prisma.withdrawal.count({
      where: {
        userId: session.user.id,
        status: { not: "REJECTED" }
      }
    })
    const isFirstTime = withdrawCount === 0

    const configKeys = ["MIN_WITHDRAW_FIRST", "MIN_WITHDRAW_SUBSEQUENT"]
    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: configKeys } }
    })

    const config: Record<string, string> = {
      MIN_WITHDRAW_FIRST: "300",
      MIN_WITHDRAW_SUBSEQUENT: "50000"
    }

    settings.forEach(s => {
      config[s.key] = s.value
    })

    const minWithdraw = isFirstTime
      ? parseFloat(config.MIN_WITHDRAW_FIRST)
      : parseFloat(config.MIN_WITHDRAW_SUBSEQUENT)

    return NextResponse.json({
      minWithdraw,
      isFirstTime,
      minWithdrawFirst: parseFloat(config.MIN_WITHDRAW_FIRST),
      minWithdrawSubsequent: parseFloat(config.MIN_WITHDRAW_SUBSEQUENT)
    })
  } catch (error) {
    console.error('Failed to get withdraw config:', error)
    return NextResponse.json({
      minWithdraw: 50000,
      isFirstTime: false,
      minWithdrawFirst: 300,
      minWithdrawSubsequent: 50000
    })
  }
}
