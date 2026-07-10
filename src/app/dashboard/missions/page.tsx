import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { formatCurrency } from "@/lib/utils"
import { Target, CheckCircle2, Crown, ArrowUpCircle, ArrowDownCircle, Coins, ChevronRight } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { WarningBanner } from "@/components/dashboard/WarningBanner"
import WelcomeBonusPopup from "@/components/dashboard/WelcomeBonusPopup"
import NotifRewardBanner from "@/components/dashboard/NotifRewardBanner"

export const metadata = { title: "Misi Harian - CuanFlix" }
export const dynamic = 'force-dynamic'

export default async function MissionsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [missions, userMissions, user, submissions, warnings] = await Promise.all([
    prisma.dailyMission.findMany({ where: { isActive: true } }),
    prisma.userMission.findMany({
      where: {
        userId: session.user.id,
        date: today,
      },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      include: { level: true, _count: { select: { referrals: true } } }
    }),
    prisma.taskSubmission.count({
      where: { workerId: session.user.id, status: 'APPROVED' }
    }),
    prisma.notification.findMany({
      where: {
        userId: session.user.id,
        type: 'WARNING',
        isRead: false
      },
      orderBy: { createdAt: 'desc' }
    })
  ])

  if (!user) redirect("/login")

  const serializedWarnings = warnings.map(w => ({
    id: w.id,
    title: w.title,
    message: w.message,
    createdAt: w.createdAt.toISOString()
  }))

  const formatCardNumber = (id: string) => {
    let cleanId = id.replace(/[^0-9]/g, '');
    if (cleanId.length < 12) {
      for (let i = 0; i < id.length; i++) {
        cleanId += String(id.charCodeAt(i) % 10);
      }
    }
    const segment1 = "4512";
    const segment2 = cleanId.slice(0, 4).padEnd(4, '0');
    const segment3 = cleanId.slice(4, 8).padEnd(4, '0');
    const segment4 = cleanId.slice(8, 12).padEnd(4, '0');
    return `${segment1} ${segment2} ${segment3} ${segment4}`;
  }
  const cardNumber = formatCardNumber(user.id);

  return (
    <>
      <WarningBanner initialWarnings={serializedWarnings} />
      <WelcomeBonusPopup />
      <NotifRewardBanner />

      {/* ── DESKTOP 2-COLUMN LAYOUT ── */}
      <div className="flex flex-col lg:flex-row gap-4 md:gap-4 items-start">
        
        {/* ══ MAIN COLUMN ══ */}
        <div className="flex-1 min-w-0 w-full">
          
          {/* TOP ROW */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-extrabold tracking-tight text-white text-2xl -tracking-[0.5px] flex items-center gap-2">
                Halo, {user.name.split(' ')[0]}
                {user.vipUntil && new Date(user.vipUntil) > new Date() && (
                  <span className="inline-flex items-center justify-center bg-amber-400 text-slate-950 p-1 px-1.5 rounded-full text-[9px] font-black tracking-widest gap-0.5 animate-pulse shadow-md shadow-amber-400/20" title="VIP Member">
                    <Crown size={10} className="fill-slate-950" />
                    VIP
                  </span>
                )}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/dashboard/my-tasks/create"
                    className="hidden md:flex items-center gap-2 no-underline px-4 py-2.5 rounded-lg font-bold text-[13px] transition-all bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5">
                + Pasang Tugas
              </Link>
            </div>
          </div>

          {/* WALLET HERO (Minimalist Premium Debit Card) */}
          <div className="bg-gradient-to-br from-black via-[#0d0d11] to-[#062419] text-white p-4 sm:p-4 rounded-lg shadow-xl border border-emerald-500/20 relative overflow-hidden flex flex-col justify-between aspect-[1.586] w-full max-w-[440px] mx-auto md:mx-0 hover:shadow-2xl hover:border-emerald-500/40 transition-all duration-300 group select-none mb-6">
            
            {/* Green glowing highlights */}
            <div className="absolute top-[-30px] right-[-30px] w-44 h-44 bg-emerald-500/100/100/100/100/100/100/20 rounded-full blur-[40px] pointer-events-none group-hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/100/25 transition-all duration-300" />
            <div className="absolute bottom-[-40px] left-[-20px] w-36 h-36 bg-emerald-600/10 rounded-full blur-[35px] pointer-events-none" />
            
            {/* BARIS ATAS: Brand & Level */}
            <div className="flex justify-between items-center relative z-10">
              <span className="text-sm font-black tracking-widest bg-gradient-to-r from-white via-slate-200 to-emerald-400 bg-clip-text text-transparent">CUANFLIX</span>
              <span className="text-[8px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-500/100/100/100/100/100/100/10 backdrop-blur-md border border-emerald-500/20 text-emerald-400">
                {user.level?.name || 'Pemula'}
              </span>
            </div>

            {/* BARIS TENGAH: Nominal Saldo Aktif */}
            <div className="relative z-10 mt-3">
              <p className="text-slate-400 text-[8px] font-bold uppercase tracking-[2px] pl-0.5">SALDO AKTIF</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-none mt-1 tracking-tight drop-shadow-sm">
                {formatCurrency(user.balance)}
              </h2>
            </div>

            {/* BARIS BAWAH: Nama & Lencana DEBIT */}
            <div className="flex justify-between items-end relative z-10 pt-2 gap-4">
              <div className="truncate flex-1">
                <p className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider truncate font-sans">{user.name}</p>
              </div>
              <div className="shrink-0 flex items-center gap-3">
                <span className="text-[7.5px] font-black text-slate-400 uppercase tracking-widest">{submissions} TUGAS</span>
                <div className="px-2 py-0.5 rounded bg-emerald-500/100/100/100/100/100/100/10 border border-emerald-500/20 text-emerald-400 font-mono text-[8px] font-black tracking-widest shadow-sm select-none">
                  DEBIT
                </div>
              </div>
            </div>

            {/* Quick Actions Buttons di bawah Kartu */}
            <div className="flex gap-2 relative z-10 mt-2 pt-2.5 border-t border-emerald-950/40">
              {user.role === 'ADMIN' ? (
                <Link 
                  href="/dashboard/wallet" 
                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500/100/100/100/100/100/10 hover:bg-emerald-600 text-white font-bold text-[11px] sm:text-xs py-1.5 px-3 rounded-lg transition-all shadow-md shadow-emerald-950/20 hover:shadow-lg no-underline border-none"
                >
                  <Coins size={12} className="shrink-0" />
                  <span>Cek Mutasi Saldo & Uang Masuk</span>
                </Link>
              ) : (
                <>
                  <Link 
                    href="/dashboard/topup" 
                    className="flex-1 flex items-center justify-center gap-1 bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 text-white font-bold text-[10px] sm:text-xs py-1.5 px-3 rounded-lg transition-all shadow-md shadow-emerald-950/20 hover:shadow-lg no-underline border-none"
                  >
                    <ArrowUpCircle size={12} className="shrink-0" />
                    <span>Top Up</span>
                  </Link>
                  <Link 
                    href="/dashboard/withdraw" 
                    className="flex-1 flex items-center justify-center gap-1 bg-white/10 hover:bg-slate-700/15 text-white font-bold text-[10px] sm:text-xs py-1.5 px-3 border border-white/5 rounded-lg transition-all no-underline"
                  >
                    <ArrowDownCircle size={12} className="shrink-0" />
                    <span>Tarik Dana</span>
                  </Link>
                  <Link 
                    href="/dashboard/wallet" 
                    className="flex items-center justify-center no-underline py-1.5 px-2.5 rounded-lg bg-white/5 text-white border border-white/5 hover:bg-slate-700/10 transition-colors"
                    title="Buka Detail Dompet"
                  >
                    <ChevronRight size={13} />
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* MODE TOGGLE */}
          <div className="flex gap-2 mb-6 p-1 rounded-lg bg-slate-900 shadow-sm border border-emerald-500/15">
            <Link href="/dashboard" className="flex-1 no-underline">
              <div className="py-1.5 text-center text-[11.5px] font-bold text-slate-500 hover:text-emerald-400 transition-colors rounded-lg">Cari Uang</div>
            </Link>
            <Link href="/dashboard/my-tasks/create" className="flex-1 no-underline">
              <div className="py-1.5 text-center text-[11.5px] font-bold text-slate-500 hover:text-emerald-400 transition-colors rounded-lg">Pasang Tugas</div>
            </Link>
            <div className="flex-1 py-1.5 text-center text-[11.5px] font-bold rounded-lg select-none bg-emerald-500/100/100/100/100/100/100 text-white shadow-sm">
              Misi Harian
            </div>
          </div>

          {/* SECTION HEADER */}
          <div className="mb-5 mt-2">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Target size={18} className="text-emerald-400 animate-pulse" />
              <span>Misi Harian</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Selesaikan misi harian di bawah sebelum hari berakhir untuk klaim bonus saldo & XP tambahan!</p>
          </div>

          {/* MISSIONS LIST */}
          {missions.length === 0 ? (
            <div className="bg-emerald-500/100/100/100/100/100/100/10 border border-emerald-500/25 rounded-lg p-4 text-center text-white text-xs shadow-sm">
              Tidak ada misi harian yang aktif saat ini.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {missions.map((mission) => {
                const userMission = userMissions.find((m) => m.missionId === mission.id)
                const progress = userMission?.progress || 0
                const isCompleted = userMission?.isCompleted || false
                const progressPct = Math.min((progress / mission.targetValue) * 100, 100)

                return (
                  <div 
                    key={mission.id} 
                    className={cn(
                      "border rounded-lg p-3 sm:p-4 transition-all shadow-sm",
                      isCompleted 
                        ? "border-emerald-500 bg-emerald-500/100/100/100/100/100/100/15" 
                        : "border-emerald-500/20 bg-emerald-500/100/100/100/100/100/100/10 hover:border-emerald-500/40 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/100/15"
                    )}
                  >
                    <div className="flex justify-between items-start gap-4 mb-2.5">
                      <div>
                        <h4 className={cn("text-xs font-bold", isCompleted ? "text-emerald-300" : "text-white")}>
                          {mission.title}
                        </h4>
                        <p className="text-[9.5px] sm:text-[10px] text-emerald-400/80 font-semibold mt-0.5 leading-normal">{mission.description}</p>
                      </div>
                      <div className="text-right shrink-0 flex flex-col gap-0.5 text-[9.5px] sm:text-[10px] font-extrabold">
                        <span className="text-emerald-400">+{formatCurrency(Number(mission.bonusAmount))}</span>
                        <span className="text-violet-400">+{mission.bonusXp} XP</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-full bg-emerald-600/10 rounded-full overflow-hidden flex-1 border border-emerald-500/5">
                        <div 
                          className="h-full rounded-full transition-all duration-300 bg-emerald-500/100/100/100/100/100/100"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className={cn("text-[9.5px] sm:text-[10px] font-extrabold flex items-center gap-0.5 shrink-0", isCompleted ? "text-emerald-400" : "text-emerald-400/80")}>
                        <span>{progress}/{mission.targetValue}</span>
                        {isCompleted && <CheckCircle2 size={10} className="text-emerald-500 shrink-0" />}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

        </div>{/* end MAIN COLUMN */}

        {/* ══ RIGHT PANEL — desktop only ══ */}
        <div className="hidden lg:flex flex-col gap-4 shrink-0 w-[280px]">
          {/* User Stats Card */}
          <div className="p-4 md:p-4 flex flex-col gap-4 bg-emerald-500/100/100/100/100/100/100/10 rounded-lg border border-emerald-500/25 shadow-sm w-full">
            <h3 className="font-extrabold text-[13px] text-white mb-1">Statistik Akun</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Tugas Selesai', value: submissions },
                { label: 'Referral',      value: user._count.referrals },
                { label: 'Level',         value: user.level?.name || 'Pemula' },
                { label: 'Status',        value: 'Aktif' },
              ].map((stat, i) => (
                <div key={i} className="p-2.5 text-center bg-transparent border-none">
                  <div className="font-black text-sm sm:text-base text-emerald-400">{stat.value}</div>
                  <div className="text-[9.5px] sm:text-[10px] font-bold text-emerald-400 mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>{/* end RIGHT PANEL */}

      </div>{/* end DESKTOP 2-COLUMN LAYOUT */}
    </>
  )
}
