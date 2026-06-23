import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const GAME_TYPES = ["tap", "catch", "runner", "match", "flappy", "snake", "space", "jump", "tower", "tictactoe", "memory", "breaker", "archer", "soccer", "bolts", "crash", "hit", "plinko", "poker"]
const GAME_LABELS: Record<string, string> = {
  tap: "Cuan Tap",
  catch: "Cuan Catch",
  runner: "Cuan Runner",
  match: "Cuan Match",
  flappy: "Flappy Cuan",
  snake: "Ular Cuan",
  space: "Cuan Space",
  jump: "Cuan Jump",
  tower: "Cuan Tower",
  tictactoe: "Tic-Tac-Cuan",
  memory: "Cuan Memory",
  breaker: "Cuan Breaker",
  archer: "Cuan Archer",
  soccer: "Cuan Bola",
  bolts: "Cuan Nuts & Bolts",
  crash: "Cuan Crash",
  hit: "Cuan Hit",
  plinko: "Cuan Plinko",
  poker: "Cuan Poker",
}

function calcBotScore(transactions: { amount: number; createdAt: Date }[]) {
  if (transactions.length === 0) return { total: 0, factors: { burst: 0, consistency: 0, limitHit: 0, nightPlay: 0 } }

  const byHour = new Map<string, number>()
  for (const tx of transactions) {
    const key = `${tx.createdAt.getFullYear()}-${tx.createdAt.getMonth()}-${tx.createdAt.getDate()}-${tx.createdAt.getHours()}`
    byHour.set(key, (byHour.get(key) || 0) + 1)
  }
  const maxInHour = Math.max(...Array.from(byHour.values()))
  const burstScore = Math.min(30, Math.max(0, (maxInHour - 3) / 7 * 30))

  const amounts = transactions.map(t => t.amount)
  const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length
  const variance = amounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / amounts.length
  const stdDev = Math.sqrt(variance)
  const consistencyRatio = mean > 0 ? stdDev / mean : 1
  const consistencyScore = Math.min(25, Math.max(0, (1 - Math.min(1, consistencyRatio / 0.3)) * 25))

  const byDay = new Map<string, number>()
  for (const tx of transactions) {
    const key = `${tx.createdAt.getFullYear()}-${tx.createdAt.getMonth()}-${tx.createdAt.getDate()}`
    byDay.set(key, (byDay.get(key) || 0) + 1)
  }
  const days = Array.from(byDay.values())
  const heavyDays = days.filter(d => d >= 5).length
  const limitScore = Math.min(25, (heavyDays / 7) * 25)

  const nightTx = transactions.filter(tx => {
    const utcHour = tx.createdAt.getUTCHours()
    return utcHour >= 18 && utcHour <= 22
  })
  const nightRatio = nightTx.length / transactions.length
  const nightScore = Math.min(20, nightRatio * 20)

  const total = Math.min(100, Math.round(burstScore + consistencyScore + limitScore + nightScore))
  return {
    total,
    factors: {
      burst: Math.round(burstScore),
      consistency: Math.round(consistencyScore),
      limitHit: Math.round(limitScore),
      nightPlay: Math.round(nightScore),
    }
  }
}

export async function GET(_req: Request, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  const { userId } = await params

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, avatar: true, isBanned: true, xp: true, createdAt: true }
    })
    if (!user) return NextResponse.json({ message: "User tidak ditemukan" }, { status: 404 })

    const gameStatus = await prisma.userGameStatus.findUnique({ where: { userId } })

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    // Ambil 50 transaksi game terakhir
    const recentTxs = await prisma.transaction.findMany({
      where: { userId, refId: { in: GAME_TYPES } },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, amount: true, refId: true, description: true, createdAt: true }
    })

    // Ambil semua transaksi 7 hari untuk bot score
    const sevenDayTxs = await prisma.transaction.findMany({
      where: { userId, refId: { in: GAME_TYPES }, createdAt: { gte: sevenDaysAgo } },
      select: { amount: true, createdAt: true, refId: true }
    })

    // Aktivitas per hari 7 hari terakhir
    const dailyActivity: { date: string; games: number; earned: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      const dayTxs = sevenDayTxs.filter(tx => {
        const txDate = tx.createdAt
        const s = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, "0")}-${String(txDate.getDate()).padStart(2, "0")}`
        return s === dayStr
      })
      dailyActivity.push({
        date: dayStr,
        games: dayTxs.length,
        earned: dayTxs.reduce((a, t) => a + Number(t.amount), 0)
      })
    }

    // Breakdown per tipe game
    const gameBreakdown: Record<string, { count: number; totalEarned: number; avgEarned: number }> = {}
    for (const gt of GAME_TYPES) {
      const txs = sevenDayTxs.filter(t => t.refId === gt)
      const totalEarned = txs.reduce((a, t) => a + Number(t.amount), 0)
      gameBreakdown[gt] = {
        count: txs.length,
        totalEarned,
        avgEarned: txs.length > 0 ? Math.round(totalEarned / txs.length) : 0
      }
    }

    const { total: botScore, factors: botFactors } = calcBotScore(
      sevenDayTxs.map(t => ({ amount: Number(t.amount), createdAt: t.createdAt }))
    )

    return NextResponse.json({
      user: { ...user, energy: gameStatus?.energy ?? 0, earnedToday: Number(gameStatus?.earnedToday ?? 0), lastPlayAt: gameStatus?.lastPlayAt },
      botScore,
      botFactors,
      dailyActivity,
      gameBreakdown,
      recentTxs: recentTxs.map(tx => ({
        ...tx,
        amount: Number(tx.amount),
        gameLabel: GAME_LABELS[tx.refId ?? ""] ?? tx.refId
      }))
    })
  } catch (err) {
    console.error("[sys-ops-control/activity/userId]", err)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
