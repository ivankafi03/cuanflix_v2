import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const bonusSetting = await prisma.systemSetting.findUnique({
      where: { key: "SIGNUP_BONUS_AMOUNT" }
    })
    const signupBonus = parseFloat(bonusSetting?.value ?? "300")
    return NextResponse.json({ signupBonusAmount: signupBonus })
  } catch (error) {
    console.error("Fetch register promo error:", error)
    return NextResponse.json({ signupBonusAmount: 300 })
  }
}
