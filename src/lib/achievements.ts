export async function checkAndAwardAchievements(
  userId: string,
  type: 'tasks_done' | 'tasks_created' | 'referrals',
  tx: any
) {
  try {
    // 1. Get all active achievements
    const activeAchievements = await tx.achievement.findMany({
      where: { isActive: true }
    })

    if (activeAchievements.length === 0) return

    // 2. Get user current data
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        balance: true,
        totalTasksDone: true,
        totalTasksCreated: true,
      }
    })

    if (!user) return

    for (const achievement of activeAchievements) {
      try {
        const cond = JSON.parse(achievement.condition)
        if (cond.type !== type) continue

        // Check if user has already earned this achievement
        const alreadyEarned = await tx.userAchievement.findUnique({
          where: {
            userId_achievementId: {
              userId,
              achievementId: achievement.id
            }
          }
        })

        if (alreadyEarned) continue

        // Evaluate progress based on condition type
        let progress = 0
        if (type === 'tasks_done') {
          progress = user.totalTasksDone
        } else if (type === 'tasks_created') {
          progress = user.totalTasksCreated
        } else if (type === 'referrals') {
          // Count how many active referrals (referralRewarded === true) this user has made
          progress = await tx.user.count({
            where: {
              referredById: userId,
              referralRewarded: true
            }
          })
        }

        // If condition met, award the achievement!
        if (progress >= cond.value) {
          const bonus = Number(achievement.bonusAmount)
          const balanceBefore = Number(user.balance)
          const balanceAfter = balanceBefore + bonus

          // 1. Save UserAchievement record
          await tx.userAchievement.create({
            data: {
              userId,
              achievementId: achievement.id
            }
          })

          // 2. Credit balance if there is a bonus
          if (bonus > 0) {
            await tx.user.update({
              where: { id: userId },
              data: {
                balance: { increment: bonus },
                totalEarnings: { increment: bonus }
              }
            })

            // 3. Log transaction
            await tx.transaction.create({
              data: {
                userId,
                type: 'ACHIEVEMENT_BONUS',
                amount: bonus,
                balanceBefore,
                balanceAfter,
                description: `Bonus Pencapaian: ${achievement.name}`,
                refId: achievement.id
              }
            })
          }

          // 4. Create notification
          await tx.notification.create({
            data: {
              userId,
              title: `Pencapaian Baru Terbuka! ${achievement.icon || '🏆'}`,
              message: `Selamat! Anda menyelesaikan pencapaian "${achievement.name}" dan mendapatkan bonus $${(bonus / 1000).toFixed(2)}!`,
              type: 'achievement_unlocked'
            }
          })
        }
      } catch (err) {
        console.error(`Failed to check/award achievement ${achievement.id} for user ${userId}:`, err)
      }
    }
  } catch (err) {
    console.error(`Error in checkAndAwardAchievements:`, err)
  }
}
