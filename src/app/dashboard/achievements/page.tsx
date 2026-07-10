import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Trophy, CheckCircle2, Award } from "lucide-react"

export const metadata = { title: "Achievement - CuanFlix" }

export default async function AchievementsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const [achievements, userAchievements, user, referralCount, topupCount, withdrawCount] = await Promise.all([
    prisma.achievement.findMany({ where: { isActive: true } }),
    prisma.userAchievement.findMany({
      where: { userId: session.user.id },
      orderBy: { earnedAt: "desc" },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        totalTasksDone: true,
        totalTasksCreated: true,
      }
    }),
    prisma.user.count({
      where: {
        referredById: session.user.id,
        referralRewarded: true,
      }
    }),
    prisma.topup.count({
      where: {
        userId: session.user.id,
        status: "APPROVED",
      }
    }),
    prisma.withdrawal.count({
      where: {
        userId: session.user.id,
        status: "COMPLETED",
      }
    }),
  ])

  if (!user) redirect("/login")

  return (
    <>
      <div className="mb-6">
        <h1 className="text-lg font-extrabold text-slate-200 tracking-tight flex items-center gap-2">
          <Trophy size={24} className="text-slate-200" />
          <span>Pencapaian (Achievements)</span>
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Raih pencapaian spesial dan dapatkan bonus saldo instan ke dompet Anda!
        </p>
      </div>

      {achievements.length === 0 ? (
        <div className="bg-slate-900 border border-white/5 rounded-lg p-4 text-center text-slate-400 select-none">
          <p className="text-sm">Tidak ada achievement yang aktif saat ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((achievement) => {
            const userEarned = userAchievements.find((ua) => ua.achievementId === achievement.id)
            const isEarned = !!userEarned

            // Parse conditions to calculate progress
            let currentProgress = 0
            let targetValue = 1

            try {
              if (achievement.condition) {
                const cond = JSON.parse(achievement.condition)
                targetValue = cond.value || 1

                if (cond.type === "tasks_done") {
                  currentProgress = user.totalTasksDone
                } else if (cond.type === "tasks_created") {
                  currentProgress = user.totalTasksCreated
                } else if (cond.type === "referral_count") {
                  currentProgress = referralCount
                } else if (cond.type === "topup_count") {
                  currentProgress = topupCount
                } else if (cond.type === "withdraw_count") {
                  currentProgress = withdrawCount
                }
              }
            } catch (err) {
              console.error("Failed to parse achievement condition:", err)
            }

            const progressPct = Math.min((currentProgress / targetValue) * 100, 100)

            return (
              <div 
                key={achievement.id} 
                className={`bg-slate-900 border transition-all select-none rounded-lg p-4 flex flex-col gap-3 shadow-sm hover:shadow-md ${
                  isEarned ? 'border-[#059669] bg-emerald-500/100/100/100/100/100/100/[0.01]' : 'border-white/5'
                }`}
              >
                <div className="flex gap-4">
                  {/* Left: Icon Badge */}
                  <div className={`w-12 h-12 rounded-full border flex items-center justify-center shrink-0 ${
                    isEarned 
                      ? 'bg-emerald-500/100/100/100/100/100/10 border-[#059669] text-[#059669]' 
                      : 'bg-slate-900 border-white/5 text-[#9ca3af]'
                  }`}>
                    <Award size={24} />
                  </div>

                  {/* Right: Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2 mb-1 flex-wrap">
                      <h3 className={`text-xs font-bold truncate ${isEarned ? 'text-[#059669]' : 'text-slate-200'}`}>
                        {achievement.name}
                      </h3>
                      {isEarned && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[8.5px] font-extrabold bg-emerald-500/100/100/100/100/100/10 text-[#059669] border border-emerald-500/15">
                          <span>Tercapai</span>
                          <CheckCircle2 size={9} />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed mb-2">{achievement.description}</p>
                  </div>
                </div>

                {/* Progress bar and metadata section */}
                <div className="border-t border-white/5 pt-3 flex flex-col gap-2">
                  <div className="flex justify-between items-center text-[10px] text-slate-400">
                    <span className="font-extrabold text-slate-200">
                      Bonus: + {formatCurrency(achievement.bonusAmount)} Saldo
                    </span>
                    {isEarned ? (
                      userEarned.earnedAt && (
                        <span className="text-[#9ca3af] font-medium">
                          Tercapai: {formatDate(userEarned.earnedAt)}
                        </span>
                      )
                    ) : (
                      <span className="font-extrabold text-[#7c3aed]">
                        Progres: {currentProgress} / {targetValue}
                      </span>
                    )}
                  </div>

                  {/* Progress Bar visual indicator */}
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 w-full bg-slate-200/50 rounded-full overflow-hidden flex-1">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          isEarned ? 'bg-[#059669]' : 'bg-[#7c3aed]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      ></div>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 shrink-0">
                      {Math.round(progressPct)}%
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
