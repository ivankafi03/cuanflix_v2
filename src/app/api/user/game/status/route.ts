import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const DEFAULT_SETTINGS = {
  GAME_ENABLED: "true",
  GAME_DAILY_MAX_EARNING: "1500",
  GAME_ENERGY_MAX: "100",
  GAME_TAP_RATIO: "10",
  GAME_TAP_MAX_SCORE: "100",
  GAME_CATCH_RATIO: "1",
  GAME_ENERGY_REFILL_COOLDOWN: "15",
  GAME_CATCH_DURATION: "30",
  GAME_AD_URLS: "https://www.google.com,https://www.wikipedia.org,https://www.bing.com,https://www.yahoo.com",
  GAME_CATCH_ENERGY_COST: "15",
  GAME_CATCH_MAX_SCORE: "1500",
  GAME_RUNNER_RATIO: "1",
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
  GAME_SPACE_RATIO: "10",
  GAME_SPACE_ENERGY_COST: "10",
  GAME_SPACE_MAX_SCORE: "1500",
  GAME_JUMP_RATIO: "1",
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
  GAME_BREAKER_RATIO: "200",
  GAME_BREAKER_ENERGY_COST: "25",
  GAME_BREAKER_MAX_SCORE: "50000",
  GAME_ARCHER_RATIO: "1",
  GAME_ARCHER_ENERGY_COST: "10",
  GAME_ARCHER_MAX_SCORE: "1000",
  GAME_POKER_ENERGY_COST: "20",
  GAME_POKER_RAKE_PERCENT: "5",
  GAME_POKER_CHIPS_PER_ENERGY: "50",
  GAME_POKER_CHIP_TO_RP: "100",
  GAME_POKER_MAX_SCORE: "10000",
  GAME_SOCCER_RATIO: "1",
  GAME_SOCCER_ENERGY_COST: "10",
  GAME_SOCCER_MAX_SCORE: "20",
  GAME_BOLTS_RATIO: "1",
  GAME_BOLTS_ENERGY_COST: "10",
  GAME_BOLTS_MAX_SCORE: "3000",
  GAME_CRASH_RATIO: "1",
  GAME_CRASH_ENERGY_COST: "10",
  GAME_CRASH_MAX_SCORE: "1000",
  GAME_HIT_RATIO: "1",
  GAME_HIT_ENERGY_COST: "10",
  GAME_HIT_MAX_SCORE: "1000",
  GAME_PLINKO_RATIO: "1",
  GAME_PLINKO_ENERGY_COST: "10",
  GAME_PLINKO_MAX_SCORE: "2000",
  GAME_REPLAY_AD: "true"
}

// Caching system settings in memory
let cachedSettings: Record<string, string> | null = null
let lastSettingsFetch = 0
const SETTINGS_CACHE_TTL = 30 * 1000 // 30 seconds

