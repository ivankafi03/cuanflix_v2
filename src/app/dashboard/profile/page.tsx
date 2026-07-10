import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { formatCurrency, formatDate, getWorkerRepLabel, getAdvertiserRepLabel } from "@/lib/utils"
import { LogoutButton } from "@/components/auth/LogoutButton"
import { Wallet, ShieldCheck, BarChart3, Trophy, Users, Briefcase } from "lucide-react"
import { ProfileForm } from "@/components/profile/ProfileForm"
import Link from "next/link"
import { cn } from "@/lib/utils"

export const metadata = { title: "Profil Saya - CuanFlix" }

export default async function ProfilePage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      level: true,
      userAchievements: {
        include: { achievement: true },
        orderBy: { earnedAt: "desc" },
        take: 5,
      },
      _count: {
        select: {
          referrals: true,
          submissions: true,
          tasksCreated: true,
        },
      },
    },
  })

  if (!user) redirect("/login")

  // If admin, load platform statistics
  let adminStats: any = null
  if (user.role === 'ADMIN') {
    const [userCount, activeTaskCount, pendingAppeals, pendingTopups, pendingWithdrawals, totalRevenue] = await Promise.all([
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.task.count({ where: { status: 'ACTIVE', remainingSlots: { gt: 0 }, deadline: { gt: new Date() } } }),
      prisma.appeal.count({ where: { resolvedAt: null } }),
      prisma.topup.count({ where: { status: 'PENDING' } }),
      prisma.withdrawal.count({ where: { status: 'PENDING' } }),
      prisma.task.aggregate({ _sum: { platformFee: true } }),
    ])
    adminStats = {
      userCount,
      activeTaskCount,
      pendingAppeals,
      pendingTopups,
      pendingWithdrawals,
      platformFeeRevenue: Number(totalRevenue._sum.platformFee || 0),
    }
  }

  // Find next level (for members only)
  const levels = await prisma.level.findMany({
    orderBy: { minTasks: "asc" },
  })

  const currentLevelIndex = levels.findIndex((l) => l.id === user.levelId)
  const nextLevel = currentLevelIndex !== -1 && currentLevelIndex + 1 < levels.length
    ? levels[currentLevelIndex + 1]
    : null

  const tasksForNextLevel = nextLevel ? nextLevel.minTasks : 0
  const tasksProgressPct = nextLevel
    ? Math.min((user.totalTasksDone / tasksForNextLevel) * 100, 100)
    : 100

  return (
    <div className="profile-page-container">
      <div className="mb-6">
        <h1 className="text-lg font-extrabold text-white tracking-tight">Profil Saya</h1>
        <p className="text-sm text-slate-400 mt-1">
          {user.role === 'ADMIN' 
            ? 'Informasi akun administrator dan ringkasan metrik platform Anda.' 
            : 'Informasi akun, reputasi, level, dan statistik pengerjaan Anda.'
          }
        </p>
      </div>

      <div className="flex flex-col gap-1.5 md:gap-4">
        {/* User Card & Editor */}
        <ProfileForm initialUser={JSON.parse(JSON.stringify(user))} />

        {/* Level Up Progress (Members only) */}
        {user.role !== 'ADMIN' && nextLevel && (
          <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3 flex-wrap gap-2 select-none">
              <span className="text-xs font-bold text-slate-400">
                Progress ke Level Berikutnya: <strong className="text-amber-500">{nextLevel.name}</strong>
              </span>
              <span className="text-xs text-slate-400 font-bold">
                {user.totalTasksDone} / {tasksForNextLevel} Tugas Selesai
              </span>
            </div>
            <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
              <div className="h-full bg-[#059669] rounded-full" style={{ width: `${tasksProgressPct}%` }}></div>
            </div>
            <p className="text-[11px] text-[#9ca3af] mt-3 select-none">
              Kerjakan {tasksForNextLevel - user.totalTasksDone} tugas lagi untuk naik level and dapatkan bonus saldo {formatCurrency(nextLevel.bonus)}!
            </p>
          </div>
        )}

        {/* Stats Grid */}
        {user.role === 'ADMIN' && adminStats ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-1.5 md:gap-4">
            {/* Metrik Platform */}
            <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
              <h3 className="text-xs font-extrabold mb-4 text-slate-100 flex items-center gap-2 uppercase tracking-wider select-none">
                <Users size={16} className="text-[#059669]" />
                <span>Metrik Platform</span>
              </h3>
              <div className="flex flex-col gap-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Total Member:</span>
                  <span className="font-extrabold text-slate-200">{adminStats.userCount} Orang</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Tugas Aktif Platform:</span>
                  <span className="font-extrabold text-slate-200">{adminStats.activeTaskCount} Tugas</span>
                </div>
                <div className="flex justify-between items-center border-t border-white/5 pt-2">
                  <span className="text-slate-400">Pendapatan Platform:</span>
                  <span className="font-extrabold text-[#059669]">{formatCurrency(adminStats.platformFeeRevenue)}</span>
                </div>
              </div>
            </div>

            {/* Pekerjaan Tertunda */}
            <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
              <h3 className="text-xs font-extrabold mb-4 text-slate-100 flex items-center gap-2 uppercase tracking-wider select-none">
                <ShieldCheck size={16} className="text-[#059669]" />
                <span>Pekerjaan Tertunda</span>
              </h3>
              <div className="flex flex-col gap-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Banding Pending:</span>
                  <span className="font-extrabold text-[#ef4444]">{adminStats.pendingAppeals} Kasus</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Topup Pending:</span>
                  <span className="font-extrabold text-[#f59e0b]">{adminStats.pendingTopups} Transaksi</span>
                </div>
                <div className="flex justify-between items-center border-t border-white/5 pt-2">
                  <span className="text-slate-400">Withdrawal Pending:</span>
                  <span className="font-extrabold text-[#f59e0b]">{adminStats.pendingWithdrawals} Transaksi</span>
                </div>
              </div>
            </div>

            {/* Akses Cepat Admin */}
            <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm flex flex-col justify-center gap-4">
              <h3 className="text-xs font-extrabold text-slate-100 flex items-center gap-2 uppercase tracking-wider select-none">
                <Briefcase size={16} className="text-[#059669]" />
                <span>Akses Cepat Admin</span>
              </h3>
              <div className="flex flex-col gap-2.5 text-xs">
                <Link href="/admin" className="text-[#059669] hover:underline font-bold no-underline">
                  Buka Dashboard Utama Admin &rarr;
                </Link>
                <Link href="/admin/queue-manager" className="text-[#059669] hover:underline font-bold no-underline">
                  Moderasi Verifikasi Tugas &rarr;
                </Link>
                <Link href="/admin/ticket-resolution" className="text-[#059669] hover:underline font-bold no-underline">
                  Moderasi Banding &rarr;
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-1.5 md:gap-4">
            {/* Reputasi */}
            <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
              <h3 className="text-xs font-extrabold mb-4 text-slate-100 flex items-center gap-2 uppercase tracking-wider select-none">
                <ShieldCheck size={16} className="text-[#059669]" />
                <span>Skor Reputasi</span>
              </h3>
              <div className="flex flex-col gap-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Pekerja:</span>
                  <span className="font-extrabold text-emerald-400">{getWorkerRepLabel(user.workerRep)} ({user.workerRep})</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Pengiklan:</span>
                  <span className="font-extrabold text-emerald-400">{getAdvertiserRepLabel(user.advertiserRep)} ({user.advertiserRep})</span>
                </div>
              </div>
            </div>

            {/* Keuangan */}
            <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
              <h3 className="text-xs font-extrabold mb-4 text-slate-100 flex items-center gap-2 uppercase tracking-wider select-none">
                <Wallet size={16} className="text-[#059669]" />
                <span>Informasi Saldo</span>
              </h3>
              <div className="flex flex-col gap-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Saldo Utama:</span>
                  <span className="font-extrabold text-slate-200">{formatCurrency(user.balance)}</span>
                </div>
                <div className="flex justify-between items-center border-t border-white/5 pt-2">
                  <span className="text-slate-400">Total Dihasilkan:</span>
                  <span className="font-extrabold text-[#059669]">{formatCurrency(user.totalEarnings)}</span>
                </div>
              </div>
            </div>

            {/* Aktivitas */}
            <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
              <h3 className="text-xs font-extrabold mb-4 text-slate-100 flex items-center gap-2 uppercase tracking-wider select-none">
                <BarChart3 size={16} className="text-[#059669]" />
                <span>Aktivitas</span>
              </h3>
              <div className="flex flex-col gap-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Tugas Selesai:</span>
                  <span className="font-extrabold text-slate-200">{user.totalTasksDone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Tugas Dibuat:</span>
                  <span className="font-extrabold text-slate-200">{user.totalTasksCreated}</span>
                </div>
                <div className="flex justify-between items-center border-t border-white/5 pt-2">
                  <span className="text-slate-400">Undang Teman:</span>
                  <span className="font-extrabold text-[#059669]">{user._count.referrals}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Achievements (Members only) */}
        {user.role !== 'ADMIN' && user.userAchievements.length > 0 && (
          <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
            <h3 className="text-sm font-extrabold mb-4 text-slate-100 uppercase tracking-wider select-none">Achievement Terbaru</h3>
            <div className="flex flex-col gap-3">
              {user.userAchievements.map((ua) => (
                <div key={ua.id} className="flex items-center gap-3 p-3 bg-slate-955/40 border border-white/5 rounded-md select-none">
                  <span className="flex items-center justify-center w-8 h-8 bg-emerald-500/100/10 rounded-full text-emerald-450 border border-emerald-500/10">
                    <Trophy size={16} />
                  </span>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-amber-500">{ua.achievement.name}</p>
                    <p className="text-[10px] text-slate-400">{ua.achievement.description}</p>
                  </div>
                  <span className="text-[10px] text-slate-500">{formatDate(ua.earnedAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Logout Button Card Wrapper */}
        <div className="bg-slate-900 border border-white/5 rounded-t-none rounded-b-md md:rounded-md p-4 flex justify-end shadow-sm">
          <LogoutButton />
        </div>
      </div>
    </div>
  )
}
