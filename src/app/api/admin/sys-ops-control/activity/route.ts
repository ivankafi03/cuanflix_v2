import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const GAME_TYPES = ["tap", "catch", "runner", "match", "flappy", "snake", "space", "jump", "tower", "tictactoe", "memory", "breaker", "archer", "soccer", "bolts", "crash", "hit", "plinko", "poker"]

// Helper: hitung bot score dari array transaksi game 7 hari
function calcBotScore(transactions: { amount: number; createdAt: Date }[]) {
  if (transactions.length === 0) return { total: 0, factors: { burst: 0, consistency: 0, limitHit: 0, nightPlay: 0 } }

  // --- Faktor 1: Burst (max game dalam 1 jam) ---
  const byHour = new Map<string, number>()
  for (const tx of transactions) {
    const key = `${tx.createdAt.getFullYear()}-${tx.createdAt.getMonth()}-${tx.createdAt.getDate()}-${tx.createdAt.getHours()}`
    byHour.set(key, (byHour.get(key) || 0) + 1)
  }
  const maxInHour = Math.max(...Array.from(byHour.values()))
  // max normal ~3/jam (dengan cooldown sponsor 15 detik). Kalau > 5 sudah mencurigakan
  const burstScore = Math.min(30, Math.max(0, (maxInHour - 3) / 7 * 30))

  // --- Faktor 2: Konsistensi reward (std dev rendah = mencurigakan) ---
  const amounts = transactions.map(t => t.amount)
  const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length
  const variance = amounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / amounts.length
  const stdDev = Math.sqrt(variance)
  // Kalau stdDev < 5% dari mean = sangat konsisten = mencurigakan
  const consistencyRatio = mean > 0 ? stdDev / mean : 1
  const consistencyScore = Math.min(25, Math.max(0, (1 - Math.min(1, consistencyRatio / 0.3)) * 25))

  // --- Faktor 3: Hit daily limit (estimasi dari pola harian) ---
  const byDay = new Map<string, number>()
  for (const tx of transactions) {
    const key = `${tx.createdAt.getFullYear()}-${tx.createdAt.getMonth()}-${tx.createdAt.getDate()}`
    byDay.set(key, (byDay.get(key) || 0) + 1)
  }
  const days = Array.from(byDay.values())
  // Jika user main > 5 game per hari secara konsisten selama 7 hari = mencurigakan
  const heavyDays = days.filter(d => d >= 5).length
  const limitScore = Math.min(25, (heavyDays / 7) * 25)

  // --- Faktor 4: Bermain malam (01.00 – 05.00 WIB = UTC+7, jadi UTC 18:00–22:00) ---
  const nightTx = transactions.filter(tx => {
    const utcHour = tx.createdAt.getUTCHours()
    return utcHour >= 18 && utcHour <= 22 // 01.00–05.00 WIB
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

export async function GET() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    // Ambil semua user yang punya UserGameStatus
    const gameUsers = await prisma.userGameStatus.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true, isBanned: true }
        }
      },
      orderBy: { lastPlayAt: "desc" }
    })

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    // Batch ambil semua transaksi game 7 hari untuk semua user sekaligus
    const userIds = gameUsers.map(g => g.userId)
    const allTxs = await prisma.transaction.findMany({
      where: {
        userId: { in: userIds },
        refId: { in: GAME_TYPES },
        createdAt: { gte: sevenDaysAgo }
      },
      select: { userId: true, amount: true, createdAt: true },
      orderBy: { createdAt: "desc" }
    })

    // Group transaksi per userId
    const txByUser = new Map<string, { amount: number; createdAt: Date }[]>()
    for (const tx of allTxs) {
      const existing = txByUser.get(tx.userId) || []
      existing.push({ amount: Number(tx.amount), createdAt: tx.createdAt })
      txByUser.set(tx.userId, existing)
    }

    // Hitung bot score tiap user
    const result = gameUsers.map(gs => {
      const txs = txByUser.get(gs.userId) || []
      const { total, factors } = calcBotScore(txs)

      return {
        userId: gs.userId,
        name: gs.user.name,
        email: gs.user.email,
        avatar: gs.user.avatar,
        isBanned: gs.user.isBanned,
        energy: gs.energy,
        earnedToday: Number(gs.earnedToday),
        lastPlayAt: gs.lastPlayAt,
        totalGames7d: txs.length,
        earned7d: txs.reduce((a, t) => a + t.amount, 0),
        botScore: total,
        botFactors: factors,
      }
    })

    // Sort: bot score tertinggi dulu
    result.sort((a, b) => b.botScore - a.botScore)

    return NextResponse.json(result)
  } catch (err) {
    console.error("[sys-ops-control/activity]", err)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
