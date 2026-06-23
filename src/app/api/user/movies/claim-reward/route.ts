import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || !session.user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    // Fetch full user record
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json({ message: 'Pengguna tidak ditemukan' }, { status: 404 })
    }

    // Check VIP status (Admins bypass)
    const isAdmin = user.role === 'ADMIN'
    const isVip = isAdmin || (user.vipUntil && new Date(user.vipUntil) > new Date())
    if (!isVip) {
      return NextResponse.json({ message: 'Status VIP diperlukan untuk mengklaim hadiah menonton' }, { status: 403 })
    }

    // Check if claimed today
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (user.lastMovieRewardAt && new Date(user.lastMovieRewardAt) >= today) {
      return NextResponse.json({ message: 'Anda sudah mengklaim hadiah menonton hari ini' }, { status: 400 })
    }

    const rewardAmount = 500
    const balanceBefore = user.balance
    const balanceAfter = Number(user.balance) + rewardAmount

    // Update user balance and log transaction in a transaction
    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          balance: balanceAfter,
          lastMovieRewardAt: new Date()
        }
      }),
      prisma.transaction.create({
        data: {
          userId,
          type: 'DAILY_MISSION_BONUS',
          amount: rewardAmount,
          balanceBefore,
          balanceAfter,
          description: 'Hadiah nonton film harian CuanFlix VIP'
        }
      })
    ])

    return NextResponse.json({
      success: true,
      message: 'Selamat! Saldo reward menonton harian sebesar $0.50 berhasil ditambahkan ke akun Anda.',
      newBalance: Number(updatedUser.balance)
    })
  } catch (error: any) {
    console.error('Claim movie reward error:', error)
    return NextResponse.json({ message: 'Gagal mengklaim hadiah: ' + (error.message || '') }, { status: 500 })
  }
}
