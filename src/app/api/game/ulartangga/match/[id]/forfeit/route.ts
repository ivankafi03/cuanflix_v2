import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UlarTanggaStatus } from "@prisma/client"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (!session || !session.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }
  const userId = session.user.id
  
  const { id } = await params

  try {
    const match = await prisma.ularTanggaMatch.findUnique({
      where: { id }
    })

    if (!match) {
      return NextResponse.json({ message: "Match tidak ditemukan" }, { status: 404 })
    }

    if (match.status !== "PLAYING") {
      return NextResponse.json({ message: "Permainan tidak sedang berlangsung" }, { status: 400 })
    }

    // Verify user is in this match
    if (match.creatorId !== userId && match.joinerId !== userId) {
      return NextResponse.json({ message: "Anda bukan bagian dari permainan ini" }, { status: 403 })
    }

    const winnerId = match.creatorId === userId ? match.joinerId : match.creatorId
    if (!winnerId) {
      return NextResponse.json({ message: "Lawan tidak ditemukan" }, { status: 400 })
    }

    const botUser = await prisma.user.findUnique({ where: { email: "bot@cuanflix.com" } })
    const botId = botUser?.id ?? null

    const isWinnerBot = winnerId === botId

    const wager = Number(match.wagerAmount)

    // Build history entry for surrender
    const history = JSON.parse(match.diceHistory || "[]")
    const surrendererName = match.creatorId === userId ? "P1" : "P2"
    history.push({
      userId,
      roll: 0,
      from: match.creatorId === userId ? match.creatorPos : match.joinerPos,
      to: match.creatorId === userId ? match.creatorPos : match.joinerPos,
      effect: "none",
      deported: false,
      message: `${surrendererName} menyerah dari pertandingan.`,
      timestamp: new Date().toISOString()
    })

    // Process winnings and finish match inside transaction
    await prisma.$transaction(async (tx) => {
      // If PvP (not bot) and wager is active, pay out the winner
      if (!isWinnerBot && wager > 0) {
        const totalPool = wager * 2
        const winnings  = totalPool * 0.9
        const commission = totalPool - winnings

        const winnerUser = await tx.user.findUnique({
          where: { id: winnerId },
          select: { balance: true }
        })

        if (winnerUser) {
          await tx.user.update({
            where: { id: winnerId },
            data: { balance: { increment: winnings } }
          })

          await tx.transaction.create({
            data: {
              userId: winnerId,
              type: "TASK_EARNING",
              amount: winnings,
              balanceBefore: Number(winnerUser.balance),
              balanceAfter: Number(winnerUser.balance) + winnings,
              description: `Kemenangan Ular Tangga PvP (Lawan Menyerah)`
            }
          })
        }

        // Credit Admin platform fee commission
        const adminUser = await tx.user.findFirst({
          where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
        })
        if (adminUser) {
          const adminBefore = Number(adminUser.balance)
          const adminAfter = adminBefore + commission
          await tx.user.update({
            where: { id: adminUser.id },
            data: { balance: adminAfter }
          })
          await tx.transaction.create({
            data: {
              userId: adminUser.id,
              type: "ADMIN_ADJUSTMENT",
              amount: commission,
              balanceBefore: adminBefore,
              balanceAfter: adminAfter,
              description: `Pendapatan Platform: Komisi Kemenangan Ular Tangga Match ${id} (Lawan Menyerah) 🎲`,
              refId: id
            }
          })
        }
      }

      // Update match status to FINISHED
      await tx.ularTanggaMatch.update({
        where: { id },
        data: {
          status: UlarTanggaStatus.FINISHED,
          winnerId,
          diceHistory: JSON.stringify(history),
          lastMoveAt: new Date()
        }
      })
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Match forfeit error:", error)
    return NextResponse.json({ message: "Gagal memproses menyerah" }, { status: 500 })
  }
}
