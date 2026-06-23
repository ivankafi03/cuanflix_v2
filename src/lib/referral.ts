import { checkAndAwardAchievements } from "./achievements"

export async function checkAndRewardReferral(workerId: string, tx: any) {
  try {
    // Find the worker to check their referrer and active status
    const worker = await tx.user.findUnique({
      where: { id: workerId },
      select: {
        id: true,
        name: true,
        email: true,
        referredById: true,
        referralRewarded: true,
        totalTasksDone: true,
      }
    })

    if (!worker || !worker.referredById || worker.referralRewarded) {
      return
    }

    // Get dynamic referral tasks requirement
    const minTasksSetting = await tx.systemSetting.findUnique({
      where: { key: 'REFERRAL_MIN_TASKS' }
    })
    const minTasks = minTasksSetting ? parseInt(minTasksSetting.value, 10) : 5

    // Check if worker has completed enough tasks
    if (worker.totalTasksDone >= minTasks) {
      const rewardSetting = await tx.systemSetting.findUnique({
        where: { key: 'REFERRAL_REWARD_AMOUNT' }
      })
      const rewardAmount = rewardSetting ? parseFloat(rewardSetting.value) : 5000

      if (rewardAmount > 0) {
        const referrer = await tx.user.findUnique({
          where: { id: worker.referredById }
        })

        if (referrer) {
          const balanceBefore = Number(referrer.balance)
          const balanceAfter = balanceBefore + rewardAmount

          // 1. Credit referrer balance
          await tx.user.update({
            where: { id: worker.referredById },
            data: {
              balance: { increment: rewardAmount },
              totalEarnings: { increment: rewardAmount }
            }
          })

          // 2. Log transaction
          await tx.transaction.create({
            data: {
              userId: worker.referredById,
              type: 'REFERRAL_BONUS',
              amount: rewardAmount,
              balanceBefore,
              balanceAfter,
              description: `Bonus referral aktif: ${worker.name} (${worker.email}) menyelesaikan ${minTasks} tugas`,
            }
          })

          // 3. Create notification for referrer
          await tx.notification.create({
            data: {
              userId: worker.referredById,
              title: 'Bonus Referral Aktif Masuk! 🎉',
              message: `Selamat! Anda mendapatkan bonus $${(rewardAmount / 1000).toFixed(2)} karena ${worker.name} telah aktif menyelesaikan ${minTasks} tugas.`,
              type: 'referral_bonus',
            }
          })

          // 4. Trigger achievements check for the referrer (type: referrals)
          await checkAndAwardAchievements(worker.referredById, 'referrals', tx)
        }
      }

      // 5. Mark worker as rewarded so we do not award bonus multiple times
      await tx.user.update({
        where: { id: workerId },
        data: { referralRewarded: true }
      })
    }
  } catch (err) {
    console.error("Error in checkAndRewardReferral:", err)
  }
}
