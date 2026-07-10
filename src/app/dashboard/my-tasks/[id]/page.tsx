import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { formatCurrency, formatDate, getTaskCategoryIcon, getTaskCategoryLabel } from "@/lib/utils"
import { SubmissionReviewItem } from "@/components/tasks/SubmissionReviewItem"
import { ArrowLeft, Clock, CheckCircle2, XCircle, Search } from "lucide-react"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const task = await prisma.task.findUnique({ where: { id }, select: { title: true } })
  return { title: task ? `Review: ${task.title} - CuanFlix` : "Review Tugas - CuanFlix" }
}

export default async function MyTaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const { id: taskId } = await params

  // Load task and ensure it belongs to the logged-in user
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      creator: {
        select: {
          name: true,
        },
      },
    },
  })

  if (!task || task.creatorId !== session.user.id) {
    return (
      <div className="text-center py-16 px-4 max-w-md mx-auto animate-fade-in select-none">
        <div className="text-[#9ca3af] flex justify-center mb-4">
          <Search size={64} />
        </div>
        <h3 className="text-lg font-bold text-slate-200 mb-2">Tugas Tidak Ditemukan</h3>
        <p className="text-sm text-slate-400 mb-6">Tugas yang Anda cari tidak ada atau bukan milik Anda.</p>
        <Link 
          href="/dashboard/my-tasks" 
          className="inline-flex items-center gap-2 px-4 py-2 border border-white/5 rounded-none text-xs font-bold text-slate-200 hover:bg-slate-900 transition-colors no-underline bg-slate-900 shadow-sm"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Tugas Saya</span>
        </Link>
      </div>
    )
  }

  // Load all submissions for this task
  const submissions = await prisma.taskSubmission.findMany({
    where: { taskId },
    include: {
      worker: {
        select: {
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  const pendingSubmissions = submissions.filter((s) => s.status === "PENDING")
  const approvedSubmissions = submissions.filter((s) => s.status === "APPROVED" || s.status === "APPEAL_APPROVED")
  const otherSubmissions = submissions.filter((s) => s.status !== "PENDING" && s.status !== "APPROVED" && s.status !== "APPEAL_APPROVED")

  const progress = ((task.totalSlots - task.remainingSlots) / task.totalSlots) * 100

  return (
    <div className="w-full pb-8">
      {/* Back Button */}
      <div className="mb-6 select-none">
        <Link 
          href="/dashboard/my-tasks" 
          className="text-xs font-bold text-emerald-400/80 hover:text-emerald-300 transition-all inline-flex items-center gap-1.5 no-underline group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
          <span>Kembali ke Tugas Saya</span>
        </Link>
      </div>

      {/* Task Overview */}
      <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm mb-6">
        <div className="flex justify-between items-start gap-4 flex-wrap mb-5">
          <div className="flex gap-3.5 items-center min-w-0">
            <div className="w-11 h-11 bg-emerald-500/100/100/100/100/100/10/60 border border-emerald-500/15 rounded-lg flex items-center justify-center font-extrabold text-emerald-400 text-xs shrink-0 select-none">
              {getTaskCategoryIcon(task.category)}
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-emerald-500/100/100/100/100/100/10 text-emerald-400 border border-emerald-500/15 mb-1">
                {getTaskCategoryLabel(task.category)}
              </span>
              <h1 className="text-base sm:text-lg font-black text-white leading-snug truncate" title={task.title}>{task.title}</h1>
            </div>
          </div>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 border uppercase tracking-wider select-none ${
            task.status === "ACTIVE" ? "bg-emerald-500/100/100/100/100/100/10 text-emerald-400 border-emerald-200/50" :
            task.status === "PENDING_REVIEW" ? "bg-amber-500/100/100/100/100/100/10 text-amber-400 border-amber-200/50" :
            task.status === "COMPLETED" ? "bg-blue-500/100/100/100/100/100/10 text-blue-400 border-blue-200/50" : "bg-rose-50 text-rose-700 border-rose-200/50"
          }`}>
            {task.status === "PENDING_REVIEW" ? "Review Admin" :
             task.status === "ACTIVE" ? "Aktif" :
             task.status === "COMPLETED" ? "Selesai" :
             task.status === "REJECTED" ? "Ditolak" : "Batal"}
          </span>
        </div>

        <div className="w-full border-t border-white/5 mb-5" />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 select-none">
          <div className="col-span-2 md:col-span-1">
            <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider mb-1">Slot Kuota</p>
            <p className="text-xs sm:text-sm font-black text-white">{task.totalSlots - task.remainingSlots} / {task.totalSlots} Terisi</p>
            <div className="h-2 w-full bg-slate-700 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
          <div>
            <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">Per Slot Worker</p>
            <p className="text-sm sm:text-base font-black text-emerald-400 mt-1">{formatCurrency(task.pricePerWorker)}</p>
          </div>
          <div>
            <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">Total Budget</p>
            <p className="text-sm sm:text-base font-bold text-slate-300 mt-1">{formatCurrency(task.totalBudget)}</p>
          </div>
          <div>
            <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">Batas Waktu</p>
            <p className="text-xs sm:text-sm font-semibold text-slate-300 mt-1.5">{formatDate(task.deadline)}</p>
          </div>
        </div>
      </div>

      {/* Submissions Section */}
      <h2 className="text-xs sm:text-sm font-black mb-5 text-white uppercase tracking-wider select-none">Bukti Pengerjaan Worker</h2>

      <div className="grid grid-cols-1 gap-4">
        {/* Pending Submissions */}
        <div>
          <h3 className="text-xs font-extrabold text-amber-400 uppercase tracking-wider mb-3.5 flex items-center gap-1.5 select-none">
            <Clock size={15} />
            <span>Menunggu Review ({pendingSubmissions.length})</span>
          </h3>
          {pendingSubmissions.length === 0 ? (
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 text-center shadow-sm select-none">
              <p className="text-xs font-semibold text-slate-500">Tidak ada bukti pengerjaan yang menunggu review.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {pendingSubmissions.map((sub) => (
                <SubmissionReviewItem key={sub.id} submission={JSON.parse(JSON.stringify(sub))} />
              ))}
            </div>
          )}
        </div>

        {/* Approved Submissions */}
        <div>
          <h3 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider mb-3.5 flex items-center gap-1.5 select-none">
            <CheckCircle2 size={15} />
            <span>Sudah Disetujui ({approvedSubmissions.length})</span>
          </h3>
          {approvedSubmissions.length === 0 ? (
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 text-center shadow-sm select-none">
              <p className="text-xs font-semibold text-slate-500">Belum ada pengerjaan yang disetujui.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {approvedSubmissions.map((sub) => (
                <SubmissionReviewItem key={sub.id} submission={JSON.parse(JSON.stringify(sub))} />
              ))}
            </div>
          )}
        </div>

        {/* Rejected / Appeals */}
        {otherSubmissions.length > 0 && (
          <div>
            <h3 className="text-xs font-extrabold text-rose-700 uppercase tracking-wider mb-3.5 flex items-center gap-1.5 select-none">
              <XCircle size={15} />
              <span>Ditolak & Banding ({otherSubmissions.length})</span>
            </h3>
            <div className="flex flex-col gap-4">
              {otherSubmissions.map((sub) => (
                <SubmissionReviewItem key={sub.id} submission={JSON.parse(JSON.stringify(sub))} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
