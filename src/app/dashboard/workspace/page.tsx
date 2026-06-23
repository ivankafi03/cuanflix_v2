import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { 
  Plus, 
  Briefcase, 
  FolderOpen, 
  ExternalLink
} from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils"

export default async function WorkspacePage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const userId = session.user.id

  // Fetch worker submissions
  const submissions = await prisma.taskSubmission.findMany({
    where: { workerId: userId },
    include: { task: true },
    orderBy: { createdAt: 'desc' }
  })

  // Fetch advertiser created tasks
  const myTasks = await prisma.task.findMany({
    where: { creatorId: userId },
    orderBy: { createdAt: 'desc' }
  })

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-lg font-extrabold text-[#0f172a] tracking-tight">Workspace</h1>
          <p className="text-sm text-[#6b7280] mt-1">Kelola semua pekerjaan freelance dan kampanye iklan Anda di satu tempat.</p>
        </div>
        <Link href="/dashboard/my-tasks/create" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#059669] hover:bg-[#047857] text-white font-bold rounded-xl shadow-sm transition-colors text-xs no-underline">
          <Plus size={16} />
          <span>Buat Tugas Baru</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Section 1: Tugas yang Saya Kerjakan */}
        <div className="bg-white border border-emerald-100/40 rounded-2xl p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <Briefcase size={20} className="text-[#059669]" />
            <h2 className="text-base font-extrabold text-[#0f172a]">Tugas yang Saya Kerjakan (Mengumpulkan Bukti)</h2>
          </div>

          {submissions.length === 0 ? (
            <div className="py-12 text-center text-[#6b7280]">
              <p className="text-sm">Anda belum mengerjakan tugas apa pun.</p>
              <Link href="/dashboard/tasks" className="inline-flex items-center gap-2 mt-4 px-4 py-2 border border-emerald-100/40 rounded-xl text-xs font-bold text-[#059669] hover:bg-[#e2e8f0] transition-colors no-underline">
                Cari Pekerjaan
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-emerald-100/30 text-[#9ca3af] font-extrabold uppercase tracking-wider">
                    <th className="py-3 px-3">Judul Tugas</th>
                    <th className="py-3 px-3 hidden sm:table-cell">Tanggal Kirim</th>
                    <th className="py-3 px-3">Bayaran</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-100/30">
                  {submissions.map((sub) => {
                    let statusLabel: string = sub.status
                    if (sub.status === 'PENDING') statusLabel = 'Menunggu Review'
                    if (sub.status === 'APPROVED') statusLabel = 'Disetujui'
                    if (sub.status === 'REJECTED') statusLabel = 'Ditolak'
                    if (sub.status === 'APPEALING') statusLabel = 'Banding Aktif'
                    
                    return (
                      <tr key={sub.id} className="hover:bg-[#f8fafc] transition-colors">
                        <td className="py-4 px-3 font-bold text-[#0f172a] max-w-[200px] truncate">{sub.task.title}</td>
                        <td className="py-4 px-3 text-[#6b7280] hidden sm:table-cell">{sub.submittedAt ? formatDate(sub.submittedAt) : '-'}</td>
                        <td className="py-4 px-3 font-extrabold text-[#059669]">
                          {formatCurrency(Number(sub.task.pricePerWorker))}
                        </td>
                        <td className="py-4 px-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            sub.status === 'APPROVED' ? 'bg-[#e2e8f0] text-[#059669]' :
                            sub.status === 'PENDING' ? 'bg-[#fef3c7] text-[#b06000]' :
                            sub.status === 'REJECTED' ? 'bg-[#fee2e2] text-[#c5221f]' : 'bg-[#e2e8f0] text-[#059669]'
                          }`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-4 px-3">
                          <Link 
                            href={`/dashboard/tasks/${sub.taskId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-emerald-100/40 rounded-xl text-[10px] font-bold text-[#0f172a] hover:text-[#059669] hover:border-[#059669] transition-colors no-underline"
                          >
                            <span>Detail</span>
                            <ExternalLink size={10} />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Section 2: Tugas yang Saya Bagikan */}
        <div className="bg-white border border-emerald-100/40 rounded-2xl p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <FolderOpen size={20} className="text-[#059669]" />
            <h2 className="text-base font-extrabold text-[#0f172a]">Tugas yang Saya Bagikan (Pemberi Kerja)</h2>
          </div>

          {myTasks.length === 0 ? (
            <div className="py-12 text-center text-[#6b7280]">
              <p className="text-sm">Anda belum membuat kampanye promosi apa pun.</p>
              <Link href="/dashboard/my-tasks/create" className="inline-flex items-center gap-2 mt-4 px-4 py-2 border border-emerald-100/40 rounded-xl text-xs font-bold text-[#059669] hover:bg-[#e2e8f0] transition-colors no-underline">
                Buat Kampanye Pertama
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto select-none">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-emerald-100/30 text-[#9ca3af] font-extrabold uppercase tracking-wider">
                    <th className="py-3 px-3">Judul Promosi</th>
                    <th className="py-3 px-3 hidden md:table-cell">Kuota Slot</th>
                    <th className="py-3 px-3">Harga per Pekerja</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-100/30">
                  {myTasks.map((task) => {
                    let statusLabel: string = task.status
                    if (task.status === 'ACTIVE') statusLabel = 'Aktif'
                    if (task.status === 'PENDING_REVIEW') statusLabel = 'Moderasi Admin'
                    if (task.status === 'COMPLETED') statusLabel = 'Selesai'
                    if (task.status === 'REJECTED') statusLabel = 'Ditolak'
                    if (task.status === 'CANCELLED') statusLabel = 'Dibatalkan'

                    return (
                      <tr key={task.id} className="hover:bg-[#f8fafc] transition-colors">
                        <td className="py-4 px-3 font-bold text-[#0f172a] max-w-[200px] truncate">{task.title}</td>
                        <td className="py-4 px-3 hidden md:table-cell">
                          <div className="flex flex-col gap-1 w-24">
                            <span className="text-[10px] text-[#6b7280] font-bold">{task.remainingSlots} / {task.totalSlots}</span>
                            <div className="h-1.5 w-full bg-[#f8fafc] rounded-full overflow-hidden">
                              <div className="h-full bg-[#059669] rounded-full" style={{ width: `${(task.remainingSlots / task.totalSlots) * 100}%` }}></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-3 font-extrabold text-[#059669]">{formatCurrency(Number(task.pricePerWorker))}</td>
                        <td className="py-4 px-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            task.status === 'ACTIVE' ? 'bg-[#e2e8f0] text-[#059669]' :
                            task.status === 'PENDING_REVIEW' ? 'bg-[#fef3c7] text-[#b06000]' :
                            task.status === 'REJECTED' ? 'bg-[#fee2e2] text-[#c5221f]' : 'bg-[#f8fafc] text-[#6b7280]'
                          }`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-4 px-3">
                          <Link 
                            href={`/dashboard/my-tasks/${task.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-emerald-100/40 rounded-xl text-[10px] font-bold text-[#0f172a] hover:text-[#059669] hover:border-[#059669] transition-colors no-underline"
                          >
                            <span>Review</span>
                            <ExternalLink size={10} />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
