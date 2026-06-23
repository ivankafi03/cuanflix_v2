import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { updateDailyMissionProgress } from "@/lib/missions"
import { checkAndRewardReferral } from "@/lib/referral"
import { checkAndAwardAchievements } from "@/lib/achievements"

export async function POST(req: NextRequest, { params }: { params: Promise<any> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const { id: submissionId } = await params

  try {
    const { action, rejectionReason } = await req.json()
    if (!action || !['APPROVE', 'REJECT'].includes(action)) {
      return NextResponse.json({ message: 'Aksi tidak valid' }, { status: 400 })
    }

    if (action === 'REJECT' && (!rejectionReason || !rejectionReason.trim())) {
      return NextResponse.json({ message: 'Alasan penolakan wajib diisi' }, { status: 400 })
    }

    // Find submission
    const submission = await prisma.taskSubmission.findUnique({
      where: { id: submissionId },
      include: { task: true, worker: true }
    })

    if (!submission) {
      return NextResponse.json({ message: 'Pengerjaan tidak ditemukan' }, { status: 404 })
    }

    // Verify advertiser is the owner of the task
    if (submission.task.creatorId !== session.user.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    if (submission.status !== 'PENDING') {
      return NextResponse.json({ message: 'Pengerjaan sudah di-review sebelumnya' }, { status: 400 })
    }

    const price = Number(submission.task.pricePerWorker)

    if (action === 'APPROVE') {
      // Approve submission: transfer money from advertiser's escrow to worker's balance
      await prisma.$transaction(async (tx) => {
        // Update submission
        await tx.taskSubmission.update({
          where: { id: submissionId },
          data: {
            status: 'APPROVED',
            reviewedAt: new Date(),
          }
        })

        // Deduct escrow balance from advertiser
        await tx.user.update({
          where: { id: submission.task.creatorId },
          data: {
            escrowBalance: { decrement: price },
            advertiserApprovalCount: { increment: 1 },
          }
        })

        // Add balance and earnings to worker, award 10 XP
        const updatedWorker = await tx.user.update({
          where: { id: submission.workerId },
          data: {
            balance: { increment: price },
            totalEarnings: { increment: price },
            totalTasksDone: { increment: 1 },
            xp: { increment: 10 },
            workerSuccessCount: { increment: 1 },
          },
          include: { level: true }
        })

        // Create transaction for worker
        await tx.transaction.create({
          data: {
            userId: submission.workerId,
            type: 'TASK_EARNING',
            amount: price,
            balanceBefore: Number(submission.worker.balance),
            balanceAfter: Number(submission.worker.balance) + price,
            description: `Penghasilan dari tugas: ${submission.task.title}`,
            refId: submission.id,
          }
        })

        // Level up check
        // Find next level if any
        const levels = await tx.level.findMany({
          orderBy: { minTasks: 'asc' }
        })

        let matchedLevel = updatedWorker.levelId
        for (const level of levels) {
          if (updatedWorker.totalTasksDone >= level.minTasks) {
            matchedLevel = level.id
          }
        }

        if (matchedLevel !== updatedWorker.levelId) {
          await tx.user.update({
            where: { id: submission.workerId },
            data: { levelId: matchedLevel }
          })

          // level up notification
          await tx.notification.create({
            data: {
              userId: submission.workerId,
              title: 'Naik Level! ',
              message: `Selamat! Anda berhasil naik level. Terus kerjakan tugas untuk bonus lebih besar!`,
              type: 'level_up',
            }
          })
        }

        // Daily mission progress check
        await updateDailyMissionProgress(submission.workerId, 'complete_tasks', tx)

        // Check active referral payout
        await checkAndRewardReferral(submission.workerId, tx)

        // Check achievements
        await checkAndAwardAchievements(submission.workerId, 'tasks_done', tx)

        // Notify worker
        await tx.notification.create({
          data: {
            userId: submission.workerId,
            title: 'Pekerjaan Disetujui! ',
            message: `Pekerjaan Anda untuk tugas "${submission.task.title}" disetujui. Saldo ditambahkan!`,
            type: 'task_approved',
            refId: submission.id,
          }
        })
      })

      return NextResponse.json({ message: 'Pengerjaan berhasil disetujui' })
    } else {
      // Reject submission: return slots to task and update submission status
      await prisma.$transaction([
        prisma.taskSubmission.update({
          where: { id: submissionId },
          data: {
            status: 'REJECTED',
            rejectionReason,
            reviewedAt: new Date(),
          }
        }),
        prisma.task.update({
          where: { id: submission.taskId },
          data: { remainingSlots: { increment: 1 } }
        }),
        prisma.user.update({
          where: { id: submission.task.creatorId },
          data: { advertiserRejectCount: { increment: 1 } }
        }),
        prisma.user.update({
          where: { id: submission.workerId },
          data: { workerRejectCount: { increment: 1 } }
        }),
        prisma.notification.create({
          data: {
            userId: submission.workerId,
            title: 'Pekerjaan Ditolak ',
            message: `Pekerjaan Anda untuk tugas "${submission.task.title}" ditolak. Alasan: ${rejectionReason}`,
            type: 'task_rejected',
            refId: submission.id,
          }
        })
      ])

      return NextResponse.json({ message: 'Pengerjaan berhasil ditolak' })
    }
  } catch (error) {
    console.error('Review submission error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
