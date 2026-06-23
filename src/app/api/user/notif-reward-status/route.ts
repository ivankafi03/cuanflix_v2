import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ alreadyClaimed: false, rewardAmount: 200, rewardEnergy: 20 })
  }

  try {
    const [user, rewardAmountSetting, rewardEnergySetting] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { notifRewardClaimed: true }
      }),
      prisma.systemSetting.findUnique({ where: { key: 'NOTIF_REWARD_AMOUNT' } }),
      prisma.systemSetting.findUnique({ where: { key: 'NOTIF_REWARD_ENERGY' } }),
    ])

    return NextResponse.json({
      alreadyClaimed: user?.notifRewardClaimed ?? false,
      rewardAmount: rewardAmountSetting ? parseInt(rewardAmountSetting.value, 10) : 200,
      rewardEnergy: rewardEnergySetting ? parseInt(rewardEnergySetting.value, 10) : 20,
    })
  } catch {
    return NextResponse.json({ alreadyClaimed: false, rewardAmount: 200, rewardEnergy: 20 })
  }
}
