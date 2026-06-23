import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ChevronRight, ArrowDownCircle, ArrowUpCircle, Users, Play, Star, Smartphone, Share2, ClipboardList, Globe, MoreHorizontal, Coins, Target, Trophy, Users2, CheckSquare, FolderKanban, CheckCircle2, Clock, ShoppingBag, Building, Sparkles, Gamepad2, Crown, Layers, Send } from "lucide-react"
import { formatCurrency, getTaskCategoryLabel, getTaskCategoryIcon } from "@/lib/utils"
import { IconNotif, categoryAbbr } from "@/components/icons/CuanIcons"
import { cn } from "@/lib/utils"
import { updateDailyMissionProgress } from "@/lib/missions"
import { WarningBanner } from "@/components/dashboard/WarningBanner"
import WelcomeBonusPopup from "@/components/dashboard/WelcomeBonusPopup"
import NotifRewardBanner from "@/components/dashboard/NotifRewardBanner"

export const metadata = { title: 'Dashboard - CuanFlix' }
export const dynamic = 'force-dynamic'

const categoryGradientMap: Record<string, string> = {
  FOLLOW_INSTAGRAM: 'from-rose-500 to-pink-500',
  FOLLOW_TIKTOK:    'from-zinc-800 to-zinc-600',
  SUBSCRIBE_YOUTUBE:'from-red-600 to-red-400',
  LIKE_POST:        'from-emerald-600 to-emerald-400',
  SHARE_LINK:       'from-emerald-500 to-teal-400',
  VISIT_WEBSITE:    'from-cyan-600 to-cyan-400',
  JOIN_TELEGRAM:    'from-blue-600 to-blue-400',
  JOIN_WHATSAPP:    'from-green-600 to-green-400',
  INSTALL_APP:      'from-violet-600 to-violet-400',
  SURVEY:           'from-amber-600 to-amber-400',
  WATCH_VIDEO:      'from-pink-600 to-pink-400',
}

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  // Auto-trigger daily login mission
  await updateDailyMissionProgress(session.user.id, 'login')

  const today = new Date()
  today.setHours(0,0,0,0)

  const [user, tasks, submissions, missions, userMissions, warnings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      include: { level: true, _count: { select: { referrals: true } } }
    }),
    prisma.task.findMany({
      where: { 
        status: 'ACTIVE',
        remainingSlots: { gt: 0 },
        deadline: { gt: new Date() }
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: { creator: { select: { name: true, avatar: true } } }
    }),
    prisma.taskSubmission.count({
      where: { workerId: session.user.id, status: 'APPROVED' }
    }),
    prisma.dailyMission.findMany({ where: { isActive: true } }),
    prisma.userMission.findMany({
      where: {
        userId: session.user.id,
        date: today,
      }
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

  if (!user) redirect('/login')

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

  const categories = [
    { label: 'Game Zone',     Icon: Gamepad2, href: '/dashboard/game', isHot: true },
    { label: 'Quantum Vault Collector', Icon: Layers, href: '/dashboard/game/quantum-vault' },
    { label: 'Sosial Media',  Icon: Share2, href: '/dashboard/tasks?category=FOLLOW_INSTAGRAM' },
    { label: 'Tonton Video',  Icon: Play, href: '/dashboard/watch-video' },
    { label: 'Marketplace',   Icon: ShoppingBag, href: '/dashboard/marketplace' },
    { label: 'Aplikasi',      Icon: Smartphone, href: '/dashboard/tasks?category=INSTALL_APP' },
    { label: 'Share Link',    Icon: Send, href: '/dashboard/referral' },
    { label: 'Lainnya',       Icon: MoreHorizontal, href: '/dashboard/jobs' },
  ]

  return (
    <>
      <WarningBanner initialWarnings={serializedWarnings} />
      <WelcomeBonusPopup />
      <NotifRewardBanner />

      {/* ── DESKTOP 2-COLUMN LAYOUT ── */}
      <div className="flex flex-col lg:flex-row gap-6 md:gap-8 items-start">

        {/* ══ MAIN COLUMN ══ */}
        <div className="flex-1 min-w-0 w-full">

          {/* TOP ROW */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-extrabold tracking-tight text-emerald-950 text-2xl -tracking-[0.5px] flex items-center gap-2">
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
                    className="hidden md:flex items-center gap-2 no-underline px-4 py-2.5 rounded-xl font-bold text-[13px] transition-all bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5">
                + Pasang Tugas
              </Link>
            </div>
          </div>
          {/* WALLET HERO (Minimalist Premium Debit Card) */}
          <div className="bg-gradient-to-br from-black via-[#0d0d11] to-[#062419] text-white p-5 sm:p-6 rounded-3xl shadow-xl border border-emerald-500/20 relative overflow-hidden flex flex-col justify-between aspect-[1.586] w-full max-w-[440px] mx-auto md:mx-0 hover:shadow-2xl hover:border-emerald-500/40 transition-all duration-300 group select-none mb-6">
            
            {/* Green glowing highlights */}
            <div className="absolute top-[-30px] right-[-30px] w-44 h-44 bg-emerald-500/20 rounded-full blur-[40px] pointer-events-none group-hover:bg-emerald-500/25 transition-all duration-300" />
            <div className="absolute bottom-[-40px] left-[-20px] w-36 h-36 bg-emerald-600/10 rounded-full blur-[35px] pointer-events-none" />
            
            {/* BARIS ATAS: Brand & Level */}
            <div className="flex justify-between items-center relative z-10">
              <span className="text-sm font-black tracking-widest bg-gradient-to-r from-white via-slate-200 to-emerald-400 bg-clip-text text-transparent">CUANFLIX</span>
              <span className="text-[8px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 text-emerald-400">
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
                <div className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[8px] font-black tracking-widest shadow-sm select-none">
                  DEBIT
                </div>
              </div>
            </div>

            {/* Quick Actions Buttons di bawah Kartu */}
            <div className="flex gap-2 relative z-10 mt-2 pt-2.5 border-t border-emerald-950/40">
              {user.role === 'ADMIN' ? (
                <Link 
                  href="/dashboard/wallet" 
                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[11px] sm:text-xs py-1.5 px-3 rounded-lg transition-all shadow-md shadow-emerald-950/20 hover:shadow-lg no-underline border-none"
                >
                  <Coins size={12} className="shrink-0" />
                  <span>Cek Mutasi Saldo & Uang Masuk</span>
                </Link>
              ) : (
                <>
                  <Link 
                    href="/dashboard/topup" 
                    className="flex-1 flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] sm:text-xs py-1.5 px-3 rounded-lg transition-all shadow-md shadow-emerald-950/20 hover:shadow-lg no-underline border-none"
                  >
                    <ArrowUpCircle size={12} className="shrink-0" />
                    <span>Top Up</span>
                  </Link>
                  <Link 
                    href="/dashboard/withdraw" 
                    className="flex-1 flex items-center justify-center gap-1 bg-white/10 hover:bg-white/15 text-white font-bold text-[10px] sm:text-xs py-1.5 px-3 border border-white/10 rounded-lg transition-all no-underline"
                  >
                    <ArrowDownCircle size={12} className="shrink-0" />
                    <span>Tarik Dana</span>
                  </Link>
                  <Link 
                    href="/dashboard/wallet" 
                    className="flex items-center justify-center no-underline py-1.5 px-2.5 rounded-lg bg-white/5 text-white border border-white/10 hover:bg-white/10 transition-colors"
                    title="Buka Detail Dompet"
                  >
                    <ChevronRight size={13} />
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* MODE TOGGLE */}
          <div className="flex gap-2 mb-6 p-1 rounded-xl bg-[#f8fafc] shadow-sm border border-emerald-100/30">
            <div className="flex-1 py-1.5 text-center text-[11.5px] font-bold rounded-lg select-none bg-emerald-500 text-white shadow-sm">
              Cari Uang
            </div>
            <Link href="/dashboard/my-tasks/create" className="flex-1 no-underline">
              <div className="py-1.5 text-center text-[11.5px] font-bold text-gray-400 hover:text-emerald-600 transition-colors rounded-lg">Pasang Tugas</div>
            </Link>
            <Link href="/dashboard/missions" className="flex-1 no-underline">
              <div className="py-1.5 text-center text-[11.5px] font-bold text-gray-400 hover:text-emerald-600 transition-colors rounded-lg">Misi Harian</div>
            </Link>
          </div>

          {/* CATEGORY GRID — 4 col mobile, 8 col desktop */}
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3 sm:gap-4 mb-6">
            {categories.map((cat, i) => {
              const Icon = cat.Icon
              const isHot = (cat as any).isHot
              const isGold = cat.label === 'Quantum Vault Collector'
              const isSpecial = isHot || isGold

              return (
                <Link key={i} href={cat.href} className="no-underline flex flex-col items-center gap-1.5 group relative">
                  {isHot && (
                    <span className="absolute -top-1 px-1 py-0.2 text-[6px] font-black uppercase tracking-wider bg-emerald-500 text-white rounded-md shadow-md shadow-emerald-500/30 animate-pulse z-[2]">
                      Hot
                    </span>
                  )}
                  {isGold && (
                    <span className="absolute -top-1 px-1 py-0.2 text-[6px] font-black uppercase tracking-wider bg-emerald-500 text-white rounded-md shadow-md shadow-emerald-500/30 animate-pulse z-[2]">
                      Hot
                    </span>
                  )}
                  <div className={cn(
                    "w-10 h-10 flex items-center justify-center transition-all duration-300 group-hover:scale-110",
                    isHot ? "bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600 rounded-xl shadow-md shadow-emerald-500/20 text-white" : "",
                    isGold ? "bg-gradient-to-br from-teal-400 via-emerald-500 to-cyan-600 rounded-xl shadow-md shadow-teal-500/20 text-white" : "",
                    (!isSpecial) ? "" : ""
                  )}>
                    <Icon 
                      size={isSpecial ? 20 : 26} 
                      className={cn(
                        isSpecial ? "text-white" : "text-emerald-600 group-hover:text-emerald-700 transition-colors"
                      )} 
                      strokeWidth={isSpecial ? 2 : 1.8} 
                    />
                  </div>
                  <span className={cn(
                    "text-[9px] font-bold text-center leading-tight transition-colors",
                    isHot ? "text-emerald-600 font-extrabold group-hover:text-emerald-700" : "",
                    isGold ? "text-teal-600 font-extrabold group-hover:text-teal-700" : "",
                    (!isSpecial) ? "text-gray-500 group-hover:text-emerald-700" : ""
                  )}>
                    {cat.label}
                  </span>
                </Link>
              )
            })}
          </div>

          {/* AD SLOT */}
          <div className="ad-banner-container">
            <div className="ad-banner-slot" id="adsterra-banner" />
          </div>

          {/* SECTION HEADER */}
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-extrabold text-emerald-950">Tugas Terbaru</h2>
              <p className="text-xs text-gray-500 mt-0.5">{tasks.length} tugas aktif tersedia</p>
            </div>
            <Link href="/dashboard/tasks" className="no-underline flex items-center gap-0.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors">
              Lihat Semua <ChevronRight size={13} />
            </Link>
          </div>

          {/* TASK CARDS — Landscape on mobile, 3 col on desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 md:gap-6">
            {tasks.length === 0 ? (
              <div className="col-span-full py-12 text-center text-[13px] text-gray-500 bg-[#f8fafc] rounded-lg shadow-sm border border-emerald-100/40">
                Belum ada tugas aktif.
              </div>
            ) : tasks.map(task => {
              const filled = task.totalSlots - task.remainingSlots
              const isExpired = new Date(task.deadline) < new Date()
              const isFull = task.remainingSlots <= 0
              const isClosed = isExpired || isFull
              return (
                <Link key={task.id} href={`/dashboard/tasks/${task.id}`} className="no-underline flex flex-col h-full group">
                  <div className={`bg-batik flex flex-row sm:flex-col flex-1 bg-[#f8fafc] rounded-lg shadow-sm border transition-all duration-300 overflow-hidden ${
                    isClosed
                      ? 'border-gray-200 opacity-60'
                      : 'border-emerald-100/40 hover:border-emerald-200/60 hover:shadow-lg group-hover:-translate-y-1'
                  }`}>
                    <div className={cn("bg-batik-banner w-28 sm:w-full aspect-auto sm:aspect-square flex items-center justify-center rounded-none overflow-hidden relative shrink-0", !task.imageUrl ? cn("bg-gradient-to-br", categoryGradientMap[task.category] || 'from-emerald-500 to-emerald-600') : "bg-gray-100")}>
                      {task.imageUrl ? (
                        <img src={task.imageUrl} alt={task.title} className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <div className="absolute -top-8 -right-8 w-28 h-28 bg-white/15 rounded-full blur-md pointer-events-none" />
                          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-black/10 rounded-full blur-md pointer-events-none" />
                          <span className="text-white/25 font-black text-2xl sm:text-4xl tracking-widest select-none z-0">
                            {categoryAbbr[task.category] || 'CF'}
                          </span>
                        </>
                      )}

                      {/* CLOSED OVERLAY */}
                      {isClosed && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
                          <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                            isFull
                              ? 'bg-red-500/90 text-white border-red-400'
                              : 'bg-gray-700/90 text-gray-100 border-gray-500'
                          }`}>
                            {isFull ? '🔴 Slot Penuh' : '⏰ Kadaluarsa'}
                          </span>
                        </div>
                      )}

                      <div className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/20 backdrop-blur-sm flex items-center justify-center text-[9px] font-bold text-white border border-white/20 shadow-sm z-10">
                        {task.creator?.name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div className="absolute top-1.5 left-1.5 text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-black/40 text-white backdrop-blur-[3px] border border-white/10 z-10">
                        {getTaskCategoryLabel(task.category)}
                      </div>
                    </div>
                    <div className="p-3 sm:p-4 flex flex-col flex-1 min-w-0 justify-between shrink-0">
                      <div>
                        <p className="text-[11.5px] sm:text-[12.5px] font-bold text-emerald-950 leading-snug mb-1 line-clamp-2">
                          {task.title}
                        </p>
                        <div className={`font-extrabold text-[12.5px] sm:text-[13.5px] ${isClosed ? 'text-gray-400 line-through' : 'text-emerald-600'}`}>
                          {formatCurrency(Number(task.pricePerWorker))}
                        </div>
                      </div>
                      <div className="flex justify-between items-center mt-2.5 pt-2.5 border-t border-emerald-100/40">
                        <span className="text-[9px] sm:text-[10px] font-bold text-gray-400">{filled}/{task.totalSlots} slot</span>
                        <span className={`text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-full border ${
                          isFull
                            ? 'bg-red-50 text-red-500 border-red-100'
                            : isExpired
                            ? 'bg-gray-50 text-gray-400 border-gray-200'
                            : 'bg-emerald-50 text-emerald-600 border-emerald-100/30'
                        }`}>
                          {isFull ? 'Slot Penuh' : isExpired ? 'Kadaluarsa' : 'AKTIF'}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* MISI HARIAN LIVE WIDGET */}
          <div className="mt-8 select-none">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-emerald-950 flex items-center gap-2">
                  <Target size={18} className="text-emerald-600" />
                  <span>Misi Harian</span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Selesaikan misi harian sebelum hari berakhir untuk klaim bonus saldo!</p>
              </div>
            </div>

            {missions.length === 0 ? (
              <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-8 text-center text-emerald-950 text-xs shadow-sm">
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
                        "border rounded-2xl p-3 sm:p-4 transition-all shadow-sm",
                        isCompleted 
                          ? "border-emerald-500 bg-emerald-500/15" 
                          : "border-emerald-500/20 bg-emerald-500/10 hover:border-emerald-500/40 hover:bg-emerald-500/15"
                      )}
                    >
                      <div className="flex justify-between items-start gap-4 mb-2.5">
                        <div>
                          <h4 className={cn("text-xs font-bold", isCompleted ? "text-emerald-800" : "text-emerald-950")}>
                            {mission.title}
                          </h4>
                          <p className="text-[9.5px] sm:text-[10px] text-emerald-700/80 font-semibold mt-0.5 leading-normal">{mission.description}</p>
                        </div>
                        <div className="text-right shrink-0 flex flex-col gap-0.5 text-[9.5px] sm:text-[10px] font-extrabold">
                          <span className="text-emerald-600">+{formatCurrency(Number(mission.bonusAmount))}</span>
                          <span className="text-violet-600">+{mission.bonusXp} XP</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="h-1.5 w-full bg-emerald-600/10 rounded-full overflow-hidden flex-1 border border-emerald-500/5">
                          <div 
                            className="h-full rounded-full transition-all duration-300 bg-emerald-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <span className={cn("text-[9.5px] sm:text-[10px] font-extrabold flex items-center gap-0.5 shrink-0", isCompleted ? "text-emerald-600" : "text-emerald-700/80")}>
                          <span>{progress}/{mission.targetValue}</span>
                          {isCompleted && <CheckCircle2 size={10} className="text-emerald-500 shrink-0" />}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

        </div>{/* end MAIN COLUMN */}

        {/* ══ RIGHT PANEL — desktop only ══ */}
        <div className="hidden lg:flex flex-col gap-5 shrink-0 w-[280px]">

          {/* User Stats Card */}
          <div className="p-5 md:p-6 flex flex-col gap-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/25 shadow-sm">
            <h3 className="font-extrabold text-[13px] text-emerald-950 mb-1">Statistik Akun</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Tugas Selesai', value: submissions },
                { label: 'Referral',      value: user._count.referrals },
                { label: 'Level',         value: user.level?.name || 'Pemula' },
                { label: 'Status',        value: 'Aktif' },
              ].map((stat, i) => (
                <div key={i} className="p-2.5 text-center bg-transparent border-none">
                  <div className="font-black text-sm sm:text-base text-emerald-600">{stat.value}</div>
                  <div className="text-[9.5px] sm:text-[10px] font-bold text-emerald-700 mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>



        </div>{/* end RIGHT PANEL */}
      </div>{/* end DESKTOP 2-COLUMN LAYOUT */}
    </>
  )
}
