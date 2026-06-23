import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || !session.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }
  const userId = session.user.id

  try {
    // Find active match where user is currently playing
    const activeMatch = await prisma.ularTanggaMatch.findFirst({
      where: {
        status: "PLAYING",
        OR: [
          { creatorId: userId },
          { joinerId: userId }
        ]
      },
      select: { id: true }
    })

    // Get all open waiting rooms
    const rooms = await prisma.ularTanggaMatch.findMany({
      where: {
        status: "WAITING"
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json({
      success: true,
      activeMatchId: activeMatch?.id || null,
      rooms
    })
  } catch (error: any) {
    console.error("Lobby retrieval error:", error)
    return NextResponse.json({ message: "Gagal mengambil data lobby" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || !session.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }
  const userId = session.user.id

  try {
    const { wagerAmount, isBot } = await req.json()
    const wager = isBot ? 0 : parseFloat(wagerAmount)

    if (isNaN(wager) || wager < 0) {
      return NextResponse.json({ message: "Nominal taruhan tidak valid" }, { status: 400 })
    }

    // Get user details to check balance
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { balance: true }
    })

    if (!user) {
      return NextResponse.json({ message: "Pengguna tidak ditemukan" }, { status: 404 })
    }

    if (Number(user.balance) < wager) {
      return NextResponse.json({ message: "Saldo tidak mencukupi untuk taruhan ini" }, { status: 400 })
    }

    let botUser: any = null
    if (isBot) {
      botUser = await prisma.user.findUnique({
        where: { email: "bot@cuanflix.com" }
      })

      if (!botUser) {
        const levelNewbie = await prisma.level.findFirst({ where: { name: "Pemula" } })
        const levelId = levelNewbie?.id || null

        botUser = await prisma.user.create({
          data: {
            name: "CuanBot",
            email: "bot@cuanflix.com",
            password: "bot-password-hash",
            referralCode: "CFBOT",
            role: "USER",
            isEmailVerified: true,
            levelId
          }
        })
      }
    }

    // Perform balance deduction and create match in a transaction
    const match = await prisma.$transaction(async (tx) => {
      // Deduct balance
      if (wager > 0) {
        await tx.user.update({
          where: { id: userId },
          data: { balance: { decrement: wager } }
        })

        // Log transaction
        await tx.transaction.create({
          data: {
            userId,
            type: "TASK_ESCROW",
            amount: wager,
            balanceBefore: Number(user.balance),
            balanceAfter: Number(user.balance) - wager,
            description: `Taruhan Ular Tangga PvP`
          }
        })
      }

      // Create match — randomly decide who goes first
      const starterId = isBot
        ? (Math.random() < 0.5 ? userId : botUser!.id)
        : userId

      return tx.ularTanggaMatch.create({
        data: {
          creatorId: userId,
          joinerId: isBot ? botUser!.id : null,
          wagerAmount: wager,
          status: isBot ? "PLAYING" : "WAITING",
          currentTurnId: starterId
        }
      })
    })

    return NextResponse.json({
      success: true,
      matchId: match.id
    })
  } catch (error: any) {
    console.error("Room creation error:", error)
    return NextResponse.json({ message: error.message || "Gagal membuat room game" }, { status: 500 })
  }
}
