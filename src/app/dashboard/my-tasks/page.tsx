import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { formatCurrency, formatDate, getTaskCategoryIcon, getTaskCategoryLabel } from "@/lib/utils"
import { Plus, FolderKanban, Eye, Clock } from "lucide-react"

export const metadata = { title: "Tugas Saya - CuanFlix" }

export default async function MyTasksPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const tasks = await prisma.task.findMany({
    where: { creatorId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          submissions: {
            where: { status: "PENDING" },
          },
        },
      },
    },
  })

  return (
    <div className="w-full pb-8">
      {/* ── TOP HEADER SECTION ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 md:mb-8 gap-4 select-none">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-emerald-950 -tracking-[0.5px]">Tugas Buatan Saya</h1>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">Kelola tugas yang Anda buat dan lakukan review bukti pengerjaan dari worker.</p>
        </div>
        <Link 
          href="/dashboard/my-tasks/create" 
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl shadow-sm hover:shadow-emerald-600/20 transition-all text-xs no-underline border-none"
        >
          <Plus size={16} />
          <span>Buat Tugas Baru</span>
        </Link>
      </div>

      {tasks.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-3xl p-8 md:p-12 text-center select-none shadow-sm max-w-md mx-auto my-8 flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
            <FolderKanban size={32} className="stroke-[1.5]" />
          </div>
          <div>
            <h3 className="text-base font-black text-emerald-950">Belum Ada Tugas</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto mt-2 leading-relaxed">
              Anda belum pernah mempublikasikan tugas. Publikasikan promosi pertama Anda sekarang juga untuk mendatangkan ribuan worker!
            </p>
          </div>
          <Link 
            href="/dashboard/my-tasks/create" 
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0f172a] hover:bg-neutral-800 text-white font-bold rounded-xl text-xs shadow-sm transition-all no-underline border-none"
          >
            <Plus size={15} />
            <span>Buat Tugas Pertama</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tasks.map(task => {
            const pendingCount = task._count.submissions
            const filledSlots = task.totalSlots - task.remainingSlots
            const progress = (filledSlots / task.totalSlots) * 100
            
            return (
              <div key={task.id} className="bg-white border border-emerald-100/40 rounded-2xl p-5 flex flex-col gap-4 shadow-sm hover:shadow-md hover:border-emerald-300/60 transition-all">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex gap-3 items-center min-w-0 flex-1">
                    <div className="w-11 h-11 bg-emerald-50/60 border border-emerald-100/30 rounded-xl flex items-center justify-center font-extrabold text-emerald-600 text-xs shrink-0 select-none overflow-hidden">
                      {getTaskCategoryIcon(task.category)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-emerald-50 text-emerald-600 border border-emerald-100/30 mb-1">
                        {getTaskCategoryLabel(task.category)}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-emerald-950 truncate" title={task.title}>{task.title}</h3>
                    </div>
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 border uppercase tracking-wider ${
                    task.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/50' :
                    task.status === 'PENDING_REVIEW' ? 'bg-amber-50 text-amber-700 border-amber-200/50' :
                    task.status === 'COMPLETED' ? 'bg-blue-50 text-blue-700 border-blue-200/50' : 'bg-rose-50 text-rose-700 border-rose-200/50'
                  }`}>
                    {task.status === 'PENDING_REVIEW' ? 'Review Admin' :
                     task.status === 'ACTIVE' ? 'Aktif' :
                     task.status === 'COMPLETED' ? 'Selesai' :
                     task.status === 'REJECTED' ? 'Ditolak' : 'Batal'}
                  </span>
                </div>

                <div className="w-full border-t border-slate-100" />

                <div className="grid grid-cols-3 gap-2 text-center py-2.5 bg-slate-50/60 rounded-xl border border-slate-100/80 select-none">
                  <div>
                    <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Per Worker</span>
                    <span className="text-[11px] font-black text-emerald-600">{formatCurrency(Number(task.pricePerWorker))}</span>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Budget Total</span>
                    <span className="text-[11px] font-bold text-slate-700">{formatCurrency(Number(task.totalBudget))}</span>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Deadline</span>
                    <span className="text-[10px] font-semibold text-slate-700">{formatDate(task.deadline)}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 select-none">
                    <span>Progres Kuota Slot</span>
                    <span className="text-emerald-950 font-extrabold">{filledSlots} / {task.totalSlots} ({Math.round(progress)}%)</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100 mt-1">
                  <Link 
                    href={`/dashboard/my-tasks/${task.id}`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 rounded-xl text-xs font-black text-slate-700 hover:text-emerald-600 hover:border-emerald-500 bg-white transition-all no-underline relative shadow-sm hover:shadow-emerald-500/5 cursor-pointer"
                  >
                    <span>Kelola & Review</span>
                    {pendingCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                        {pendingCount}
                      </span>
                    )}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
