import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (!session || !session.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }
  
  const { id } = await params

  try {
    const match = await prisma.ularTanggaMatch.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true, avatar: true } },
        joiner:  { select: { id: true, name: true, avatar: true, email: true } },
        winner:  { select: { id: true, name: true } }
      }
    })

    if (!match) {
      return NextResponse.json({ message: "Match tidak ditemukan" }, { status: 404 })
    }

    return NextResponse.json({ success: true, match })
  } catch (error: any) {
    console.error("Match detail retrieval error:", error)
    return NextResponse.json({ message: "Gagal mengambil data permainan" }, { status: 500 })
  }
}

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
      where: { id },
      include: { creator: true }
    })

    if (!match) {
      return NextResponse.json({ message: "Match tidak ditemukan" }, { status: 404 })
    }

    if (match.status !== "WAITING") {
      return NextResponse.json({ message: "Match ini sudah dimulai atau dibatalkan" }, { status: 400 })
    }

    if (match.creatorId === userId) {
      return NextResponse.json({ message: "Anda tidak bisa bergabung ke room buatan sendiri" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { balance: true }
    })

    if (!user) {
      return NextResponse.json({ message: "Pengguna tidak ditemukan" }, { status: 404 })
    }

    const wager = Number(match.wagerAmount)
    if (Number(user.balance) < wager) {
      return NextResponse.json({ message: "Saldo tidak mencukupi untuk taruhan ini" }, { status: 400 })
    }

    // Join match and deduct balance inside transaction
    await prisma.$transaction(async (tx) => {
      // Deduct balance from joiner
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

      // Select starting player randomly
      const starterId = Math.random() < 0.5 ? match.creatorId : userId

      // Update match status to playing
      await tx.ularTanggaMatch.update({
        where: { id },
        data: {
          joinerId: userId,
          status: "PLAYING",
          currentTurnId: starterId,
          lastMoveAt: new Date()
        }
      })
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Match join error:", error)
    return NextResponse.json({ message: error.message || "Gagal bergabung ke permainan" }, { status: 500 })
  }
}

export async function DELETE(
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

    if (match.creatorId !== userId) {
      return NextResponse.json({ message: "Hanya pembuat room yang dapat membatalkan" }, { status: 403 })
    }

    if (match.status !== "WAITING") {
      return NextResponse.json({ message: "Room tidak dapat dibatalkan karena sudah aktif" }, { status: 400 })
    }

    const wager = Number(match.wagerAmount)

    // Refund wager amount if positive
    await prisma.$transaction(async (tx) => {
      if (wager > 0) {
        const creator = await tx.user.findUnique({
          where: { id: userId },
          select: { balance: true }
        })

        if (creator) {
          await tx.user.update({
            where: { id: userId },
            data: { balance: { increment: wager } }
          })

          await tx.transaction.create({
            data: {
              userId,
              type: "TASK_REFUND",
              amount: wager,
              balanceBefore: Number(creator.balance),
              balanceAfter: Number(creator.balance) + wager,
              description: `Pengembalian Taruhan Ular Tangga PvP`
            }
          })
        }
      }

      // Mark room as cancelled
      await tx.ularTanggaMatch.update({
        where: { id },
        data: { status: "CANCELLED" }
      })
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Match cancellation error:", error)
    return NextResponse.json({ message: "Gagal membatalkan permainan" }, { status: 500 })
  }
}
