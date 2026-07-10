import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Fetch signup bonus setting
    const bonusSetting = await prisma.systemSetting.findUnique({
      where: { key: "SIGNUP_BONUS_AMOUNT" }
    })
    const signupBonus = parseFloat(bonusSetting?.value ?? "300")

    // Find all users
    const users = await prisma.user.findMany({
      include: {
        transactions: {
          where: {
            description: 'Bonus Pendaftaran Akun Baru (Hadiah)'
          }
        }
      }
    })

    const updatedUsers: any[] = []

    for (const user of users) {
      // Skip if they already have the signup bonus transaction
      if (user.transactions.length > 0) {
        continue
      }

      // Skip admin account
      if (user.email === "ivankafipradana@gmail.com") {
        continue
      }

      // Update balance
      const newBalance = Number(user.balance) + signupBonus
      await prisma.user.update({
        where: { id: user.id },
        data: { balance: newBalance }
      })

      // Create transaction log
      await prisma.transaction.create({
        data: {
          userId: user.id,
          amount: signupBonus,
          balanceBefore: user.balance,
          balanceAfter: newBalance,
          type: 'ADMIN_ADJUSTMENT',
          description: 'Bonus Pendaftaran Akun Baru (Hadiah)',
        }
      })

      updatedUsers.push({
        id: user.id,
        name: user.name,
        email: user.email,
        oldBalance: Number(user.balance),
        newBalance
      })
    }

    return NextResponse.json({
      success: true,
      signupBonusAmount: signupBonus,
      updatedCount: updatedUsers.length,
      updatedUsers
    })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: "Server error", message: err.message }, { status: 500 })
  }
}
