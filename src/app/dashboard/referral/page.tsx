import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { formatDate, formatCurrency } from "@/lib/utils"
import { ReferralCard } from "@/components/referral/ReferralCard"
import { Users, Sparkles, UserCheck, HelpCircle, ShieldAlert } from "lucide-react"

export const metadata = { title: "Referral - CuanFlix" }

export default async function ReferralPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      referrals: {
        select: {
          id: true,
          name: true,
          createdAt: true,
          totalTasksDone: true,
          referralRewarded: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  })

  if (!user) redirect("/login")

  // Fetch current system settings for referral requirements
  const minTasksSetting = await prisma.systemSetting.findUnique({
    where: { key: 'REFERRAL_MIN_TASKS' }
  })
  const minTasks = minTasksSetting ? parseInt(minTasksSetting.value, 10) : 5

  const rewardSetting = await prisma.systemSetting.findUnique({
    where: { key: 'REFERRAL_REWARD_AMOUNT' }
  })
  const rewardAmount = rewardSetting ? parseFloat(rewardSetting.value) : 5000

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

  return (
    <>
      <div className="mb-6">
        <h1 className="text-lg font-extrabold text-slate-200 tracking-tight flex items-center gap-2 select-none">
          <Users size={24} className="text-slate-200" />
          <span>Program Referral</span>
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Undang teman Anda ke CuanFlix dan dapatkan bonus saldo referral serta 10% komisi dari setiap tugas mereka!
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {/* Help Banner Rule Details */}
        <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg p-4 flex gap-3 text-emerald-300 select-none">
          <HelpCircle size={20} className="shrink-0 text-[#059669] mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-[#047857]">Aturan Hadiah Referral Baru</h4>
            <p className="text-[11.5px] text-[#065f46] mt-1 leading-relaxed">
              Untuk mencegah penyalahgunaan, bonus referral sebesar <span className="font-extrabold">{formatCurrency(rewardAmount)}</span> akan dikreditkan ke saldo Anda setelah teman yang diundang (referee) aktif menyelesaikan minimal <span className="font-extrabold">{minTasks} tugas</span> yang disetujui oleh advertiser.
            </p>
          </div>
        </div>

        {/* Copy Card Component */}
        <ReferralCard code={user.referralCode} appUrl={appUrl} />

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 select-none">
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Total Teman Diundang</p>
              <p className="text-2xl font-black text-[#7c3aed]">{user.referrals.length} Orang</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-violet-500/100/100/100/100/100/10 text-[#7c3aed] border border-violet-100/30 flex items-center justify-center">
              <Users size={20} />
            </div>
          </div>
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Komisi Tugas Tambahan</p>
              <p className="text-2xl font-black text-[#059669]">10% per Tugas</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/10 text-[#059669] border border-emerald-500/15 flex items-center justify-center">
              <Sparkles size={20} />
            </div>
          </div>
        </div>

        {/* List of Referrals */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm select-none">
          <h3 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider mb-4">
            Status Keaktifan Teman ({user.referrals.length})
          </h3>

          {user.referrals.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8 font-medium">
              Belum ada teman yang bergabung menggunakan kode Anda. Bagikan kode Anda sekarang!
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {user.referrals.map((ref) => {
                const progressPct = Math.min((ref.totalTasksDone / minTasks) * 100, 100)
                
                return (
                  <div key={ref.id} className="flex flex-col gap-3 p-4 bg-slate-900 border border-emerald-500/15 rounded-lg transition-all hover:shadow-sm">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-slate-900 border border-emerald-500/15 rounded-lg flex items-center justify-center text-slate-200">
                          <UserCheck size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-200">{ref.name}</p>
                          <p className="text-[10px] text-slate-400 font-medium">Joined: {formatDate(ref.createdAt)}</p>
                        </div>
                      </div>
                      
                      {ref.referralRewarded ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500/100/100/100/100/100/10 text-[#059669] border border-emerald-500/15">
                          Bonus Cair 🎉
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-500/100/100/100/100/100/10 text-[#d97706] border border-amber-500/20/30">
                          Progres: {ref.totalTasksDone} / {minTasks} Tugas
                        </span>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-full bg-slate-200/50 rounded-full overflow-hidden flex-1">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            ref.referralRewarded ? 'bg-[#059669]' : 'bg-[#d97706]'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        ></div>
                      </div>
                      <span className="text-[10px] font-extrabold text-slate-400 shrink-0">
                        {Math.round(progressPct)}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
