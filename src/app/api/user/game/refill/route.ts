import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const DEFAULT_COOLDOWN = 15
const DEFAULT_ENERGY_MAX = 100

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    const body = await req.json()
    const { action } = body

    if (action !== "start" && action !== "claim") {
      return NextResponse.json({ message: "Aksi tidak valid" }, { status: 400 })
    }

    // Get current config from system settings
    const [cooldownSetting, energyMaxSetting] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: 'GAME_ENERGY_REFILL_COOLDOWN' } }),
      prisma.systemSetting.findUnique({ where: { key: 'GAME_ENERGY_MAX' } })
    ])

    const refillCooldown = cooldownSetting ? parseInt(cooldownSetting.value, 10) : DEFAULT_COOLDOWN
    const energyMax = energyMaxSetting ? parseInt(energyMaxSetting.value, 10) : DEFAULT_ENERGY_MAX

    // Get or Create UserGameStatus
    let gameStatus = await prisma.userGameStatus.findUnique({
      where: { userId }
    })

    if (!gameStatus) {
      gameStatus = await prisma.userGameStatus.create({
        data: {
          userId,
          energy: energyMax,
          earnedToday: 0
        }
      })
    }

    const now = new Date()

    if (action === "start") {
      // Record when they clicked the sponsor link
      await prisma.userGameStatus.update({
        where: { userId },
        data: {
          lastRefillAt: now
        }
      })

      return NextResponse.json({
        message: "Refill energi dimulai. Harap tunggu sponsor.",
        cooldown: refillCooldown,
        startedAt: now
      })
    }

    if (action === "claim") {
      // Calculate how long it has been since they started
      const lastRefill = new Date(gameStatus.lastRefillAt)
      const diffSeconds = Math.floor((now.getTime() - lastRefill.getTime()) / 1000)

      // Allow 1-2 seconds of margin for network delays
      if (diffSeconds < refillCooldown - 2) {
        return NextResponse.json({
          message: `Harap tunggu sponsor selesai (${refillCooldown - diffSeconds} detik tersisa)`
        }, { status: 400 })
      }

      // Update energy to max
      const updatedStatus = await prisma.userGameStatus.update({
        where: { userId },
        data: {
          energy: energyMax,
          lastRefillAt: now // Reset lastRefillAt to prevent claiming again instantly
        }
      })

      // Create a notification
      await prisma.notification.create({
        data: {
          userId,
          title: 'Energi Diisi Ulang! ⚡',
          message: `Energi Game Zone Anda berhasil diisi ulang menjadi ${energyMax}! Selamat bermain kembali.`,
          type: 'energy_refill'
        }
      })

      return NextResponse.json({
        message: "Energi berhasil diisi ulang!",
        energy: updatedStatus.energy
      })
    }

  } catch (error) {
    console.error('Refill energy error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