// Prevent concurrent background fee updates
const activeFeeUpdates = new Set<string>()

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    // 1. Get Game Config
    let config: Record<string, string>
    const nowMs = Date.now()
    if (cachedSettings && (nowMs - lastSettingsFetch < SETTINGS_CACHE_TTL)) {
      config = cachedSettings
    } else {
      const dbSettings = await prisma.systemSetting.findMany({
        where: {
          key: {
            in: Object.keys(DEFAULT_SETTINGS)
          }
        }
      })
      config = { ...DEFAULT_SETTINGS }
      dbSettings.forEach(setting => {
        config[setting.key] = setting.value
      })
      cachedSettings = config
      lastSettingsFetch = nowMs
    }

    const enabled = config.GAME_ENABLED === "true"
    const dailyMaxEarning = parseFloat(config.GAME_DAILY_MAX_EARNING)
    const energyMax = parseInt(config.GAME_ENERGY_MAX, 10)
    const tapRatio = parseFloat(config.GAME_TAP_RATIO)
    const catchRatio = parseFloat(config.GAME_CATCH_RATIO)
    const refillCooldown = parseInt(config.GAME_ENERGY_REFILL_COOLDOWN, 10)
    const catchDuration = parseInt(config.GAME_CATCH_DURATION, 10)
    
    // Parse new settings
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
    const pokerRakePercent = parseFloat(config.GAME_POKER_RAKE_PERCENT || "5")
    const pokerChipsPerEnergy = parseInt(config.GAME_POKER_CHIPS_PER_ENERGY || "50", 10)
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
    
    // Choose a random URL from the adUrls configured
    const urls = config.GAME_AD_URLS.split(",").map(u => u.trim()).filter(Boolean)
    const randomAdUrl = urls.length > 0 ? urls[Math.floor(Math.random() * urls.length)] : "https://www.google.com"

    // 2. Get or Create UserGameStatus and User Balance
    let [gameStatus, user] = await Promise.all([
      prisma.userGameStatus.findUnique({ where: { userId } }),
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          name: true,
          balance: true,
          vipUntil: true,
          lastMonthlyFeeAt: true,
          lastDormancyFeeAt: true,
          createdAt: true
        }
      })
    ])

    if (!gameStatus) {
      gameStatus = await prisma.userGameStatus.create({
        data: {
          userId,
          energy: energyMax,
          earnedToday: 0
        }
      })
    } else {
      // 3. Reset Daily Earning if it's a new day
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      const lastPlay = new Date(gameStatus.lastPlayAt)
      lastPlay.setHours(0, 0, 0, 0)

      if (lastPlay.getTime() !== today.getTime()) {
        gameStatus = await prisma.userGameStatus.update({
          where: { userId },
          data: {
            earnedToday: 0,
            lastPlayAt: new Date()
          }
        })
      }
    }

    // 4. Monthly & Dormancy Fee Processing
    if (user) {
      const now = new Date()
      let chargedMonthly = false
      let chargedDormancy = false

      const lastMonthly = user.lastMonthlyFeeAt || user.createdAt
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      if (lastMonthly < thirtyDaysAgo) {
        chargedMonthly = true
      }

      const lastPlay = gameStatus.lastPlayAt || user.createdAt
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
      if (lastPlay < fourteenDaysAgo) {
        const lastDormancy = user.lastDormancyFeeAt || lastPlay
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        if (lastDormancy < sevenDaysAgo) {
          chargedDormancy = true
        }
      }

      if (chargedMonthly || chargedDormancy || !user.lastMonthlyFeeAt || !user.lastDormancyFeeAt) {
        if (!activeFeeUpdates.has(userId)) {
          activeFeeUpdates.add(userId)
          updateFeesInBackground(userId, user.createdAt, chargedMonthly, chargedDormancy).catch(err => {
            console.error(`[Fee Update Background Error] User: ${userId}`, err)
          }).finally(() => {
            activeFeeUpdates.delete(userId)
          })
        }
      }
    }

    const currentBalance = user ? Number(user.balance) : 0

    return NextResponse.json({
      config: {
        enabled,
        dailyMaxEarning,
        energyMax,
        tapRatio,
        catchRatio,
        refillCooldown,
        catchDuration,
        adUrl: randomAdUrl,
        catchEnergyCost,
        runnerRatio,
        runnerEnergyCost,
        matchRatio,
        matchEnergyCost,
        flappyRatio,
        flappyEnergyCost,
        snakeRatio,
        snakeEnergyCost,
        spaceRatio,
        spaceEnergyCost,
        jumpRatio,
        jumpEnergyCost,
        towerRatio,
        towerEnergyCost,
        tictactoeRatio,
        tictactoeEnergyCost,
        memoryRatio,
        memoryEnergyCost,
        breakerRatio,
        breakerEnergyCost,
        archerRatio,
        archerEnergyCost,
        pokerEnergyCost,
        pokerRakePercent,
        pokerChipsPerEnergy,
        pokerChipToRp,
        soccerRatio,
        soccerEnergyCost,
        boltsRatio,
        boltsEnergyCost,
        crashRatio,
        crashEnergyCost,
        hitRatio,
        hitEnergyCost,
        plinkoRatio,
        plinkoEnergyCost,
        replayAd: config.GAME_REPLAY_AD === "true"
      },
      status: {
        energy: gameStatus.energy,
        earnedToday: parseFloat(gameStatus.earnedToday.toString()),
        lastRefillAt: gameStatus.lastRefillAt,
        balance: currentBalance,
        vipUntil: user?.vipUntil || null,
        isVip: user?.vipUntil ? new Date(user.vipUntil) > new Date() : false,
        userId: gameStatus.userId,
        standardKeys: gameStatus.standardKeys,
        premiumKeys: gameStatus.premiumKeys,
        quantumFragments: gameStatus.quantumFragments,
        quantumScore: gameStatus.quantumScore,
        cards: (() => {
          try {
            return JSON.parse(gameStatus.cardsJson || "{}")
          } catch (e) {
            return {}
          }
        })()
      }
    })
  } catch (error) {
    console.error('Get user game status error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

async function updateFeesInBackground(
  userId: string,
  userCreatedAt: Date,
  chargedMonthly: boolean,
  chargedDormancy: boolean
) {
  const now = new Date()

  try {
    await prisma.$transaction(async (tx) => {
      const freshUser = await tx.user.findUnique({
        where: { id: userId },
        select: { name: true, balance: true, lastMonthlyFeeAt: true, lastDormancyFeeAt: true }
      })
      if (!freshUser) return

      let currentBal = Number(freshUser.balance)
      const dataToUpdate: any = {}
      const txsToCreate: any[] = []
      const notifsToCreate: any[] = []

      // Find admin user to credit platform revenue
      const adminUser = await tx.user.findFirst({
        where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
      })

      if (chargedMonthly) {
        const balanceBefore = currentBal
        currentBal = balanceBefore - 500
        dataToUpdate.balance = currentBal
        dataToUpdate.lastMonthlyFeeAt = now
        
        txsToCreate.push({
          userId,
          type: "ADMIN_ADJUSTMENT" as const,
          amount: -500,
          balanceBefore,
          balanceAfter: currentBal,
          description: "Biaya Admin Bulanan Pemeliharaan Akun 🏦"
        })

        notifsToCreate.push({
          userId,
          title: "Biaya Admin Bulanan",
          message: "Saldo Anda terpotong $0.50 untuk biaya admin bulanan pemeliharaan akun.",
          type: "SYSTEM"
        })

        if (adminUser) {
          const adminBefore = Number(adminUser.balance)
          const adminAfter = adminBefore + 500
          await tx.user.update({
            where: { id: adminUser.id },
            data: { balance: adminAfter }
          })
          await tx.transaction.create({
            data: {
              userId: adminUser.id,
              type: "ADMIN_ADJUSTMENT" as const,
              amount: 500,
              balanceBefore: adminBefore,
              balanceAfter: adminAfter,
              description: `Pendapatan Platform: Biaya Admin Bulanan dari ${freshUser.name || "Member"} 🏦`
            }
          })
        }
      } else if (!freshUser.lastMonthlyFeeAt) {
        dataToUpdate.lastMonthlyFeeAt = userCreatedAt
      }

      if (chargedDormancy) {
        const balanceBefore = currentBal
        currentBal = balanceBefore - 500
        dataToUpdate.balance = currentBal
        dataToUpdate.lastDormancyFeeAt = now

        txsToCreate.push({
          userId,
          type: "ADMIN_ADJUSTMENT" as const,
          amount: -500,
          balanceBefore,
          balanceAfter: currentBal,
          description: "Biaya Pemeliharaan Akun Pasif (14 Hari Inaktif) ⚠️"
        })

        notifsToCreate.push({
          userId,
          title: "Biaya Akun Pasif",
          message: "Saldo Anda terpotong $0.50 karena tidak bermain game selama lebih dari 14 hari.",
          type: "SYSTEM"
        })

        if (adminUser) {
          const adminBefore = Number(adminUser.balance)
          const adminAfter = adminBefore + 500
          await tx.user.update({
            where: { id: adminUser.id },
            data: { balance: adminAfter }
          })
          await tx.transaction.create({
            data: {
              userId: adminUser.id,
              type: "ADMIN_ADJUSTMENT" as const,
              amount: 500,
              balanceBefore: adminBefore,
              balanceAfter: adminAfter,
              description: `Pendapatan Platform: Biaya Akun Pasif dari ${freshUser.name || "Member"} ⚠️`
            }
          })
        }
      } else if (!freshUser.lastDormancyFeeAt) {
        dataToUpdate.lastDormancyFeeAt = userCreatedAt
      }

      if (Object.keys(dataToUpdate).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: dataToUpdate
        })
      }

      for (const txLog of txsToCreate) {
        await tx.transaction.create({ data: txLog })
      }

      for (const notif of notifsToCreate) {
        await tx.notification.create({ data: notif })
      }
    })
  } catch (error) {
    console.error("Background transaction error:", error)
  }
}
