import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"

const DEFAULT_SETTINGS = {
  GAME_ENABLED: "true",
  GAME_DAILY_MAX_EARNING: "1500",
  GAME_ENERGY_MAX: "100",
  GAME_TAP_RATIO: "10",
  GAME_TAP_MAX_SCORE: "100",
  GAME_CATCH_RATIO: "15",
  GAME_CATCH_ENERGY_COST: "15",
  GAME_CATCH_MAX_SCORE: "1500",
  GAME_RUNNER_RATIO: "10",
  GAME_RUNNER_ENERGY_COST: "10",
  GAME_RUNNER_MAX_SCORE: "1000",
  GAME_MATCH_RATIO: "10",
  GAME_MATCH_ENERGY_COST: "15",
  GAME_MATCH_MAX_SCORE: "1000",
  GAME_FLAPPY_RATIO: "1",
  GAME_FLAPPY_ENERGY_COST: "10",
  GAME_FLAPPY_MAX_SCORE: "100",
  GAME_SNAKE_RATIO: "10",
  GAME_SNAKE_ENERGY_COST: "10",
  GAME_SNAKE_MAX_SCORE: "200",
  GAME_SPACE_RATIO: "15",
  GAME_SPACE_ENERGY_COST: "10",
  GAME_SPACE_MAX_SCORE: "1500",
  GAME_JUMP_RATIO: "30",
  GAME_JUMP_ENERGY_COST: "10",
  GAME_JUMP_MAX_SCORE: "3000",
  GAME_TOWER_RATIO: "1",
  GAME_TOWER_ENERGY_COST: "10",
  GAME_TOWER_MAX_SCORE: "100",
  GAME_TICTACTOE_RATIO: "10",
  GAME_TICTACTOE_ENERGY_COST: "10",
  GAME_TICTACTOE_MAX_SCORE: "50",
  GAME_MEMORY_RATIO: "10",
  GAME_MEMORY_ENERGY_COST: "10",
  GAME_MEMORY_MAX_SCORE: "1000",
  GAME_BREAKER_RATIO: "500",
  GAME_BREAKER_ENERGY_COST: "25",
  GAME_BREAKER_MAX_SCORE: "50000",
  GAME_ARCHER_RATIO: "10",
  GAME_ARCHER_ENERGY_COST: "10",
  GAME_ARCHER_MAX_SCORE: "1000",
  GAME_POKER_ENERGY_COST: "20",
  GAME_POKER_RAKE_PERCENT: "5",
  GAME_POKER_CHIPS_PER_ENERGY: "50",
  GAME_POKER_CHIP_TO_RP: "100",
  GAME_POKER_MAX_SCORE: "10000",
  GAME_SOCCER_RATIO: "0.2",
  GAME_SOCCER_ENERGY_COST: "10",
  GAME_SOCCER_MAX_SCORE: "20",
  GAME_BOLTS_RATIO: "30",
  GAME_BOLTS_ENERGY_COST: "10",
  GAME_BOLTS_MAX_SCORE: "3000",
  GAME_CRASH_RATIO: "10",
  GAME_CRASH_ENERGY_COST: "10",
  GAME_CRASH_MAX_SCORE: "1000",
  GAME_HIT_RATIO: "10",
  GAME_HIT_ENERGY_COST: "10",
  GAME_HIT_MAX_SCORE: "1000",
  GAME_PLINKO_RATIO: "20",
  GAME_PLINKO_ENERGY_COST: "10",
  GAME_PLINKO_MAX_SCORE: "2000"
}

