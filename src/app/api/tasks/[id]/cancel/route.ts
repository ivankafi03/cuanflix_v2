import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"

export async function POST(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  let userId = session?.user?.id

  if (process.env.NODE_ENV === "development") {
    const bypassUserId = req.headers.get("x-test-bypass-user-id")
    if (bypassUserId) {
      userId = bypassUserId
    }
  }

  if (!userId) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id: taskId } = await params

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { creator: true }
    })

    if (!task) {
      return NextResponse.json({ message: 'Tugas tidak ditemukan' }, { status: 404 })
    }

    // Check ownership
    if (task.creatorId !== userId) {
      return NextResponse.json({ message: 'Kamu bukan pemilik tugas ini' }, { status: 401 })
    }

    // Check status (only active or pending review tasks can be cancelled)
    if (task.status !== 'ACTIVE' && task.status !== 'PENDING_REVIEW') {
      return NextResponse.json({ 
        message: 'Hanya tugas aktif atau sedang di-review yang bisa dibatalkan' 
      }, { status: 400 })
    }

    const remainingSlots = task.remainingSlots
    if (remainingSlots <= 0) {
      return NextResponse.json({ 
        message: 'Tugas ini sudah selesai atau tidak memiliki slot tersisa untuk dibatalkan' 
      }, { status: 400 })
    }

    const pricePerWorker = Number(task.pricePerWorker)
    const feePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT || '10') / 100
    
    // Remaining budget and its corresponding platform fee to refund
    const remainingBudget = remainingSlots * pricePerWorker
    const remainingFee = remainingBudget * feePercent
    const refundAmount = remainingBudget + remainingFee

    // Perform database updates atomically in a transaction
    const balanceBefore = Number(task.creator.balance)
    const balanceAfter = balanceBefore + refundAmount

    await prisma.$transaction(async (tx) => {
      // 1. Mark task as cancelled and set remaining slots to 0
      await tx.task.update({
        where: { id: taskId },
        data: { 
          status: 'CANCELLED',
          remainingSlots: 0
        }
      })
      // 2. Refund balance and decrement escrow
      await tx.user.update({
        where: { id: userId },
        data: {
          balance: { increment: refundAmount },
          escrowBalance: { decrement: remainingBudget }
        }
      })
      // 3. Create transaction log
      await tx.transaction.create({
        data: {
          userId: userId,
          type: 'TASK_REFUND',
          amount: refundAmount,
          balanceBefore,
          balanceAfter,
          description: `Refund pembatalan tugas: ${task.title} (${remainingSlots} slot tersisa)`,
          refId: taskId
        }
      })
      // 4. Create notification
      await tx.notification.create({
        data: {
          userId: userId,
          title: 'Tugas Dibatalkan & Saldo Direfund ℹ️',
          message: `Tugas "${task.title}" berhasil dibatalkan. Saldo sebesar ${formatCurrency(refundAmount)} telah dikembalikan ke wallet Anda.`,
          type: 'task_cancelled',
          refId: taskId
        }
      })
      // 5. Decrement remainingFee from Admin's balance
      if (remainingFee > 0) {
        const adminUser = await tx.user.findFirst({
          where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
        })
        if (adminUser) {
          const adminBefore = Number(adminUser.balance)
          const adminAfter = adminBefore - remainingFee
          await tx.user.update({
            where: { id: adminUser.id },
            data: { balance: adminAfter }
          })
          await tx.transaction.create({
            data: {
              userId: adminUser.id,
              type: "ADMIN_ADJUSTMENT",
              amount: -remainingFee,
              balanceBefore: adminBefore,
              balanceAfter: adminAfter,
              description: `Refund Biaya Pembuatan Tugas: ${task.title} (${remainingSlots} slot tersisa) 📋`,
              refId: taskId
            }
          })
        }
      }
    })

    return NextResponse.json({
      message: 'Tugas berhasil dibatalkan dan sisa dana telah direfund',
      refundAmount,
      remainingSlots
    })

  } catch (error) {
    console.error('Cancel task API error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
