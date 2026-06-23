import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { formatCurrency, formatDate, getTaskCategoryIcon, getTaskCategoryLabel } from "@/lib/utils"
import { SubmitProofForm } from "@/components/tasks/SubmitProofForm"
import { AppealForm } from "@/components/tasks/AppealForm"
import { 
  Briefcase, 
  Search, 
  User, 
  FileText, 
  Scale, 
  Clock, 
  Users, 
  ArrowLeft, 
  ExternalLink 
} from "lucide-react"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const task = await prisma.task.findUnique({ where: { id }, select: { title: true } })
  return { title: task ? `${task.title} - CuanFlix` : "Tugas - CuanFlix" }
}

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const { id: taskId } = await params

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      creator: {
        select: {
          name: true,
          advertiserRep: true,
        },
      },
    },
  })

  if (!task) {
    return (
      <div className="text-center py-16 px-4 max-w-md mx-auto animate-fade-in">
        <div className="text-[#9ca3af] flex justify-center mb-4">
          <Search size={64} />
        </div>
        <h3 className="text-lg font-bold text-[#0f172a] mb-2">Tugas Tidak Ditemukan</h3>
        <p className="text-sm text-[#6b7280] mb-6">Tugas yang Anda cari tidak ada atau telah dihapus.</p>
        <Link href="/dashboard/tasks" className="inline-flex items-center gap-2 px-4 py-2 border border-[#e2e8f0] rounded-none text-xs font-bold text-[#0f172a] hover:bg-[#f8fafc] transition-colors no-underline">
          Kembali ke Daftar Tugas
        </Link>
      </div>
    )
  }

  // Get submission
  const submission = await prisma.taskSubmission.findUnique({
    where: {
      taskId_workerId: {
        taskId,
        workerId: session.user.id,
      },
    },
    include: {
      appeal: true,
    },
  })

  const isOwnTask = task.creatorId === session.user.id
  const isExpired = new Date(task.deadline).getTime() < Date.now()
  const isSlotsFull = task.remainingSlots <= 0 && !submission

  return (
    <>
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link href="/dashboard/tasks" className="text-sm font-bold text-[#6b7280] hover:text-[#0f172a] transition-colors flex items-center gap-1.5 no-underline">
          <ArrowLeft size={16} />
          <span>Kembali ke Daftar Tugas</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        
        {/* Main Details (left, takes 2 cols on md screen) */}
        <div className="md:col-span-2 bg-white border border-[#e2e8f0] rounded-none p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 bg-[#f8fafc] border border-[#e2e8f0] rounded-none flex items-center justify-center font-extrabold text-[#0f172a] text-xs shrink-0 select-none">
              {getTaskCategoryIcon(task.category)}
            </div>
            <div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-none text-[9px] font-extrabold bg-[#f8fafc] text-[#0f172a] border border-[#e2e8f0] mb-1.5">
                {getTaskCategoryLabel(task.category)}
              </span>
              <h1 className="text-lg font-extrabold text-[#0f172a] leading-snug">{task.title}</h1>
            </div>
          </div>

          <hr className="border-[#e2e8f0] my-5" />

          {/* Reward Section */}
          <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-none p-5 flex justify-between items-center mb-6 select-none">
            <div>
              <p className="text-[10px] text-[#6b7280] font-bold uppercase tracking-wider mb-1">Bayaran per Worker</p>
              <p className="text-2xl font-black text-[#0f172a]">{formatCurrency(task.pricePerWorker)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-[#6b7280] font-bold uppercase tracking-wider mb-1">Status Tugas</p>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-none text-[10px] font-bold ${
                task.status === "ACTIVE" ? "bg-[#e2e8f0] text-[#059669]" : "bg-[#fef3c7] text-[#b06000]"
              }`}>
                {task.status === "ACTIVE" ? "Aktif" : "Ditunda"}
              </span>
            </div>
          </div>

          {/* Task Info Grid */}
          <div className="grid grid-cols-2 gap-4 mb-6 select-none">
            <div className="p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-none">
              <p className="text-[10px] text-[#9ca3af] font-bold uppercase tracking-wider mb-1">Advertiser</p>
              <p className="text-xs font-extrabold text-[#0f172a]">{task.creator.name}</p>
              <p className="text-[10px] text-[#b06000] font-bold mt-1">Reputasi: {task.creator.advertiserRep}</p>
            </div>
            <div className="p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-none">
              <p className="text-[10px] text-[#9ca3af] font-bold uppercase tracking-wider mb-1">Batas Waktu</p>
              <p className="text-xs font-extrabold text-[#0f172a]">{formatDate(task.deadline)}</p>
              <p className={`text-[10px] font-bold mt-1 ${isExpired ? "text-[#c5221f]" : "text-[#059669]"}`}>
                {isExpired ? "Sudah Berakhir" : "Masih Berlaku"}
              </p>
            </div>
          </div>

          {/* Instructions */}
          <h3 className="text-sm font-extrabold mb-3 text-[#0f172a] uppercase tracking-wider flex items-center gap-1.5 select-none">
            <FileText size={16} />
            <span>Instruksi Tugas</span>
          </h3>
          <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-none p-5 text-sm text-[#6b7280] leading-relaxed whitespace-pre-wrap mb-6">
            {task.instructions}
          </div>

          {/* Link Button */}
          {task.status === "ACTIVE" && !isExpired && !isSlotsFull && !isOwnTask && !submission && (
            <a 
              href={task.targetUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#0f172a] hover:bg-neutral-800 text-white font-extrabold rounded-none transition-colors text-sm text-center no-underline"
            >
              <span>Buka Link Tugas (Kerjakan Sekarang)</span>
              <ExternalLink size={16} />
            </a>
          )}
        </div>

        {/* Action Panel / Submission Status (right, takes 1 col on md screen) */}
        <div className="bg-white border border-[#e2e8f0] rounded-none p-5 shadow-sm">
          <h3 className="text-sm font-extrabold mb-4 text-[#0f172a] uppercase tracking-wider select-none">Status Pekerjaan</h3>

          {isOwnTask ? (
            <div className="bg-[#fef3c7] border border-[#f59e0b] rounded-none p-4 text-center">
              <div className="text-[#b06000] flex justify-center mb-2">
                <User size={36} />
              </div>
              <p className="text-xs text-[#b06000] font-extrabold">Tugas Buatan Anda</p>
              <p className="text-[11px] text-[#6b7280] mt-2 leading-relaxed">
                Anda adalah pembuat tugas ini dan tidak dapat mengerjakannya sendiri.
              </p>
            </div>
          ) : submission ? (
            <div className="flex flex-col gap-4">
              <div className="p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-none select-none">
                <p className="text-[10px] text-[#9ca3af] font-bold uppercase tracking-wider mb-2">Status</p>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-none text-[10px] font-bold ${
                  submission.status === "APPROVED" || submission.status === "APPEAL_APPROVED" ? "bg-[#e2e8f0] text-[#059669]" :
                  submission.status === "REJECTED" || submission.status === "APPEAL_REJECTED" ? "bg-[#fee2e2] text-[#c5221f]" :
                  submission.status === "APPEALING" ? "bg-[#e2e8f0] text-[#059669]" : "bg-[#fef3c7] text-[#b06000]"
                }`}>
                  {submission.status === "PENDING" ? "Menunggu Review" :
                   submission.status === "APPROVED" ? "Disetujui" :
                   submission.status === "REJECTED" ? "Ditolak" :
                   submission.status === "APPEALING" ? "Sedang Banding" :
                   submission.status === "APPEAL_APPROVED" ? "Banding Diterima" : "Banding Ditolak"}
                </span>

                {submission.rejectionReason && (
                  <div className="mt-3 p-3 bg-[#fee2e2] border border-[#f87171] rounded-none">
                    <p className="color-[#c5221f] text-[11px] font-bold">Alasan Penolakan:</p>
                    <p className="text-[11px] text-[#6b7280] mt-1 leading-normal">{submission.rejectionReason}</p>
                  </div>
                )}
              </div>

              {submission.screenshotUrl && (
                <div>
                  <p className="text-[10px] text-[#9ca3af] font-bold uppercase tracking-wider mb-2 select-none">Bukti yang Anda Kirim:</p>
                  <a href={submission.screenshotUrl} target="_blank" rel="noopener noreferrer" className="block border border-[#e2e8f0] rounded-none overflow-hidden hover:opacity-90 transition-opacity">
                    <img src={submission.screenshotUrl} alt="Bukti" className="w-full h-auto block object-cover" />
                  </a>
                </div>
              )}

              {submission.note && (
                <div className="p-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-none">
                  <p className="text-[10px] text-[#9ca3af] font-bold uppercase tracking-wider mb-1 select-none">Catatan Anda:</p>
                  <p className="text-xs text-[#6b7280] leading-relaxed">{submission.note}</p>
                </div>
              )}

              {/* Appeal Section if Rejected */}
              {submission.status === "REJECTED" && !submission.appeal && (
                <div className="mt-2 border-t border-[#e2e8f0] pt-4">
                  <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-none p-4">
                    <p className="text-xs font-extrabold text-[#0f172a] mb-1 flex items-center gap-1">
                      <Scale size={14} />
                      <span>Ajukan Banding</span>
                    </p>
                    <p className="text-[11px] text-[#6b7280] mb-3 leading-relaxed">
                      Jika Anda merasa tugas sudah dikerjakan dengan benar namun ditolak tanpa alasan yang sah, silakan ajukan banding ke admin.
                    </p>
                    <AppealForm submissionId={submission.id} />
                  </div>
                </div>
              )}

              {submission.appeal && (
                <div className="mt-2 p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded-none">
                  <p className="text-xs font-extrabold text-[#0f172a] mb-1 flex items-center gap-1 select-none">
                    <Scale size={14} />
                    <span>Status Banding</span>
                  </p>
                  <p className="text-[9px] text-[#9ca3af] select-none">Diajukan pada {formatDate(submission.appeal.createdAt)}</p>
                  <div className="mt-3 text-xs flex flex-col gap-2">
                    <p className="text-[#6b7280]"><strong className="text-[#0f172a]">Alasan Anda:</strong> {submission.appeal.workerReason}</p>
                    {submission.appeal.resolvedAt ? (
                      <div className="p-2.5 bg-[#e2e8f0] border border-[#059669] rounded-none select-none">
                        <p className="text-[#059669] font-bold text-[11px]">Keputusan Admin:</p>
                        <p className="text-[#6b7280] text-[11px] mt-1 leading-normal">{submission.appeal.adminDecision}</p>
                      </div>
                    ) : (
                      <p className="text-[#b06000] font-bold select-none text-[11px] flex items-center gap-1 mt-1">
                        <Clock size={12} />
                        <span>Sedang ditinjau oleh Admin</span>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : isExpired ? (
            <div className="bg-[#fee2e2] border border-[#f87171] rounded-none p-4 text-center select-none">
              <div className="text-[#c5221f] flex justify-center mb-2">
                <Clock size={36} />
              </div>
              <p className="text-xs text-[#c5221f] font-extrabold">Tugas Sudah Berakhir</p>
              <p className="text-[11px] text-[#6b7280] mt-2 leading-relaxed">
                Batas waktu pengerjaan tugas ini telah habis.
              </p>
            </div>
          ) : isSlotsFull ? (
            <div className="bg-[#fee2e2] border border-[#f87171] rounded-none p-4 text-center select-none">
              <div className="text-[#c5221f] flex justify-center mb-2">
                <Users size={36} />
              </div>
              <p className="text-xs text-[#c5221f] font-extrabold">Slot Penuh</p>
              <p className="text-[11px] text-[#6b7280] mt-2 leading-relaxed">
                Semua kuota pengerjaan untuk tugas ini sudah terisi.
              </p>
            </div>
          ) : (
            <SubmitProofForm taskId={task.id} />
          )}
        </div>

      </div>
    </>
  )
}
