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
  REFERRAL_REWARD_AMOUNT: "5000",
  REFERRAL_MIN_TASKS: "5",
  GAME_REPLAY_AD: "true",
  SIGNUP_BONUS_AMOUNT: "300",
  MIN_WITHDRAW_FIRST: "300",
  MIN_WITHDRAW_SUBSEQUENT: "50000",
  NOTIF_REWARD_AMOUNT: "200",
  NOTIF_REWARD_ENERGY: "20"
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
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

    return NextResponse.json({
      enabled: config.GAME_ENABLED === "true",
      dailyMaxEarning: parseFloat(config.GAME_DAILY_MAX_EARNING),
      energyMax: parseInt(config.GAME_ENERGY_MAX, 10),
      tapRatio: parseFloat(config.GAME_TAP_RATIO),
      tapMaxScore: parseInt(config.GAME_TAP_MAX_SCORE || "100", 10),
      catchRatio: parseFloat(config.GAME_CATCH_RATIO),
      refillCooldown: parseInt(config.GAME_ENERGY_REFILL_COOLDOWN, 10),
      catchDuration: parseInt(config.GAME_CATCH_DURATION, 10),
      adUrls: config.GAME_AD_URLS,
      catchEnergyCost: parseInt(config.GAME_CATCH_ENERGY_COST, 10),
      catchMaxScore: parseInt(config.GAME_CATCH_MAX_SCORE || "1500", 10),
      runnerRatio: parseFloat(config.GAME_RUNNER_RATIO),
      runnerEnergyCost: parseInt(config.GAME_RUNNER_ENERGY_COST, 10),
      runnerMaxScore: parseInt(config.GAME_RUNNER_MAX_SCORE || "1000", 10),
      matchRatio: parseFloat(config.GAME_MATCH_RATIO),
      matchEnergyCost: parseInt(config.GAME_MATCH_ENERGY_COST, 10),
      matchMaxScore: parseInt(config.GAME_MATCH_MAX_SCORE || "1000", 10),
      flappyRatio: parseFloat(config.GAME_FLAPPY_RATIO),
      flappyEnergyCost: parseInt(config.GAME_FLAPPY_ENERGY_COST, 10),
      flappyMaxScore: parseInt(config.GAME_FLAPPY_MAX_SCORE || "100", 10),
      snakeRatio: parseFloat(config.GAME_SNAKE_RATIO),
      snakeEnergyCost: parseInt(config.GAME_SNAKE_ENERGY_COST, 10),
      snakeMaxScore: parseInt(config.GAME_SNAKE_MAX_SCORE || "200", 10),
      spaceRatio: parseFloat(config.GAME_SPACE_RATIO || "10"),
      spaceEnergyCost: parseInt(config.GAME_SPACE_ENERGY_COST || "10", 10),
      spaceMaxScore: parseInt(config.GAME_SPACE_MAX_SCORE || "1500", 10),
      jumpRatio: parseFloat(config.GAME_JUMP_RATIO || "1"),
      jumpEnergyCost: parseInt(config.GAME_JUMP_ENERGY_COST || "10", 10),
      jumpMaxScore: parseInt(config.GAME_JUMP_MAX_SCORE || "3000", 10),
      towerRatio: parseFloat(config.GAME_TOWER_RATIO || "1"),
      towerEnergyCost: parseInt(config.GAME_TOWER_ENERGY_COST || "10", 10),
      towerMaxScore: parseInt(config.GAME_TOWER_MAX_SCORE || "100", 10),
      tictactoeRatio: parseFloat(config.GAME_TICTACTOE_RATIO || "10"),
      tictactoeEnergyCost: parseInt(config.GAME_TICTACTOE_ENERGY_COST || "10", 10),
      tictactoeMaxScore: parseInt(config.GAME_TICTACTOE_MAX_SCORE || "50", 10),
      memoryRatio: parseFloat(config.GAME_MEMORY_RATIO || "10"),
      memoryEnergyCost: parseInt(config.GAME_MEMORY_ENERGY_COST || "10", 10),
      memoryMaxScore: parseInt(config.GAME_MEMORY_MAX_SCORE || "1000", 10),
      breakerRatio: parseFloat(config.GAME_BREAKER_RATIO || "1"),
      breakerEnergyCost: parseInt(config.GAME_BREAKER_ENERGY_COST || "10", 10),
      breakerMaxScore: parseInt(config.GAME_BREAKER_MAX_SCORE || "2000", 10),
      archerRatio: parseFloat(config.GAME_ARCHER_RATIO || "1"),
      archerEnergyCost: parseInt(config.GAME_ARCHER_ENERGY_COST || "10", 10),
      archerMaxScore: parseInt(config.GAME_ARCHER_MAX_SCORE || "1000", 10),
      pokerEnergyCost: parseInt(config.GAME_POKER_ENERGY_COST || "20", 10),
      pokerRakePercent: parseFloat(config.GAME_POKER_RAKE_PERCENT || "5"),
      pokerChipsPerEnergy: parseInt(config.GAME_POKER_CHIPS_PER_ENERGY || "50", 10),
      pokerChipToRp: parseFloat(config.GAME_POKER_CHIP_TO_RP || "100"),
      pokerMaxScore: parseInt(config.GAME_POKER_MAX_SCORE || "10000", 10),
      soccerRatio: parseFloat(config.GAME_SOCCER_RATIO || "1"),
      soccerEnergyCost: parseInt(config.GAME_SOCCER_ENERGY_COST || "10", 10),
      soccerMaxScore: parseInt(config.GAME_SOCCER_MAX_SCORE || "20", 10),
      boltsRatio: parseFloat(config.GAME_BOLTS_RATIO || "1"),
      boltsEnergyCost: parseInt(config.GAME_BOLTS_ENERGY_COST || "10", 10),
      boltsMaxScore: parseInt(config.GAME_BOLTS_MAX_SCORE || "3000", 10),
      crashRatio: parseFloat(config.GAME_CRASH_RATIO || "1"),
      crashEnergyCost: parseInt(config.GAME_CRASH_ENERGY_COST || "10", 10),
      crashMaxScore: parseInt(config.GAME_CRASH_MAX_SCORE || "1000", 10),
      hitRatio: parseFloat(config.GAME_HIT_RATIO || "1"),
      hitEnergyCost: parseInt(config.GAME_HIT_ENERGY_COST || "10", 10),
      hitMaxScore: parseInt(config.GAME_HIT_MAX_SCORE || "1000", 10),
      plinkoRatio: parseFloat(config.GAME_PLINKO_RATIO || "1"),
      plinkoEnergyCost: parseInt(config.GAME_PLINKO_ENERGY_COST || "10", 10),
      plinkoMaxScore: parseInt(config.GAME_PLINKO_MAX_SCORE || "2000", 10),
      referralRewardAmount: parseFloat(config.REFERRAL_REWARD_AMOUNT),
      referralMinTasks: parseInt(config.REFERRAL_MIN_TASKS || "5", 10),
      replayAd: config.GAME_REPLAY_AD === "true",
      signupBonusAmount: parseFloat(config.SIGNUP_BONUS_AMOUNT || "300"),
      minWithdrawFirst: parseFloat(config.MIN_WITHDRAW_FIRST || "300"),
      minWithdrawSubsequent: parseFloat(config.MIN_WITHDRAW_SUBSEQUENT || "50000")
    })
  } catch (error) {
    console.error('Admin get sys-ops-control config error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { 
      enabled, 
      dailyMaxEarning, 
      energyMax, 
      tapRatio, 
      tapMaxScore,
      catchRatio, 
      refillCooldown, 
      catchDuration,
      adUrls,
      catchEnergyCost,
      catchMaxScore,
      runnerRatio,
      runnerEnergyCost,
      runnerMaxScore,
      matchRatio,
      matchEnergyCost,
      matchMaxScore,
      flappyRatio,
      flappyEnergyCost,
      flappyMaxScore,
      snakeRatio,
      snakeEnergyCost,
      snakeMaxScore,
      spaceRatio,
      spaceEnergyCost,
      spaceMaxScore,
      jumpRatio,
      jumpEnergyCost,
      jumpMaxScore,
      towerRatio,
      towerEnergyCost,
      towerMaxScore,
      tictactoeRatio,
      tictactoeEnergyCost,
      tictactoeMaxScore,
      memoryRatio,
      memoryEnergyCost,
      memoryMaxScore,
      breakerRatio,
      breakerEnergyCost,
      breakerMaxScore,
      archerRatio,
      archerEnergyCost,
      archerMaxScore,
      pokerEnergyCost,
      pokerRakePercent,
      pokerChipsPerEnergy,
      pokerChipToRp,
      pokerMaxScore,
      soccerRatio,
      soccerEnergyCost,
      soccerMaxScore,
      boltsRatio,
      boltsEnergyCost,
      boltsMaxScore,
      crashRatio,
      crashEnergyCost,
      crashMaxScore,
      hitRatio,
      hitEnergyCost,
      hitMaxScore,
      plinkoRatio,
      plinkoEnergyCost,
      plinkoMaxScore,
      referralRewardAmount,
      referralMinTasks,
      replayAd,
      signupBonusAmount,
      minWithdrawFirst,
      minWithdrawSubsequent
    } = body

    // Validations
    if (
      dailyMaxEarning === undefined || isNaN(parseFloat(dailyMaxEarning)) || parseFloat(dailyMaxEarning) < 0 ||
      energyMax === undefined || isNaN(parseInt(energyMax, 10)) || parseInt(energyMax, 10) <= 0 ||
      tapRatio === undefined || isNaN(parseFloat(tapRatio)) || parseFloat(tapRatio) <= 0 ||
      tapMaxScore === undefined || isNaN(parseInt(tapMaxScore, 10)) || parseInt(tapMaxScore, 10) <= 0 ||
      catchRatio === undefined || isNaN(parseFloat(catchRatio)) || parseFloat(catchRatio) <= 0 ||
      refillCooldown === undefined || isNaN(parseInt(refillCooldown, 10)) || parseInt(refillCooldown, 10) < 0 ||
      catchDuration === undefined || isNaN(parseInt(catchDuration, 10)) || parseInt(catchDuration, 10) <= 0 ||
      !adUrls || typeof adUrls !== "string" ||
      catchEnergyCost === undefined || isNaN(parseInt(catchEnergyCost, 10)) || parseInt(catchEnergyCost, 10) < 0 ||
      catchMaxScore === undefined || isNaN(parseInt(catchMaxScore, 10)) || parseInt(catchMaxScore, 10) <= 0 ||
      runnerRatio === undefined || isNaN(parseFloat(runnerRatio)) || parseFloat(runnerRatio) <= 0 ||
      runnerEnergyCost === undefined || isNaN(parseInt(runnerEnergyCost, 10)) || parseInt(runnerEnergyCost, 10) < 0 ||
      runnerMaxScore === undefined || isNaN(parseInt(runnerMaxScore, 10)) || parseInt(runnerMaxScore, 10) <= 0 ||
      matchRatio === undefined || isNaN(parseFloat(matchRatio)) || parseFloat(matchRatio) <= 0 ||
      matchEnergyCost === undefined || isNaN(parseInt(matchEnergyCost, 10)) || parseInt(matchEnergyCost, 10) < 0 ||
      matchMaxScore === undefined || isNaN(parseInt(matchMaxScore, 10)) || parseInt(matchMaxScore, 10) <= 0 ||
      flappyRatio === undefined || isNaN(parseFloat(flappyRatio)) || parseFloat(flappyRatio) <= 0 ||
      flappyEnergyCost === undefined || isNaN(parseInt(flappyEnergyCost, 10)) || parseInt(flappyEnergyCost, 10) < 0 ||
      flappyMaxScore === undefined || isNaN(parseInt(flappyMaxScore, 10)) || parseInt(flappyMaxScore, 10) <= 0 ||
      snakeRatio === undefined || isNaN(parseFloat(snakeRatio)) || parseFloat(snakeRatio) <= 0 ||
      snakeEnergyCost === undefined || isNaN(parseInt(snakeEnergyCost, 10)) || parseInt(snakeEnergyCost, 10) < 0 ||
      snakeMaxScore === undefined || isNaN(parseInt(snakeMaxScore, 10)) || parseInt(snakeMaxScore, 10) <= 0 ||
      spaceRatio === undefined || isNaN(parseFloat(spaceRatio)) || parseFloat(spaceRatio) <= 0 ||
      spaceEnergyCost === undefined || isNaN(parseInt(spaceEnergyCost, 10)) || parseInt(spaceEnergyCost, 10) < 0 ||
      spaceMaxScore === undefined || isNaN(parseInt(spaceMaxScore, 10)) || parseInt(spaceMaxScore, 10) <= 0 ||
      jumpRatio === undefined || isNaN(parseFloat(jumpRatio)) || parseFloat(jumpRatio) <= 0 ||
      jumpEnergyCost === undefined || isNaN(parseInt(jumpEnergyCost, 10)) || parseInt(jumpEnergyCost, 10) < 0 ||
      jumpMaxScore === undefined || isNaN(parseInt(jumpMaxScore, 10)) || parseInt(jumpMaxScore, 10) <= 0 ||
      towerRatio === undefined || isNaN(parseFloat(towerRatio)) || parseFloat(towerRatio) <= 0 ||
      towerEnergyCost === undefined || isNaN(parseInt(towerEnergyCost, 10)) || parseInt(towerEnergyCost, 10) < 0 ||
      towerMaxScore === undefined || isNaN(parseInt(towerMaxScore, 10)) || parseInt(towerMaxScore, 10) <= 0 ||
      tictactoeRatio === undefined || isNaN(parseFloat(tictactoeRatio)) || parseFloat(tictactoeRatio) <= 0 ||
      tictactoeEnergyCost === undefined || isNaN(parseInt(tictactoeEnergyCost, 10)) || parseInt(tictactoeEnergyCost, 10) < 0 ||
      tictactoeMaxScore === undefined || isNaN(parseInt(tictactoeMaxScore, 10)) || parseInt(tictactoeMaxScore, 10) <= 0 ||
      memoryRatio === undefined || isNaN(parseFloat(memoryRatio)) || parseFloat(memoryRatio) <= 0 ||
      memoryEnergyCost === undefined || isNaN(parseInt(memoryEnergyCost, 10)) || parseInt(memoryEnergyCost, 10) < 0 ||
      memoryMaxScore === undefined || isNaN(parseInt(memoryMaxScore, 10)) || parseInt(memoryMaxScore, 10) <= 0 ||
      breakerRatio === undefined || isNaN(parseFloat(breakerRatio)) || parseFloat(breakerRatio) <= 0 ||
      breakerEnergyCost === undefined || isNaN(parseInt(breakerEnergyCost, 10)) || parseInt(breakerEnergyCost, 10) < 0 ||
      breakerMaxScore === undefined || isNaN(parseInt(breakerMaxScore, 10)) || parseInt(breakerMaxScore, 10) <= 0 ||
      archerRatio === undefined || isNaN(parseFloat(archerRatio)) || parseFloat(archerRatio) <= 0 ||
      archerEnergyCost === undefined || isNaN(parseInt(archerEnergyCost, 10)) || parseInt(archerEnergyCost, 10) < 0 ||
      archerMaxScore === undefined || isNaN(parseInt(archerMaxScore, 10)) || parseInt(archerMaxScore, 10) <= 0 ||
      pokerEnergyCost === undefined || isNaN(parseInt(pokerEnergyCost, 10)) || parseInt(pokerEnergyCost, 10) < 0 ||
      pokerRakePercent === undefined || isNaN(parseFloat(pokerRakePercent)) || parseFloat(pokerRakePercent) < 0 ||
      pokerChipsPerEnergy === undefined || isNaN(parseInt(pokerChipsPerEnergy, 10)) || parseInt(pokerChipsPerEnergy, 10) <= 0 ||
      pokerChipToRp === undefined || isNaN(parseFloat(pokerChipToRp)) || parseFloat(pokerChipToRp) <= 0 ||
      pokerMaxScore === undefined || isNaN(parseInt(pokerMaxScore, 10)) || parseInt(pokerMaxScore, 10) <= 0 ||
      soccerRatio === undefined || isNaN(parseFloat(soccerRatio)) || parseFloat(soccerRatio) <= 0 ||
      soccerEnergyCost === undefined || isNaN(parseInt(soccerEnergyCost, 10)) || parseInt(soccerEnergyCost, 10) < 0 ||
      soccerMaxScore === undefined || isNaN(parseInt(soccerMaxScore, 10)) || parseInt(soccerMaxScore, 10) <= 0 ||
      boltsRatio === undefined || isNaN(parseFloat(boltsRatio)) || parseFloat(boltsRatio) <= 0 ||
      boltsEnergyCost === undefined || isNaN(parseInt(boltsEnergyCost, 10)) || parseInt(boltsEnergyCost, 10) < 0 ||
      boltsMaxScore === undefined || isNaN(parseInt(boltsMaxScore, 10)) || parseInt(boltsMaxScore, 10) <= 0 ||
      crashRatio === undefined || isNaN(parseFloat(crashRatio)) || parseFloat(crashRatio) <= 0 ||
      crashEnergyCost === undefined || isNaN(parseInt(crashEnergyCost, 10)) || parseInt(crashEnergyCost, 10) < 0 ||
      crashMaxScore === undefined || isNaN(parseInt(crashMaxScore, 10)) || parseInt(crashMaxScore, 10) <= 0 ||
      hitRatio === undefined || isNaN(parseFloat(hitRatio)) || parseFloat(hitRatio) <= 0 ||
      hitEnergyCost === undefined || isNaN(parseInt(hitEnergyCost, 10)) || parseInt(hitEnergyCost, 10) < 0 ||
      hitMaxScore === undefined || isNaN(parseInt(hitMaxScore, 10)) || parseInt(hitMaxScore, 10) <= 0 ||
      plinkoRatio === undefined || isNaN(parseFloat(plinkoRatio)) || parseFloat(plinkoRatio) <= 0 ||
      plinkoEnergyCost === undefined || isNaN(parseInt(plinkoEnergyCost, 10)) || parseInt(plinkoEnergyCost, 10) < 0 ||
      plinkoMaxScore === undefined || isNaN(parseInt(plinkoMaxScore, 10)) || parseInt(plinkoMaxScore, 10) <= 0 ||
      referralRewardAmount === undefined || isNaN(parseFloat(referralRewardAmount)) || parseFloat(referralRewardAmount) < 0 ||
      referralMinTasks === undefined || isNaN(parseInt(referralMinTasks, 10)) || parseInt(referralMinTasks, 10) < 0 ||
      signupBonusAmount === undefined || isNaN(parseFloat(signupBonusAmount)) || parseFloat(signupBonusAmount) < 0 ||
      minWithdrawFirst === undefined || isNaN(parseFloat(minWithdrawFirst)) || parseFloat(minWithdrawFirst) < 0 ||
      minWithdrawSubsequent === undefined || isNaN(parseFloat(minWithdrawSubsequent)) || parseFloat(minWithdrawSubsequent) < 0
    ) {
      return NextResponse.json({ message: 'Input tidak valid' }, { status: 400 })
    }

    const updates = [
      { key: 'GAME_ENABLED', value: enabled ? "true" : "false", label: 'Status Aktif Game (true/false)' },
      { key: 'GAME_DAILY_MAX_EARNING', value: parseFloat(dailyMaxEarning).toString(), label: 'Maks Pendapatan Harian Game ($)' },
      { key: 'GAME_ENERGY_MAX', value: parseInt(energyMax, 10).toString(), label: 'Maks Energi Harian Game' },
      { key: 'GAME_TAP_RATIO', value: parseFloat(tapRatio).toString(), label: 'Jumlah Tap per $1' },
      { key: 'GAME_TAP_MAX_SCORE', value: parseInt(tapMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Tap' },
      { key: 'GAME_CATCH_RATIO', value: parseFloat(catchRatio).toString(), label: 'Skor Tangkap per $1' },
      { key: 'GAME_ENERGY_REFILL_COOLDOWN', value: parseInt(refillCooldown, 10).toString(), label: 'Cooldown Refill Game (Detik)' },
      { key: 'GAME_CATCH_DURATION', value: parseInt(catchDuration, 10).toString(), label: 'Durasi Game Catch (Detik)' },
      { key: 'GAME_AD_URLS', value: adUrls.trim(), label: 'Daftar URL Iklan Simulasi (koma)' },
      { key: 'GAME_CATCH_ENERGY_COST', value: parseInt(catchEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Catch' },
      { key: 'GAME_CATCH_MAX_SCORE', value: parseInt(catchMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Catch' },
      { key: 'GAME_RUNNER_RATIO', value: parseFloat(runnerRatio).toString(), label: 'Skor Runner per $1' },
      { key: 'GAME_RUNNER_ENERGY_COST', value: parseInt(runnerEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Runner' },
      { key: 'GAME_RUNNER_MAX_SCORE', value: parseInt(runnerMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Runner' },
      { key: 'GAME_MATCH_RATIO', value: parseFloat(matchRatio).toString(), label: 'Skor Match per $1' },
      { key: 'GAME_MATCH_ENERGY_COST', value: parseInt(matchEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Match' },
      { key: 'GAME_MATCH_MAX_SCORE', value: parseInt(matchMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Match' },
      { key: 'GAME_FLAPPY_RATIO', value: parseFloat(flappyRatio).toString(), label: 'Skor Flappy per $1' },
      { key: 'GAME_FLAPPY_ENERGY_COST', value: parseInt(flappyEnergyCost, 10).toString(), label: 'Biaya Energi Flappy Cuan' },
      { key: 'GAME_FLAPPY_MAX_SCORE', value: parseInt(flappyMaxScore, 10).toString(), label: 'Batas Skor Maksimal Flappy Cuan' },
      { key: 'GAME_SNAKE_RATIO', value: parseFloat(snakeRatio).toString(), label: 'Skor Snake per $1' },
      { key: 'GAME_SNAKE_ENERGY_COST', value: parseInt(snakeEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Snake' },
      { key: 'GAME_SNAKE_MAX_SCORE', value: parseInt(snakeMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Snake' },
      { key: 'GAME_SPACE_RATIO', value: parseFloat(spaceRatio).toString(), label: 'Skor Space per $1' },
      { key: 'GAME_SPACE_ENERGY_COST', value: parseInt(spaceEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Space' },
      { key: 'GAME_SPACE_MAX_SCORE', value: parseInt(spaceMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Space' },
      { key: 'GAME_JUMP_RATIO', value: parseFloat(jumpRatio).toString(), label: 'Skor Jump per $1' },
      { key: 'GAME_JUMP_ENERGY_COST', value: parseInt(jumpEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Jump' },
      { key: 'GAME_JUMP_MAX_SCORE', value: parseInt(jumpMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Jump' },
      { key: 'GAME_TOWER_RATIO', value: parseFloat(towerRatio).toString(), label: 'Skor Tower per $1' },
      { key: 'GAME_TOWER_ENERGY_COST', value: parseInt(towerEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Tower' },
      { key: 'GAME_TOWER_MAX_SCORE', value: parseInt(towerMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Tower' },
      { key: 'GAME_TICTACTOE_RATIO', value: parseFloat(tictactoeRatio).toString(), label: 'Skor TicTacToe per $1' },
      { key: 'GAME_TICTACTOE_ENERGY_COST', value: parseInt(tictactoeEnergyCost, 10).toString(), label: 'Biaya Energi Tic-Tac-Cuan' },
      { key: 'GAME_TICTACTOE_MAX_SCORE', value: parseInt(tictactoeMaxScore, 10).toString(), label: 'Batas Skor Maksimal Tic-Tac-Cuan' },
      { key: 'GAME_MEMORY_RATIO', value: parseFloat(memoryRatio).toString(), label: 'Skor Memory per $1' },
      { key: 'GAME_MEMORY_ENERGY_COST', value: parseInt(memoryEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Memory' },
      { key: 'GAME_MEMORY_MAX_SCORE', value: parseInt(memoryMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Memory' },
      { key: 'GAME_BREAKER_RATIO', value: parseFloat(breakerRatio).toString(), label: 'Skor Breaker per $1' },
      { key: 'GAME_BREAKER_ENERGY_COST', value: parseInt(breakerEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Breaker' },
      { key: 'GAME_BREAKER_MAX_SCORE', value: parseInt(breakerMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Breaker' },
      { key: 'GAME_ARCHER_RATIO', value: parseFloat(archerRatio).toString(), label: 'Skor Archer per $1' },
      { key: 'GAME_ARCHER_ENERGY_COST', value: parseInt(archerEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Archer' },
      { key: 'GAME_ARCHER_MAX_SCORE', value: parseInt(archerMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Archer' },
      { key: 'GAME_POKER_ENERGY_COST', value: parseInt(pokerEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Poker' },
      { key: 'GAME_POKER_RAKE_PERCENT', value: parseFloat(pokerRakePercent).toString(), label: 'Rake Poker (%)' },
      { key: 'GAME_POKER_CHIPS_PER_ENERGY', value: parseInt(pokerChipsPerEnergy, 10).toString(), label: 'Chip Poker per 1 Energi' },
      { key: 'GAME_POKER_CHIP_TO_RP', value: parseFloat(pokerChipToRp).toString(), label: 'Rasio Chip Poker per $1' },
      { key: 'GAME_POKER_MAX_SCORE', value: parseInt(pokerMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Poker' },
      { key: 'GAME_SOCCER_RATIO', value: parseFloat(soccerRatio).toString(), label: 'Cuan Soccer per Gol ($)' },
      { key: 'GAME_SOCCER_ENERGY_COST', value: parseInt(soccerEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Bola' },
      { key: 'GAME_SOCCER_MAX_SCORE', value: parseInt(soccerMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Bola' },
      { key: 'GAME_BOLTS_RATIO', value: parseFloat(boltsRatio).toString(), label: 'Cuan Bolts per Plat ($)' },
      { key: 'GAME_BOLTS_ENERGY_COST', value: parseInt(boltsEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Bolts' },
      { key: 'GAME_BOLTS_MAX_SCORE', value: parseInt(boltsMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Nuts & Bolts' },
      { key: 'GAME_CRASH_RATIO', value: parseFloat(crashRatio).toString(), label: 'Cuan Crash per Unit Pengali ($)' },
      { key: 'GAME_CRASH_ENERGY_COST', value: parseInt(crashEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Crash' },
      { key: 'GAME_CRASH_MAX_SCORE', value: parseInt(crashMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Crash' },
      { key: 'GAME_HIT_RATIO', value: parseFloat(hitRatio).toString(), label: 'Skor Hit per $1' },
      { key: 'GAME_HIT_ENERGY_COST', value: parseInt(hitEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Hit' },
      { key: 'GAME_HIT_MAX_SCORE', value: parseInt(hitMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Hit' },
      { key: 'GAME_PLINKO_RATIO', value: parseFloat(plinkoRatio).toString(), label: 'Cuan Plinko per Unit Multiplier ($)' },
      { key: 'GAME_PLINKO_ENERGY_COST', value: parseInt(plinkoEnergyCost, 10).toString(), label: 'Biaya Energi Cuan Plinko' },
      { key: 'GAME_PLINKO_MAX_SCORE', value: parseInt(plinkoMaxScore, 10).toString(), label: 'Batas Skor Maksimal Cuan Plinko' },
      { key: 'REFERRAL_REWARD_AMOUNT', value: parseFloat(referralRewardAmount).toString(), label: 'Bonus Saldo Referral per Member Baru ($)' },
      { key: 'REFERRAL_MIN_TASKS', value: parseInt(referralMinTasks, 10).toString(), label: 'Minimal Tugas Referee Selesai untuk Referral Reward' },
      { key: 'GAME_REPLAY_AD', value: replayAd ? "true" : "false", label: 'Iklan Paksa setelah Selesai Game (true/false)' },
      { key: 'SIGNUP_BONUS_AMOUNT', value: parseFloat(signupBonusAmount).toString(), label: 'Bonus Pendaftaran Akun Baru ($)' },
      { key: 'MIN_WITHDRAW_FIRST', value: parseFloat(minWithdrawFirst).toString(), label: 'Batas Minimal Penarikan Pertama ($)' },
      { key: 'MIN_WITHDRAW_SUBSEQUENT', value: parseFloat(minWithdrawSubsequent).toString(), label: 'Batas Minimal Penarikan Selanjutnya ($)' }
    ]

    for (const update of updates) {
      await prisma.systemSetting.upsert({
        where: { key: update.key },
        update: { value: update.value },
        create: {
          key: update.key,
          value: update.value,
          label: update.label
        }
      })
    }

    return NextResponse.json({
      message: 'Konfigurasi game berhasil diperbarui',
      config: {
        enabled,
        dailyMaxEarning: parseFloat(dailyMaxEarning),
        energyMax: parseInt(energyMax, 10),
        tapRatio: parseFloat(tapRatio),
        tapMaxScore: parseInt(tapMaxScore, 10),
        catchRatio: parseFloat(catchRatio),
        refillCooldown: parseInt(refillCooldown, 10),
        catchDuration: parseInt(catchDuration, 10),
        adUrls,
        catchEnergyCost: parseInt(catchEnergyCost, 10),
        catchMaxScore: parseInt(catchMaxScore, 10),
        runnerRatio: parseFloat(runnerRatio),
        runnerEnergyCost: parseInt(runnerEnergyCost, 10),
        runnerMaxScore: parseInt(runnerMaxScore, 10),
        matchRatio: parseFloat(matchRatio),
        matchEnergyCost: parseInt(matchEnergyCost, 10),
        matchMaxScore: parseInt(matchMaxScore, 10),
        flappyRatio: parseFloat(flappyRatio),
        flappyEnergyCost: parseInt(flappyEnergyCost, 10),
        flappyMaxScore: parseInt(flappyMaxScore, 10),
        snakeRatio: parseFloat(snakeRatio),
        snakeEnergyCost: parseInt(snakeEnergyCost, 10),
        snakeMaxScore: parseInt(snakeMaxScore, 10),
        spaceRatio: parseFloat(spaceRatio),
        spaceEnergyCost: parseInt(spaceEnergyCost, 10),
        spaceMaxScore: parseInt(spaceMaxScore, 10),
        jumpRatio: parseFloat(jumpRatio),
        jumpEnergyCost: parseInt(jumpEnergyCost, 10),
        jumpMaxScore: parseInt(jumpMaxScore, 10),
        towerRatio: parseFloat(towerRatio),
        towerEnergyCost: parseInt(towerEnergyCost, 10),
        towerMaxScore: parseInt(towerMaxScore, 10),
        tictactoeRatio: parseFloat(tictactoeRatio),
        tictactoeEnergyCost: parseInt(tictactoeEnergyCost, 10),
        tictactoeMaxScore: parseInt(tictactoeMaxScore, 10),
        memoryRatio: parseFloat(memoryRatio),
        memoryEnergyCost: parseInt(memoryEnergyCost, 10),
        memoryMaxScore: parseInt(memoryMaxScore, 10),
        breakerRatio: parseFloat(breakerRatio),
        breakerEnergyCost: parseInt(breakerEnergyCost, 10),
        breakerMaxScore: parseInt(breakerMaxScore, 10),
        archerRatio: parseFloat(archerRatio),
        archerEnergyCost: parseInt(archerEnergyCost, 10),
        archerMaxScore: parseInt(archerMaxScore, 10),
        pokerEnergyCost: parseInt(pokerEnergyCost, 10),
        pokerRakePercent: parseFloat(pokerRakePercent),
        pokerChipsPerEnergy: parseInt(pokerChipsPerEnergy, 10),
        pokerChipToRp: parseFloat(pokerChipToRp),
        pokerMaxScore: parseInt(pokerMaxScore, 10),
        soccerRatio: parseFloat(soccerRatio),
        soccerEnergyCost: parseInt(soccerEnergyCost, 10),
        soccerMaxScore: parseInt(soccerMaxScore, 10),
        boltsRatio: parseFloat(boltsRatio),
        boltsEnergyCost: parseInt(boltsEnergyCost, 10),
        boltsMaxScore: parseInt(boltsMaxScore, 10),
        crashRatio: parseFloat(crashRatio),
        crashEnergyCost: parseInt(crashEnergyCost, 10),
        crashMaxScore: parseInt(crashMaxScore, 10),
        hitRatio: parseFloat(hitRatio),
        hitEnergyCost: parseInt(hitEnergyCost, 10),
        hitMaxScore: parseInt(hitMaxScore, 10),
        plinkoRatio: parseFloat(plinkoRatio),
        plinkoEnergyCost: parseInt(plinkoEnergyCost, 10),
        plinkoMaxScore: parseInt(plinkoMaxScore, 10),
        referralRewardAmount: parseFloat(referralRewardAmount),
        referralMinTasks: parseInt(referralMinTasks, 10),
        replayAd: !!replayAd,
        signupBonusAmount: parseFloat(signupBonusAmount),
        minWithdrawFirst: parseFloat(minWithdrawFirst),
        minWithdrawSubsequent: parseFloat(minWithdrawSubsequent)
      }
    })
  } catch (error) {
    console.error('Admin update sys-ops-control config error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
