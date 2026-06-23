import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { checkAndRewardReferral } from "@/lib/referral"
import { checkAndAwardAchievements } from "@/lib/achievements"

export async function POST(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id: appealId } = await params

  try {
    const { decision, note } = await req.json()
    if (!decision || !['APPROVE_WORKER', 'REJECT_WORKER'].includes(decision)) {
      return NextResponse.json({ message: 'Keputusan tidak valid' }, { status: 400 })
    }

    const appeal = await prisma.appeal.findUnique({
      where: { id: appealId },
      include: {
        submission: {
          include: {
            task: true,
            worker: true,
          }
        }
      }
    })

    if (!appeal) {
      return NextResponse.json({ message: 'Banding tidak ditemukan' }, { status: 404 })
    }

    if (appeal.resolvedAt) {
      return NextResponse.json({ message: 'Banding sudah diselesaikan sebelumnya' }, { status: 400 })
    }

    const price = Number(appeal.submission.task.pricePerWorker)

    if (decision === 'APPROVE_WORKER') {
      // Worker wins: pay worker from advertiser's escrow, decrement task remaining slots
      await prisma.$transaction(async (tx) => {
        // Resolve appeal
        await tx.appeal.update({
          where: { id: appealId },
          data: {
            winner: 'approved_worker',
            adminDecision: note || 'Banding disetujui admin. Pekerjaan worker valid.',
            resolvedAt: new Date(),
          }
        })

        // Update submission
        await tx.taskSubmission.update({
          where: { id: appeal.submissionId },
          data: {
            status: 'APPEAL_APPROVED',
            reviewedAt: new Date(),
          }
        })

        // Decrement advertiser's escrow
        await tx.user.update({
          where: { id: appeal.submission.task.creatorId },
          data: {
            escrowBalance: { decrement: price },
            advertiserRejectCount: { decrement: 1 }, // remove reject penalty
            advertiserApprovalCount: { increment: 1 },
          }
        })

        // Decrement task remaining slots because this slot is now officially taken
        await tx.task.update({
          where: { id: appeal.submission.taskId },
          data: {
            remainingSlots: { decrement: 1 }
          }
        })

        // Pay worker, award 10 XP
        const updatedWorker = await tx.user.update({
          where: { id: appeal.submission.workerId },
          data: {
            balance: { increment: price },
            totalEarnings: { increment: price },
            totalTasksDone: { increment: 1 },
            xp: { increment: 10 },
            workerSuccessCount: { increment: 1 },
            workerRejectCount: { decrement: 1 }, // remove reject penalty
          },
          include: { level: true }
        })

        // Create transaction for worker
        await tx.transaction.create({
          data: {
            userId: appeal.submission.workerId,
            type: 'TASK_EARNING',
            amount: price,
            balanceBefore: Number(appeal.submission.worker.balance),
            balanceAfter: Number(appeal.submission.worker.balance) + price,
            description: `Penghasilan dari Banding Tugas: ${appeal.submission.task.title}`,
            refId: appeal.submissionId,
          }
        })

        // Level up check
        const levels = await tx.level.findMany({ orderBy: { minTasks: 'asc' } })
        let matchedLevel = updatedWorker.levelId
        for (const level of levels) {
          if (updatedWorker.totalTasksDone >= level.minTasks) {
            matchedLevel = level.id
          }
        }
        if (matchedLevel !== updatedWorker.levelId) {
          await tx.user.update({
            where: { id: appeal.submission.workerId },
            data: { levelId: matchedLevel }
          })
          await tx.notification.create({
            data: {
              userId: appeal.submission.workerId,
              title: 'Naik Level! ',
              message: `Selamat! Anda naik level berkat kemenangan banding.`,
              type: 'level_up',
            }
          })
        }

        // Check active referral payout
        await checkAndRewardReferral(appeal.submission.workerId, tx)

        // Check achievements
        await checkAndAwardAchievements(appeal.submission.workerId, 'tasks_done', tx)

        // Notify worker
        await tx.notification.create({
          data: {
            userId: appeal.submission.workerId,
            title: 'Banding Diterima! ',
            message: `Banding Anda untuk tugas "${appeal.submission.task.title}" diterima oleh admin. Saldo ditambahkan!`,
            type: 'appeal_approved',
            refId: appeal.submissionId,
          }
        })

        // Notify advertiser
        await tx.notification.create({
          data: {
            userId: appeal.submission.task.creatorId,
            title: 'Keputusan Banding ',
            message: `Admin menyetujui banding worker untuk tugas "${appeal.submission.task.title}". Saldo escrow ditransfer ke worker.`,
            type: 'appeal_resolved_advertiser',
            refId: appeal.submissionId,
          }
        })
      })

      return NextResponse.json({ message: 'Banding berhasil disetujui (memihak worker)' })
    } else {
      // Advertiser wins: worker submission remains rejected, slot remains available, no escrow transfer
      await prisma.$transaction([
        prisma.appeal.update({
          where: { id: appealId },
          data: {
            winner: 'approved_advertiser',
            adminDecision: note || 'Banding ditolak admin. Pekerjaan worker tidak valid.',
            resolvedAt: new Date(),
          }
        }),
        prisma.taskSubmission.update({
          where: { id: appeal.submissionId },
          data: {
            status: 'APPEAL_REJECTED',
          }
        }),
        prisma.notification.create({
          data: {
            userId: appeal.submission.workerId,
            title: 'Banding Ditolak ',
            message: `Banding Anda untuk tugas "${appeal.submission.task.title}" ditolak oleh admin.`,
            type: 'appeal_rejected',
            refId: appeal.submissionId,
          }
        }),
        prisma.notification.create({
          data: {
            userId: appeal.submission.task.creatorId,
            title: 'Keputusan Banding ',
            message: `Admin menolak banding worker untuk tugas "${appeal.submission.task.title}". Keputusan Anda sah.`,
            type: 'appeal_rejected_advertiser',
            refId: appeal.submissionId,
          }
        })
      ])

      return NextResponse.json({ message: 'Banding berhasil diselesaikan (memihak advertiser)' })
    }
  } catch (error) {
    console.error('Resolve appeal error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
