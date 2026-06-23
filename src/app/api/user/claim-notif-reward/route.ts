import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    // Ambil data user, cek apakah sudah klaim
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { notifRewardClaimed: true, balance: true, gameStatus: { select: { energy: true } } }
    })

    if (!user) {
      return NextResponse.json({ message: 'User tidak ditemukan' }, { status: 404 })
    }

    if (user.notifRewardClaimed) {
      return NextResponse.json({ message: 'Hadiah notifikasi sudah pernah diklaim sebelumnya.' }, { status: 400 })
    }

    // Ambil konfigurasi hadiah dari system settings
    const [rewardAmountSetting, rewardEnergySetting, energyMaxSetting] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: 'NOTIF_REWARD_AMOUNT' } }),
      prisma.systemSetting.findUnique({ where: { key: 'NOTIF_REWARD_ENERGY' } }),
      prisma.systemSetting.findUnique({ where: { key: 'GAME_ENERGY_MAX' } }),
    ])

    const rewardAmount = rewardAmountSetting ? parseInt(rewardAmountSetting.value, 10) : 200
    const rewardEnergy = rewardEnergySetting ? parseInt(rewardEnergySetting.value, 10) : 20
    const energyMax = energyMaxSetting ? parseInt(energyMaxSetting.value, 10) : 100

    const balanceBefore = Number(user.balance)
    const balanceAfter = balanceBefore + rewardAmount

    // Jalankan semua update dalam satu transaksi
    await prisma.$transaction(async (tx) => {
      // Update saldo dan tandai sudah klaim
      await tx.user.update({
        where: { id: userId },
        data: {
          balance: { increment: rewardAmount },
          notifRewardClaimed: true,
        }
      })

      // Update atau buat energi game
      const currentStatus = await tx.userGameStatus.findUnique({ where: { userId } })
      if (currentStatus) {
        await tx.userGameStatus.update({
          where: { userId },
          data: { energy: Math.min(currentStatus.energy + rewardEnergy, energyMax) }
        })
      } else {
        await tx.userGameStatus.create({
          data: {
            userId,
            energy: Math.min(rewardEnergy, energyMax),
            earnedToday: 0
          }
        })
      }

      // Buat riwayat transaksi
      await tx.transaction.create({
        data: {
          userId,
          type: 'ADMIN_ADJUSTMENT',
          amount: rewardAmount,
          balanceBefore,
          balanceAfter,
          description: `Hadiah Aktifkan Notifikasi Browser`,
          refId: 'notif_reward'
        }
      })

      // Buat notifikasi in-app
      await tx.notification.create({
        data: {
          userId,
          title: 'Hadiah Notifikasi Diterima!',
          message: `Terima kasih telah mengaktifkan notifikasi! Saldo sebesar ${formatCurrency(rewardAmount)} dan ${rewardEnergy} energi game telah ditambahkan ke akun Anda.`,
          type: 'notif_reward'
        }
      })
    })

    return NextResponse.json({
      message: 'Hadiah berhasil diklaim!',
      rewardAmount,
      rewardEnergy
    })

  } catch (error) {
    console.error('Claim notif reward error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server.' }, { status: 500 })
  }
}