const GAME_LIMITS: Record<string, { maxScore: number; getMinDurationMs: (score: number) => number }> = {
  tap: {
    maxScore: 100,
    getMinDurationMs: (score) => score * 60
  },
  catch: {
    maxScore: 1500,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      if (score > 1000) return 25000
      if (score > 500) return 15000
      return 5000
    }
  },
  runner: {
    maxScore: 1000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return Math.min(25000, score * 10)
    }
  },
  match: {
    maxScore: 1000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  flappy: {
    maxScore: 100,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return score * 1000
    }
  },
  snake: {
    maxScore: 200,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return score * 400
    }
  },
  space: {
    maxScore: 1500,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  jump: {
    maxScore: 3000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  tower: {
    maxScore: 100,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return score * 800
    }
  },
  tictactoe: {
    maxScore: 50,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 2000
    }
  },
  memory: {
    maxScore: 1000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  breaker: {
    maxScore: 50000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  archer: {
    maxScore: 1000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  soccer: {
    maxScore: 20,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  bolts: {
    maxScore: 3000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 5000
    }
  },
  crash: {
    maxScore: 1000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 2000
    }
  },
  hit: {
    maxScore: 1000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 3000
    }
  },
  plinko: {
    maxScore: 2000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 3000
    }
  },
  poker: {
    maxScore: 10000,
    getMinDurationMs: (score) => {
      if (score === 0) return 1000
      return 4000
    }
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id

  if (!userId) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { gameType, score, token, trustedInputCount } = body

    if (
      gameType !== "tap" &&
      gameType !== "catch" &&
      gameType !== "runner" &&
      gameType !== "match" &&
      gameType !== "flappy" &&
      gameType !== "snake" &&
      gameType !== "space" &&
      gameType !== "jump" &&
      gameType !== "tower" &&
      gameType !== "tictactoe" &&
      gameType !== "memory" &&
      gameType !== "breaker" &&
      gameType !== "archer" &&
      gameType !== "soccer" &&
      gameType !== "bolts" &&
      gameType !== "crash" &&
      gameType !== "hit" &&
      gameType !== "plinko" &&
      gameType !== "poker"
    ) {
      return NextResponse.json({ message: "Game tidak dikenal" }, { status: 400 })
    }

    const parsedScore = parseInt(score, 10)
    if (isNaN(parsedScore) || parsedScore < 0) {
      return NextResponse.json({ message: "Skor tidak valid" }, { status: 400 })
    }

    if (!token) {
      return NextResponse.json({ message: "Sesi permainan tidak valid (token dibutuhkan)" }, { status: 400 })
    }

    // 1. Get Game Config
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

    const dailyMaxEarning = parseFloat(config.GAME_DAILY_MAX_EARNING)
    const tapRatio = parseFloat(config.GAME_TAP_RATIO)
    const catchRatio = parseFloat(config.GAME_CATCH_RATIO)
    const catchEnergyCost = parseInt(config.GAME_CATCH_ENERGY_COST, 10)
    const runnerRatio = parseFloat(config.GAME_RUNNER_RATIO)
    const runnerEnergyCost = parseInt(config.GAME_RUNNER_ENERGY_COST, 10)
    const matchRatio = parseFloat(config.GAME_MATCH_RATIO)
    const matchEnergyCost = parseInt(config.GAME_MATCH_ENERGY_COST, 10)
    const flappyRatio = parseFloat(config.GAME_FLAPPY_RATIO)
    const flappyEnergyCost = parseInt(config.GAME_FLAPPY_ENERGY_COST, 10)
    const snakeRatio = parseFloat(config.GAME_SNAKE_RATIO)
    const snakeEnergyCost = parseInt(config.GAME_SNAKE_ENERGY_COST, 10)
    const spaceRatio = parseFloat(config.GAME_SPACE_RATIO || "10")
    const spaceEnergyCost = parseInt(config.GAME_SPACE_ENERGY_COST || "10", 10)
    const jumpRatio = parseFloat(config.GAME_JUMP_RATIO || "1")
    const jumpEnergyCost = parseInt(config.GAME_JUMP_ENERGY_COST || "10", 10)
    const towerRatio = parseFloat(config.GAME_TOWER_RATIO || "1")
    const towerEnergyCost = parseInt(config.GAME_TOWER_ENERGY_COST || "10", 10)
    const tictactoeRatio = parseFloat(config.GAME_TICTACTOE_RATIO || "10")
    const tictactoeEnergyCost = parseInt(config.GAME_TICTACTOE_ENERGY_COST || "10", 10)
    const memoryRatio = parseFloat(config.GAME_MEMORY_RATIO || "10")
    const memoryEnergyCost = parseInt(config.GAME_MEMORY_ENERGY_COST || "10", 10)
    const breakerRatio = parseFloat(config.GAME_BREAKER_RATIO || "1")
    const breakerEnergyCost = parseInt(config.GAME_BREAKER_ENERGY_COST || "10", 10)
    const archerRatio = parseFloat(config.GAME_ARCHER_RATIO || "1")
    const archerEnergyCost = parseInt(config.GAME_ARCHER_ENERGY_COST || "10", 10)
    const pokerEnergyCost = parseInt(config.GAME_POKER_ENERGY_COST || "20", 10)
    const pokerChipToRp = parseFloat(config.GAME_POKER_CHIP_TO_RP || "100")
    const soccerRatio = parseFloat(config.GAME_SOCCER_RATIO || "1")
    const soccerEnergyCost = parseInt(config.GAME_SOCCER_ENERGY_COST || "10", 10)
    const boltsRatio = parseFloat(config.GAME_BOLTS_RATIO || "1")
    const boltsEnergyCost = parseInt(config.GAME_BOLTS_ENERGY_COST || "10", 10)
    const crashRatio = parseFloat(config.GAME_CRASH_RATIO || "1")
    const crashEnergyCost = parseInt(config.GAME_CRASH_ENERGY_COST || "10", 10)
    const hitRatio = parseFloat(config.GAME_HIT_RATIO || "1")
    const hitEnergyCost = parseInt(config.GAME_HIT_ENERGY_COST || "10", 10)
    const plinkoRatio = parseFloat(config.GAME_PLINKO_RATIO || "1")
    const plinkoEnergyCost = parseInt(config.GAME_PLINKO_ENERGY_COST || "10", 10)

    // 2. Fetch User & Game Status
    const [user, gameStatus] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.userGameStatus.findUnique({ where: { userId } })
    ])

    if (!user || !gameStatus) {
      return NextResponse.json({ message: "Data user tidak ditemukan" }, { status: 404 })
    }

    // Cek status banned
    if (user.isBanned) {
      return NextResponse.json({ message: 'Akun Anda telah dinonaktifkan.' }, { status: 403 })
    }

    // Token verification
    if (gameStatus.activeGameToken !== token) {
      return NextResponse.json({ message: "Sesi permainan tidak valid atau sudah kedaluwarsa. Silakan mulai ulang game." }, { status: 400 })
    }

    const startTime = gameStatus.activeGameStart ? new Date(gameStatus.activeGameStart).getTime() : 0
    const durationMs = Date.now() - startTime

    // Consume token atomically
    const tokenConsumption = await prisma.userGameStatus.updateMany({
      where: {
        userId,
        activeGameToken: token
      },
      data: {
        activeGameToken: null,
        activeGameStart: null
      }
    })

    if (tokenConsumption.count === 0) {
      return NextResponse.json({ message: "Sesi permainan sudah digunakan atau kedaluwarsa" }, { status: 400 })
    }

    // Game duration & score caps verification
    const limit = GAME_LIMITS[gameType]
    if (limit) {
      const configKey = `GAME_${gameType.toUpperCase()}_MAX_SCORE`
      const maxScore = config[configKey] ? parseInt(config[configKey], 10) : limit.maxScore

      if (parsedScore > maxScore) {
        return NextResponse.json({ message: `Skor melebihi batas wajar untuk game ini (maks: ${maxScore})` }, { status: 400 })
      }
      const minDurationMs = limit.getMinDurationMs(parsedScore)
      if (durationMs < minDurationMs) {
        return NextResponse.json({ message: `Aktivitas bot terdeteksi (durasi terlalu cepat: ${Math.ceil(durationMs / 1000)}s)` }, { status: 400 })
      }
    }

    // Input telemetry verification
    if (parsedScore > 0 && typeof trustedInputCount === "number" && trustedInputCount === 0) {
      return NextResponse.json({ message: "Aktivitas bot terdeteksi (tidak ada interaksi pengguna)" }, { status: 400 })
    }

    // Determine energy cost
    let energyCost = 0
    if (gameType === "tap") {
      energyCost = parsedScore
    } else if (gameType === "catch") {
      energyCost = catchEnergyCost
    } else if (gameType === "runner") {
      energyCost = runnerEnergyCost
    } else if (gameType === "match") {
      energyCost = matchEnergyCost
    } else if (gameType === "flappy") {
      energyCost = flappyEnergyCost
    } else if (gameType === "snake") {
      energyCost = snakeEnergyCost
    } else if (gameType === "space") {
      energyCost = spaceEnergyCost
    } else if (gameType === "jump") {
      energyCost = jumpEnergyCost
    } else if (gameType === "tower") {
      energyCost = towerEnergyCost
    } else if (gameType === "tictactoe") {
      energyCost = tictactoeEnergyCost
    } else if (gameType === "memory") {
      energyCost = memoryEnergyCost
    } else if (gameType === "breaker") {
      energyCost = breakerEnergyCost
    } else if (gameType === "archer") {
      energyCost = archerEnergyCost
    } else if (gameType === "soccer") {
      energyCost = soccerEnergyCost
    } else if (gameType === "bolts") {
      energyCost = boltsEnergyCost
    } else if (gameType === "crash") {
      energyCost = crashEnergyCost
    } else if (gameType === "hit") {
      energyCost = hitEnergyCost
    } else if (gameType === "plinko") {
      energyCost = plinkoEnergyCost
    } else if (gameType === "poker") {
      energyCost = pokerEnergyCost
    }

    const isVip = user.vipUntil ? new Date(user.vipUntil) > new Date() : false
    if (isVip) {
      energyCost = 0
    }

    if (gameStatus.energy < energyCost) {
      return NextResponse.json({ 
        message: "Energi Anda tidak cukup, silakan isi ulang lewat sponsor!" 
      }, { status: 400 })
    }

    // Calculate potential reward
    let rewardAmount = 0
    if (gameType === "tap") {
      rewardAmount = Math.floor(parsedScore / tapRatio)
    } else if (gameType === "catch") {
      rewardAmount = Math.floor(parsedScore / catchRatio)
    } else if (gameType === "runner") {
      rewardAmount = Math.floor(parsedScore / runnerRatio)
    } else if (gameType === "match") {
      rewardAmount = Math.floor(parsedScore / matchRatio)
    } else if (gameType === "flappy") {
      rewardAmount = Math.floor(parsedScore / flappyRatio)
    } else if (gameType === "snake") {
      rewardAmount = Math.floor(parsedScore / snakeRatio)
    } else if (gameType === "space") {
      rewardAmount = Math.floor(parsedScore / spaceRatio)
    } else if (gameType === "jump") {
      rewardAmount = Math.floor(parsedScore / jumpRatio)
    } else if (gameType === "tower") {
      rewardAmount = Math.floor(parsedScore / towerRatio)
    } else if (gameType === "tictactoe") {
      rewardAmount = Math.floor(parsedScore / tictactoeRatio)
    } else if (gameType === "memory") {
      rewardAmount = Math.floor(parsedScore / memoryRatio)
    } else if (gameType === "breaker") {
      rewardAmount = Math.floor(parsedScore / breakerRatio)
    } else if (gameType === "archer") {
      rewardAmount = Math.floor(parsedScore / archerRatio)
    } else if (gameType === "soccer") {
      rewardAmount = Math.floor(parsedScore / (soccerRatio <= 0 ? 1 : soccerRatio))
    } else if (gameType === "bolts") {
      rewardAmount = Math.floor(parsedScore / (boltsRatio <= 0 ? 1 : boltsRatio))
    } else if (gameType === "crash") {
      rewardAmount = Math.floor(parsedScore / (crashRatio <= 0 ? 1 : crashRatio))
    } else if (gameType === "hit") {
      rewardAmount = Math.floor(parsedScore / (hitRatio <= 0 ? 1 : hitRatio))
    } else if (gameType === "plinko") {
      rewardAmount = Math.floor(parsedScore / (plinkoRatio <= 0 ? 1 : plinkoRatio))
    } else if (gameType === "poker") {
      rewardAmount = Math.floor(parsedScore / pokerChipToRp)
    }

    // Calculate XP reward
    let xpReward = 10
    if (gameType === "tap") {
      xpReward = parsedScore > 0 ? Math.max(1, Math.floor(parsedScore / 10)) : 0
    } else if (gameType === "match") {
      xpReward = parsedScore > 0 ? Math.max(5, Math.floor(parsedScore / 20)) : 0
    } else if (
      gameType === "catch" ||
      gameType === "runner" ||
      gameType === "flappy" ||
      gameType === "snake" ||
      gameType === "space" ||
      gameType === "jump" ||
      gameType === "tower" ||
      gameType === "tictactoe" ||
      gameType === "memory" ||
      gameType === "breaker" ||
      gameType === "archer" ||
      gameType === "soccer" ||
      gameType === "bolts" ||
      gameType === "poker"
    ) {
      xpReward = parsedScore > 0 ? Math.max(5, Math.floor(parsedScore / 10)) : 0
    }

    // Check daily max limit
    const currentEarnedToday = parseFloat(gameStatus.earnedToday.toString())
    const remainingLimit = Math.max(0, dailyMaxEarning - currentEarnedToday)

    let finalReward = 0
    let isLimitReached = false

    if (remainingLimit > 0) {
      finalReward = Math.min(rewardAmount, remainingLimit)
      if (finalReward < rewardAmount || finalReward === remainingLimit) {
        isLimitReached = true
      }
    } else {
      isLimitReached = true
    }

    // Perform database updates atomically in a transaction
    const balanceBefore = Number(user.balance)
    const balanceAfter = balanceBefore + finalReward

    const [updatedUser, updatedStatus] = await prisma.$transaction([
      // Deduct/Add user stats
      prisma.user.update({
        where: { id: userId },
        data: {
          balance: { increment: finalReward },
          xp: { increment: xpReward }
        }
      }),
      // Update energy & daily earned
      prisma.userGameStatus.update({
        where: { userId },
        data: {
          energy: { decrement: energyCost },
          earnedToday: { increment: finalReward },
          lastPlayAt: new Date()
        }
      }),
      // Create Transaction Log (only if they actually earned something)
      ...(finalReward > 0 ? [
        prisma.transaction.create({
          data: {
            userId,
            type: 'ADMIN_ADJUSTMENT', // Using ADMIN_ADJUSTMENT to avoid altering enum migrations
            amount: finalReward,
            balanceBefore,
            balanceAfter,
            description: `Reward Game ${
              gameType === "tap" ? "Cuan Tap" :
              gameType === "catch" ? "Cuan Catch" :
              gameType === "runner" ? "Cuan Runner" :
              gameType === "match" ? "Cuan Match" :
              gameType === "flappy" ? "Flappy Cuan" :
              gameType === "snake" ? "Ular Cuan" :
              gameType === "space" ? "Cuan Space" :
              gameType === "jump" ? "Cuan Jump" :
              gameType === "tower" ? "Cuan Tower" :
              gameType === "tictactoe" ? "Tic-Tac-Cuan" :
              gameType === "memory" ? "Cuan Memory" :
              gameType === "breaker" ? "Cuan Breaker" :
              gameType === "archer" ? "Cuan Archer" :
              gameType === "soccer" ? "Cuan Bola" :
              gameType === "bolts" ? "Cuan Nuts & Bolts" :
              gameType === "crash" ? "Cuan Crash" :
              gameType === "hit" ? "Cuan Hit" :
              gameType === "plinko" ? "Cuan Plinko" : "Cuan Poker"
            }`,
            refId: gameType
          }
        })
      ] : [])
    ])

    return NextResponse.json({
      message: finalReward > 0 
        ? `Selamat! Anda berhasil mendapatkan ${formatCurrency(finalReward)}`
        : isLimitReached
          ? `Batas harian tercapai! Anda mendapatkan +${xpReward} XP.`
          : `Skor Anda 0. Anda mendapatkan +${xpReward} XP.`,
      reward: finalReward,
      xp: xpReward,
      newEnergy: updatedStatus.energy,
      newBalance: Number(updatedUser.balance),
      isLimitReached
    })

  } catch (error) {
    console.error('Submit game score error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
