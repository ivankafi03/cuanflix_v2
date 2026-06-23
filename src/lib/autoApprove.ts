import { prisma } from "@/lib/prisma"
import { updateDailyMissionProgress } from "@/lib/missions"
import { checkAndRewardReferral } from "@/lib/referral"
import { checkAndAwardAchievements } from "@/lib/achievements"

export async function runAutoApprovals() {
  try {
    const now = new Date()
    const expiredSubmissions = await prisma.taskSubmission.findMany({
      where: {
        status: 'PENDING',
        autoApproveAt: { lte: now }
      },
      include: {
        task: true,
        worker: true
      }
    })

    if (expiredSubmissions.length === 0) return

    console.log(`[Auto-Approve] Found ${expiredSubmissions.length} expired submissions to process.`)

    for (const submission of expiredSubmissions) {
      const price = Number(submission.task.pricePerWorker)
      
      try {
        await prisma.$transaction(async (tx) => {
          // 1. Update submission status to APPROVED
          await tx.taskSubmission.update({
            where: { id: submission.id },
            data: {
              status: 'APPROVED',
              reviewedAt: now
            }
          })

          // 2. Deduct escrow balance from advertiser
          await tx.user.update({
            where: { id: submission.task.creatorId },
            data: {
              escrowBalance: { decrement: price },
              advertiserApprovalCount: { increment: 1 }
            }
          })

          // 3. Pay worker, award 10 XP
          const updatedWorker = await tx.user.update({
            where: { id: submission.workerId },
            data: {
              balance: { increment: price },
              totalEarnings: { increment: price },
              totalTasksDone: { increment: 1 },
              xp: { increment: 10 },
              workerSuccessCount: { increment: 1 }
            },
            include: { level: true }
          })

          // 4. Create transaction history for worker
          await tx.transaction.create({
            data: {
              userId: submission.workerId,
              type: 'TASK_EARNING',
              amount: price,
              balanceBefore: Number(submission.worker.balance),
              balanceAfter: Number(submission.worker.balance) + price,
              description: `Persetujuan Otomatis Tugas: ${submission.task.title}`,
              refId: submission.id
            }
          })

          // 5. Level up check
          const levels = await tx.level.findMany({ orderBy: { minTasks: 'asc' } })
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

            await tx.notification.create({
              data: {
                userId: submission.workerId,
                title: 'Naik Level! 🚀',
                message: `Selamat! Anda naik level berkat persetujuan tugas otomatis.`,
                type: 'level_up'
              }
            })
          }

          // 6. Daily mission progress check
          await updateDailyMissionProgress(submission.workerId, 'complete_tasks', tx)

          // 7. Check referral payout
          await checkAndRewardReferral(submission.workerId, tx)

          // 8. Check achievements
          await checkAndAwardAchievements(submission.workerId, 'tasks_done', tx)

          // 9. Notify worker
          await tx.notification.create({
            data: {
              userId: submission.workerId,
              title: 'Pekerjaan Disetujui Otomatis! ✅',
              message: `Pekerjaan Anda untuk tugas "${submission.task.title}" disetujui otomatis karena advertiser tidak merespons. Saldo ditambahkan!`,
              type: 'task_approved',
              refId: submission.id
            }
          })
        })

        console.log(`[Auto-Approve] Successfully approved submission ${submission.id} for worker ${submission.workerId}`)
      } catch (subErr) {
        console.error(`[Auto-Approve] Failed to approve submission ${submission.id}:`, subErr)
      }
    }
  } catch (err) {
    console.error('[Auto-Approve] Fatal error in runAutoApprovals:', err)
  }
}
