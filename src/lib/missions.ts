import { prisma } from "@/lib/prisma"

export async function updateDailyMissionProgress(userId: string, missionType: string, txClient?: any) {
  const client = txClient || prisma
  
  // 1. Get all active missions of this type
  const activeMissions = await client.dailyMission.findMany({
    where: { isActive: true, missionType }
  })
  
  if (activeMissions.length === 0) return
  
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  for (const mission of activeMissions) {
    // 2. Upsert user mission progress
    const userMission = await client.userMission.upsert({
      where: {
        userId_missionId_date: {
          userId,
          missionId: mission.id,
          date: today,
        }
      },
      update: {
        progress: { increment: 1 }
      },
      create: {
        userId,
        missionId: mission.id,
        progress: 1,
        date: today,
      }
    })
    
    // 3. Check if completed
    // Since upsert returns the updated record AFTER the update has run,
    // progress is already incremented.
    if (userMission.progress >= mission.targetValue && !userMission.isCompleted) {
      // Complete the mission
      await client.userMission.update({
        where: { id: userMission.id },
        data: {
          isCompleted: true,
          completedAt: new Date()
        }
      })
      
      // Get current user balance to record transaction before/after correctly
      const user = await client.user.findUnique({
        where: { id: userId }
      })
      
      if (!user) continue
      
      const balanceBefore = Number(user.balance)
      const bonus = Number(mission.bonusAmount)
      const balanceAfter = balanceBefore + bonus
      
      // Add balance and XP to user
      await client.user.update({
        where: { id: userId },
        data: {
          balance: { increment: bonus },
          xp: { increment: mission.bonusXp }
        }
      })
      
      // Create transaction record
      await client.transaction.create({
        data: {
          userId,
          type: 'DAILY_MISSION_BONUS',
          amount: bonus,
          balanceBefore,
          balanceAfter,
          description: `Bonus Misi Harian: ${mission.title}`,
          refId: mission.id
        }
      })
      
      // Create notification
      await client.notification.create({
        data: {
          userId,
          title: 'Misi Harian Selesai! ',
          message: `Anda menyelesaikan misi "${mission.title}" dan mendapatkan bonus ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(bonus)}!`,
          type: 'mission_completed'
        }
      })
    }
  }
}
