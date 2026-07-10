import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { formatCurrency } from "@/lib/utils"
import Link from "next/link"
import { Users, Briefcase, CreditCard, Download, Scale, Wallet, ArrowRight, Key } from "lucide-react"
import AnalyticsCharts from "@/components/admin/AnalyticsCharts"

export const metadata = { title: 'Admin Dashboard - CuanFlix' }
export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') redirect('/dashboard')

  // Fetch the logged-in admin user to get their wallet balance
  const adminDbUser = await prisma.user.findUnique({
    where: { id: session.user.id }
  })
  const adminBalance = adminDbUser ? Number(adminDbUser.balance) : 0

  // Calculate the dates for the last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    return d
  }).reverse()

  const startDate = last7Days[0]

  // Query counts, user signups, and transaction metrics
  const [
    userCount,
    taskCount,
    topupPending,
    withdrawPending,
    appealCount,
    unlockPending,
    totalRevenue,
    recentUsers,
    pendingTasks,
    dailyUsers,
    dailyTransactions
  ] = await Promise.all([
    prisma.user.count(),
    prisma.task.count(),
    prisma.topup.count({ where: { status: 'PENDING' } }),
    prisma.withdrawal.count({ where: { status: 'PENDING' } }),
    prisma.appeal.count({ where: { winner: null } }),
    prisma.unlockRequest.count({ where: { status: 'PENDING' } }),
    prisma.transaction.aggregate({ 
      where: { 
        user: { role: 'ADMIN' },
        amount: { gt: 0 }
      }, 
      _sum: { amount: true } 
    }),
    prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.task.findMany({ 
      where: { status: 'PENDING_REVIEW' }, 
      orderBy: { createdAt: 'asc' }, 
      take: 5, 
      include: { creator: { select: { name: true } } } 
    }),
    prisma.user.findMany({
      where: { createdAt: { gte: startDate } },
      select: { createdAt: true }
    }),
    prisma.transaction.findMany({
      where: { createdAt: { gte: startDate } },
      select: { 
        type: true, 
        amount: true, 
        createdAt: true,
        user: { select: { role: true } }
      }
    })
  ])

  // Process and aggregate visual charts data
  const chartData = last7Days.map(day => {
    const dayStr = day.toLocaleDateString("id-ID", { weekday: 'short', day: 'numeric' })
    const nextDay = new Date(day)
    nextDay.setDate(nextDay.getDate() + 1)

    const userSignupCount = dailyUsers.filter(u => u.createdAt >= day && u.createdAt < nextDay).length

    const txsThisDay = dailyTransactions.filter(t => t.createdAt >= day && t.createdAt < nextDay)
    
    const topupSum = txsThisDay
      .filter(t => t.type === 'TOPUP')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const withdrawSum = txsThisDay
      .filter(t => t.type === 'WITHDRAW')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const revenueSum = txsThisDay
      .filter((t: any) => t.user?.role === 'ADMIN' && Number(t.amount) > 0)
      .reduce((sum, t) => sum + Number(t.amount), 0)

    return {
      dayLabel: dayStr,
      newUsers: userSignupCount,
      topups: topupSum,
      withdrawals: withdrawSum,
      revenue: revenueSum
    }
  })

  const stats = [
    { label: 'Total User', value: userCount, icon: Users, colorClass: 'text-violet-400 bg-violet-500/100/100/100/100/100/10', href: '/admin/directory-service' },
    { label: 'Total Tugas', value: taskCount, icon: Briefcase, colorClass: 'text-emerald-400 bg-emerald-500/100/100/100/100/100/10', href: '/admin/queue-manager' },
    { label: 'Top Up Pending', value: topupPending, icon: CreditCard, colorClass: 'text-blue-400 bg-blue-500/100/100/100/100/100/10', urgent: topupPending > 0, href: '/admin/ingress-verification' },
    { label: 'Withdraw Pending', value: withdrawPending, icon: Download, colorClass: 'text-amber-400 bg-amber-500/100/100/100/100/100/10', urgent: withdrawPending > 0, href: '/admin/egress-processing' },
    { label: 'Banding Pending', value: appealCount, icon: Scale, colorClass: 'text-red-400 bg-red-500/100/100/100/100/100/10', urgent: appealCount > 0, href: '/admin/ticket-resolution' },
    { label: 'Buka Kunci Pending', value: unlockPending, icon: Key, colorClass: 'text-amber-400 bg-amber-500/100/100/100/100/100/10', urgent: unlockPending > 0, href: '/dashboard/chat-admin?tab=unlocks' },
    { label: 'Revenue Platform', value: formatCurrency(Number(totalRevenue._sum.amount || 0)), icon: Wallet, colorClass: 'text-emerald-400 bg-emerald-500/100/100/100/100/100/10', isText: true, href: '/admin/egress-processing' },
    { label: 'Saldo Dompet Admin', value: formatCurrency(adminBalance), icon: Wallet, colorClass: 'text-blue-400 bg-blue-500/100/100/100/100/100/10', isText: true, href: '/admin/directory-service' },
  ]

  return (
    <div className="w-full max-w-6xl mx-auto pb-20 animate-fade-in">
      {/* Header */}
      <div className="mb-6 select-none">
        <h1 className="text-xl font-extrabold text-white tracking-tight">Admin Dashboard</h1>
        <p className="text-[13px] text-slate-400 mt-1 font-medium">Overview administratif platform CuanFlix V2</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8 select-none">
        {stats.map((stat, i) => {
          const Icon = stat.icon
          return (
            <Link 
              key={i} 
              href={stat.href} 
              className="no-underline block group"
            >
              <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm flex flex-col justify-between h-32 hover:shadow-md hover:border-emerald-500/40/50 cursor-pointer transition-all duration-200">
                <div className="flex justify-between items-start">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.colorClass} shadow-sm group-hover:scale-105 transition-transform`}>
                    <Icon size={16} />
                  </div>
                  {stat.urgent && (
                    <span className="w-2.5 h-2.5 bg-red-500/100/100/100/100/100 rounded-full animate-pulse border-2 border-white shadow-sm" />
                  )}
                </div>
                <div className="mt-2">
                  <p className={`font-extrabold text-white group-hover:text-emerald-400 transition-colors ${stat.isText ? 'text-[12px] leading-tight truncate' : 'text-xl tracking-tight'}`}>
                    {stat.value}
                  </p>
                  <p className="text-[9px] text-slate-400 font-extrabold mt-1.5 uppercase tracking-wider">{stat.label}</p>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Visual Charts */}
      <AnalyticsCharts chartData={chartData} />

      {/* Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pending Tasks */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm select-none bg-batik">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-[13px] font-extrabold text-white uppercase tracking-wider">Tugas Menunggu Review</h3>
            <Link 
              href="/admin/queue-manager" 
              className="text-[11px] font-bold text-emerald-400 hover:text-emerald-400 hover:underline no-underline"
            >
              Lihat Semua
            </Link>
          </div>

          {pendingTasks.length === 0 ? (
            <p className="text-[13px] text-slate-400 text-center py-10 font-medium">Semua tugas sudah direview</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {pendingTasks.map(task => (
                <Link 
                  key={task.id} 
                  href="/admin/queue-manager" 
                  className="no-underline block group"
                >
                  <div className="p-3.5 bg-emerald-500/100/100/100/100/10/20 border border-emerald-500/15 hover:border-emerald-300 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/10/50 rounded-lg transition-all duration-200 flex justify-between items-center">
                    <div>
                      <p className="text-[13px] font-bold text-white group-hover:text-emerald-400 transition-colors">{task.title}</p>
                      <p className="text-[10px] text-slate-500 font-semibold mt-1">Oleh: <span className="text-slate-300 font-extrabold">{task.creator.name}</span></p>
                    </div>
                    <ArrowRight size={14} className="text-slate-500 group-hover:translate-x-0.5 group-hover:text-emerald-400 transition-all shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Users */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm select-none bg-batik">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-[13px] font-extrabold text-white uppercase tracking-wider">User Terbaru</h3>
            <Link 
              href="/admin/directory-service" 
              className="text-[11px] font-bold text-emerald-400 hover:text-emerald-400 hover:underline no-underline"
            >
              Lihat Semua
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            {recentUsers.map(user => (
              <div key={user.id} className="flex items-center justify-between p-3 bg-emerald-500/100/100/100/100/10/20 border border-emerald-500/15 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 border border-emerald-400/20 flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-sm shadow-emerald-500/10">
                    {user.name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-white">{user.name}</p>
                    <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{user.email}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold border ${
                  user.role === 'ADMIN' 
                    ? 'bg-red-500/100/100/100/100/10 text-red-400 border-red-500/20/30' 
                    : 'bg-emerald-500/100/100/100/100/10 text-emerald-400 border-emerald-500/15'
                }`}>
                  {user.role === 'ADMIN' ? 'Admin' : 'Member'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
