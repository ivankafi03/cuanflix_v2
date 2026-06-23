import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { formatCurrency, formatDateTime } from "@/lib/utils"
import { CreditCard, Download, ArrowUpRight, ArrowDownRight } from "lucide-react"

export const metadata = { title: 'Dompet - CuanFlix' }
export const dynamic = 'force-dynamic'

const txTypeLabel: Record<string, { label: string; colorClass: string; iconClass: string; sign: string }> = {
  TOPUP: { label: 'Top Up', colorClass: 'bg-[#e2e8f0] text-[#059669] border-[#059669]/20', iconClass: 'text-[#059669]', sign: '+' },
  WITHDRAW: { label: 'Withdraw', colorClass: 'bg-[#fee2e2] text-[#c5221f] border-[#c5221f]/20', iconClass: 'text-[#c5221f]', sign: '-' },
  TASK_ESCROW: { label: 'Escrow Tugas', colorClass: 'bg-[#fef3c7] text-[#b06000] border-[#f59e0b]/20', iconClass: 'text-[#b06000]', sign: '-' },
  TASK_EARNING: { label: 'Penghasilan Tugas', colorClass: 'bg-[#e2e8f0] text-[#059669] border-[#059669]/20', iconClass: 'text-[#059669]', sign: '+' },
  TASK_REFUND: { label: 'Refund Tugas', colorClass: 'bg-[#e2e8f0] text-[#059669] border-[#059669]/20', iconClass: 'text-[#059669]', sign: '+' },
  LEVEL_BONUS: { label: 'Bonus Level', colorClass: 'bg-[#f3e8ff] text-[#7c3aed] border-[#7c3aed]/20', iconClass: 'text-[#7c3aed]', sign: '+' },
  REFERRAL_BONUS: { label: 'Bonus Referral', colorClass: 'bg-[#f3e8ff] text-[#7c3aed] border-[#7c3aed]/20', iconClass: 'text-[#7c3aed]', sign: '+' },
  ACHIEVEMENT_BONUS: { label: 'Bonus Achievement', colorClass: 'bg-[#fef3c7] text-[#b06000] border-[#f59e0b]/20', iconClass: 'text-[#b06000]', sign: '+' },
  DAILY_MISSION_BONUS: { label: 'Bonus Misi', colorClass: 'bg-[#f3e8ff] text-[#7c3aed] border-[#7c3aed]/20', iconClass: 'text-[#7c3aed]', sign: '+' },
  ADMIN_ADJUSTMENT: { label: 'Penyesuaian Admin', colorClass: 'bg-[#f8fafc] text-[#6b7280] border-[#e2e8f0]', iconClass: 'text-[#6b7280]', sign: '+/-' },
}

