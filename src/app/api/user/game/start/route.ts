import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

const DEFAULT_SETTINGS = {
  GAME_ENABLED: "true",
  GAME_CATCH_ENERGY_COST: "15",
  GAME_RUNNER_ENERGY_COST: "10",
  GAME_MATCH_ENERGY_COST: "15",
  GAME_FLAPPY_ENERGY_COST: "10",
  GAME_SNAKE_ENERGY_COST: "10",
  GAME_SPACE_ENERGY_COST: "10",
  GAME_JUMP_ENERGY_COST: "10",
  GAME_TOWER_ENERGY_COST: "10",
  GAME_TICTACTOE_ENERGY_COST: "10",
  GAME_MEMORY_ENERGY_COST: "10",
  GAME_BREAKER_ENERGY_COST: "10",
  GAME_ARCHER_ENERGY_COST: "10",
  GAME_POKER_ENERGY_COST: "20",
  GAME_SOCCER_ENERGY_COST: "10",
  GAME_BOLTS_ENERGY_COST: "10",
  GAME_CRASH_ENERGY_COST: "10",
  GAME_HIT_ENERGY_COST: "10",
  GAME_PLINKO_ENERGY_COST: "10"
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id

  if (!userId) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { gameType } = body

    const validGames = [
      "tap", "catch", "runner", "match", "flappy", "snake",
      "space", "jump", "tower", "tictactoe", "memory", "breaker",
      "archer", "soccer", "bolts", "crash", "hit", "plinko", "poker"
    ]

    if (!validGames.includes(gameType)) {
      return NextResponse.json({ message: "Game tidak dikenal" }, { status: 400 })
    }

    // Get Game Config
    const dbSettings = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: Object.keys(DEFAULT_SETTINGS)
        }
      }
    })

    const config: Record<string, string> = { ...DEFAULT_SETTINGS }
    dbSettings.forEach(setting => {
      config[setting.key] = setting.value
    })

    if (config.GAME_ENABLED !== "true") {
      return NextResponse.json({ message: "Game Zone sedang dinonaktifkan oleh admin" }, { status: 403 })
    }

    // Fetch user game status
    const gameStatus = await prisma.userGameStatus.findUnique({
      where: { userId }
    })

    if (!gameStatus) {
      return NextResponse.json({ message: "Data game user tidak ditemukan" }, { status: 404 })
    }

    // Cek status banned
    const userRecord = await prisma.user.findUnique({ where: { id: userId }, select: { isBanned: true } })
    if (userRecord?.isBanned) {
      return NextResponse.json({ message: 'Akun Anda telah dinonaktifkan.' }, { status: 403 })
    }

    // Determine energy cost
    let energyCost = 0
    if (gameType === "tap") {
      energyCost = 1 // Need at least 1 energy to start tapping
    } else if (gameType === "catch") {
      energyCost = parseInt(config.GAME_CATCH_ENERGY_COST, 10)
    } else if (gameType === "runner") {
      energyCost = parseInt(config.GAME_RUNNER_ENERGY_COST, 10)
    } else if (gameType === "match") {
      energyCost = parseInt(config.GAME_MATCH_ENERGY_COST, 10)
    } else if (gameType === "flappy") {
      energyCost = parseInt(config.GAME_FLAPPY_ENERGY_COST, 10)
    } else if (gameType === "snake") {
      energyCost = parseInt(config.GAME_SNAKE_ENERGY_COST, 10)
    } else if (gameType === "space") {
      energyCost = parseInt(config.GAME_SPACE_ENERGY_COST, 10)
    } else if (gameType === "jump") {
      energyCost = parseInt(config.GAME_JUMP_ENERGY_COST, 10)
    } else if (gameType === "tower") {
      energyCost = parseInt(config.GAME_TOWER_ENERGY_COST, 10)
    } else if (gameType === "tictactoe") {
      energyCost = parseInt(config.GAME_TICTACTOE_ENERGY_COST, 10)
    } else if (gameType === "memory") {
      energyCost = parseInt(config.GAME_MEMORY_ENERGY_COST, 10)
    } else if (gameType === "breaker") {
      energyCost = parseInt(config.GAME_BREAKER_ENERGY_COST, 10)
    } else if (gameType === "archer") {
      energyCost = parseInt(config.GAME_ARCHER_ENERGY_COST, 10)
    } else if (gameType === "soccer") {
      energyCost = parseInt(config.GAME_SOCCER_ENERGY_COST, 10)
    } else if (gameType === "bolts") {
      energyCost = parseInt(config.GAME_BOLTS_ENERGY_COST, 10)
    } else if (gameType === "crash") {
      energyCost = parseInt(config.GAME_CRASH_ENERGY_COST, 10)
    } else if (gameType === "hit") {
      energyCost = parseInt(config.GAME_HIT_ENERGY_COST, 10)
    } else if (gameType === "plinko") {
      energyCost = parseInt(config.GAME_PLINKO_ENERGY_COST, 10)
    } else if (gameType === "poker") {
      energyCost = parseInt(config.GAME_POKER_ENERGY_COST, 10)
    }

    if (gameStatus.energy < energyCost) {
      return NextResponse.json({ 
        message: "Energi Anda tidak cukup, silakan isi ulang lewat sponsor!" 
      }, { status: 400 })
    }

    // Generate token
    const token = crypto.randomUUID()

    // Store in DB
    await prisma.userGameStatus.update({
      where: { userId },
      data: {
        activeGameToken: token,
        activeGameStart: new Date()
      }
    })

    return NextResponse.json({
      message: "Game session started",
      token
    })

  } catch (error) {
    console.error('Start game session error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
