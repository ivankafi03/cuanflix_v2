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
  const VIP_COST = 5000
  const VIP_DAYS = 3

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { balance: true, vipUntil: true }
    })

    if (!user) {
      return NextResponse.json({ message: 'User tidak ditemukan' }, { status: 404 })
    }

    const currentBalance = Number(user.balance)
    if (currentBalance < VIP_COST) {
      return NextResponse.json({ message: `Saldo Anda tidak cukup. Diperlukan ${formatCurrency(VIP_COST)}.` }, { status: 400 })
    }

    const now = new Date()
    let currentVipUntil = user.vipUntil ? new Date(user.vipUntil) : null
    let newVipUntil: Date

    if (currentVipUntil && currentVipUntil > now) {
      newVipUntil = new Date(currentVipUntil.getTime() + VIP_DAYS * 24 * 60 * 60 * 1000)
    } else {
      newVipUntil = new Date(now.getTime() + VIP_DAYS * 24 * 60 * 60 * 1000)
    }

    const balanceBefore = currentBalance
    const balanceAfter = balanceBefore - VIP_COST

    await prisma.$transaction(async (tx) => {
      // Deduct balance and update vipUntil
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          balance: { decrement: VIP_COST },
          vipUntil: newVipUntil
        }
      })

      // Create transaction log for the purchasing member
      await tx.transaction.create({
        data: {
          userId,
          type: 'ADMIN_ADJUSTMENT',
          amount: -VIP_COST,
          balanceBefore,
          balanceAfter,
          description: `Pembelian VIP Pass ${VIP_DAYS} Hari`,
          refId: 'vip_purchase'
        }
      })

      // Credit Admin platform fee for VIP Purchase
      const adminUser = await tx.user.findFirst({
        where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
      })
      if (adminUser) {
        const adminBefore = Number(adminUser.balance)
        const adminAfter = adminBefore + VIP_COST
        await tx.user.update({
          where: { id: adminUser.id },
          data: { balance: adminAfter }
        })
        await tx.transaction.create({
          data: {
            userId: adminUser.id,
            type: "ADMIN_ADJUSTMENT",
            amount: VIP_COST,
            balanceBefore: adminBefore,
            balanceAfter: adminAfter,
            description: `Pendapatan Platform: Pembelian VIP Pass dari ${updatedUser.name}`,
            refId: 'vip_purchase'
          }
        })
      }

      // Create notification
      await tx.notification.create({
        data: {
          userId,
          title: 'VIP Pass Aktif',
          message: `Selamat! VIP Pass Anda telah aktif hingga ${newVipUntil.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}. Nikmati menonton film box office premium tanpa iklan dan klaim reward menonton harian Anda!`,
          type: 'SYSTEM'
        }
      })
    })

    return NextResponse.json({
      message: 'VIP Pass berhasil dibeli!',
      vipUntil: newVipUntil
    })

  } catch (error) {
    console.error('Buy VIP error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server.' }, { status: 500 })
  }
}