export default async function WalletPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const [user, transactions] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id }, include: { level: true } }),
    prisma.transaction.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    })
  ])

  if (!user) redirect('/login')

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
      <div className="mb-6">
        <h1 className="text-lg font-extrabold text-[#0f172a] tracking-tight">Dompet Saya</h1>
        <p className="text-sm text-[#6b7280] mt-1">Kelola transaksi, penarikan dana, dan mutasi saldo Anda.</p>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Creator Card Banner */}
        <div className="bg-gradient-to-br from-black via-[#0d0d11] to-[#062419] text-white p-5 sm:p-6 rounded-3xl shadow-xl border border-emerald-500/20 relative overflow-hidden flex flex-col justify-between aspect-[1.586] w-full max-w-[440px] mx-auto lg:mx-0 hover:shadow-2xl hover:border-emerald-500/40 transition-all duration-300 group select-none lg:col-span-2">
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

          {/* BARIS TENGAH: Nominal Saldo Tersedia */}
          <div className="relative z-10 mt-3">
            <p className="text-slate-400 text-[8px] font-bold uppercase tracking-[2px] pl-0.5">SALDO TERSEDIA</p>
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
              <span className="text-[7.5px] font-black text-slate-400 uppercase tracking-widest">{transactions.length} MUTASI</span>
              <div className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[8px] font-black tracking-widest shadow-sm select-none">
                DEBIT
              </div>
            </div>
          </div>

          {/* Quick Actions Buttons inside card */}
          {user.role !== 'ADMIN' && (
            <div className="flex gap-2 relative z-10 mt-2 pt-2.5 border-t border-emerald-950/40">
              <Link 
                href="/dashboard/topup" 
                className="flex-1 flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] sm:text-xs py-1.5 px-3 rounded-lg transition-all shadow-md shadow-emerald-950/20 hover:shadow-lg no-underline border-none"
              >
                <CreditCard className="w-3.5 h-3.5 shrink-0" />
                <span>Top Up Saldo</span>
              </Link>
              <Link 
                href="/dashboard/withdraw" 
                className="flex-1 flex items-center justify-center gap-1 bg-white/10 hover:bg-white/15 text-white font-bold text-[10px] sm:text-xs py-1.5 px-3 border border-white/10 rounded-lg transition-all no-underline"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Tarik Dana</span>
              </Link>
            </div>
          )}
        </div>

        {/* Secondary Cards Column */}
        <div className="flex flex-col gap-5 justify-between">
          {/* Saldo Tertahan */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex-1 flex flex-col justify-between min-h-[105px] select-none hover:border-slate-300 transition-all">
            <div>
              <p className="text-[#6b7280] text-[9px] font-bold uppercase tracking-wider">Saldo Tertahan</p>
              <p className="text-xl font-black text-[#b06000] mt-1">{formatCurrency(user.escrowBalance)}</p>
            </div>
            <p className="text-[#9ca3af] text-[10.5px] font-medium leading-relaxed mt-1">
              Dana dalam proses moderasi pengerjaan aktif.
            </p>
          </div>

          {/* Total Penghasilan */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex-1 flex flex-col justify-between min-h-[105px] select-none hover:border-slate-300 transition-all">
            <div>
              <p className="text-[#6b7280] text-[9px] font-bold uppercase tracking-wider">Total Penghasilan</p>
              <p className="text-xl font-black text-[#059669] mt-1">{formatCurrency(user.totalEarnings)}</p>
            </div>
            <p className="text-[#9ca3af] text-[10.5px] font-medium leading-relaxed mt-1">
              Akumulasi cuan bersih pengerjaan tugas Anda.
            </p>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden select-none">
        <div className="p-5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">Riwayat Transaksi</h3>
        </div>
        
        {transactions.length === 0 ? (
          <div className="py-12 text-center text-[#6b7280]">
            <p className="text-sm font-medium">Belum ada transaksi di akun Anda.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[#9ca3af] font-extrabold uppercase tracking-wider bg-slate-50">
                  <th className="py-3 px-4">Keterangan</th>
                  <th className="py-3 px-4">Jumlah</th>
                  <th className="py-3 px-4">Saldo Setelah</th>
                  <th className="py-3 px-4">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => {
                  const type = txTypeLabel[tx.type] || { label: tx.type, colorClass: 'bg-slate-100 text-slate-600 border-slate-200', iconClass: 'text-slate-600', sign: '+' }
                  const isPositive = type.sign === '+'
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[8.5px] font-extrabold border ${type.colorClass}`}>
                            {type.label}
                          </span>
                          <p className="text-slate-900 text-xs font-semibold leading-normal">{tx.description}</p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`text-sm font-extrabold flex items-center gap-0.5 ${
                          isPositive ? 'text-[#059669]' : 'text-[#c5221f]'
                        }`}>
                          {isPositive ? (
                            <ArrowUpRight size={14} className="shrink-0" />
                          ) : (
                            <ArrowDownRight size={14} className="shrink-0" />
                          )}
                          <span>{type.sign === '+' ? '+' : '-'}{formatCurrency(tx.amount)}</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 font-bold text-slate-900">
                        {formatCurrency(tx.balanceAfter)}
                      </td>
                      <td className="py-4 px-4 text-[#6b7280] font-medium">
                        {formatDateTime(tx.createdAt)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
