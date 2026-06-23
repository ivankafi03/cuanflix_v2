import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const ALL_CARD_IDS = [
  'card_bronze_core', 'card_silver_core', 'card_gold_core', 'card_titanium_core',
  'card_carbon_core', 'card_platinum_core', 'card_sapphire_matrix', 'card_ruby_matrix',
  'card_topaz_matrix', 'card_amethyst_matrix', 'card_emerald_nexus', 'card_diamond_nexus',
  'card_obsidian_nexus', 'card_crown_protocol', 'card_quantum_singularity'
]

let cachedTopUsers: any = null
let cachedTopQuantum: any = null
let lastLeaderboardFetch = 0
const LEADERBOARD_CACHE_TTL = 30 * 1000 // 30 seconds

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    let topUsers: any[]
    let topQuantum: any[]
    const nowMs = Date.now()

    if (cachedTopUsers && cachedTopQuantum && (nowMs - lastLeaderboardFetch < LEADERBOARD_CACHE_TTL)) {
      topUsers = cachedTopUsers
      topQuantum = cachedTopQuantum
    } else {
      // 1. Fetch XP Leaderboard
      topUsers = await prisma.user.findMany({
        where: {
          role: {
            not: "ADMIN",
          },
        },
        orderBy: {
          xp: "desc",
        },
        take: 20,
        select: {
          id: true,
          name: true,
          avatar: true,
          xp: true,
          level: {
            select: {
              name: true,
            },
          },
        },
      })

      // 2. Fetch Quantum Leaderboard
      topQuantum = await prisma.userGameStatus.findMany({
        orderBy: {
          quantumScore: "desc",
        },
        take: 20,
        include: {
          user: {
            select: {
              name: true,
              avatar: true,
            },
          },
        },
      })

      cachedTopUsers = topUsers
      cachedTopQuantum = topQuantum
      lastLeaderboardFetch = nowMs
    }

    const rankedUsers = topUsers.map((u, index) => ({
      rank: index + 1,
      id: u.id,
      name: u.name,
      avatar: u.avatar,
      xp: u.xp,
      levelName: u.level?.name || "Newbie",
      isCurrentUser: u.id === session.user.id,
    }))

    const rankedQuantumUsers = topQuantum.map((status, index) => {
      let collection: Record<string, number> = {}
      try {
        collection = JSON.parse(status.cardsJson || "{}")
      } catch (e) {
        collection = {}
      }

      // Count total unique cards owned
      let uniqueOwned = 0
      ALL_CARD_IDS.forEach(id => {
        if ((collection[id] || 0) >= 1) {
          uniqueOwned++
        }
      })

      const legendaryCount = collection['card_crown_protocol'] || 0
      const mythicCount = collection['card_quantum_singularity'] || 0

      return {
        rank: index + 1,
        id: status.userId,
        name: status.user.name,
        avatar: status.user.avatar,
        quantumScore: status.quantumScore,
        uniqueOwned,
        legendaryCount,
        mythicCount,
        isCurrentUser: status.userId === session.user.id,
      }
    })

    return NextResponse.json({
      leaderboard: rankedUsers,
      quantumLeaderboard: rankedQuantumUsers,
    })
  } catch (error) {
    console.error("Leaderboard API error:", error)
    return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 })
  }
}
