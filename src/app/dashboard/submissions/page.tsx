import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { formatCurrency, formatDateTime, getTaskCategoryIcon, getTaskCategoryLabel } from "@/lib/utils"
import { FolderKanban, Eye } from "lucide-react"

export const metadata = { title: "Hasil Kerja Saya - CuanFlix" }

export default async function SubmissionsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const submissions = await prisma.taskSubmission.findMany({
    where: { workerId: session.user.id },
    include: {
      task: {
        select: {
          title: true,
          category: true,
          pricePerWorker: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <>
      <div className="mb-6">
        <h1 className="text-lg font-extrabold text-slate-200 tracking-tight">Hasil Kerja Saya</h1>
        <p className="text-sm text-slate-400 mt-1">Daftar tugas yang telah Anda kerjakan beserta status pembayarannya.</p>
      </div>

      {submissions.length === 0 ? (
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-12 text-center select-none shadow-sm max-w-md mx-auto">
          <div className="text-slate-400 flex justify-center mb-4">
            <FolderKanban size={48} />
          </div>
          <h3 className="text-base font-bold text-slate-200 mb-1">Belum ada tugas dikerjakan</h3>
          <p className="text-sm text-slate-400 mb-6">
            Anda belum pernah mengirimkan bukti tugas. Mulai cari tugas dan dapatkan cuan!
          </p>
          <Link 
            href="/dashboard/tasks" 
            className="inline-flex items-center px-4 py-2 bg-[#0f172a] hover:bg-neutral-800 text-white font-bold rounded-lg text-xs shadow-sm transition-colors no-underline border-none"
          >
            Cari Tugas Sekarang
          </Link>
        </div>
      ) : (
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg shadow-sm overflow-hidden select-none">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-emerald-500/15 text-[#9ca3af] font-extrabold uppercase tracking-wider bg-emerald-500/100/100/100/100/100/10/30">
                  <th className="py-3 px-4">Tugas</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Bayaran</th>
                  <th className="py-3 px-4">Tanggal Kirim</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5/30">
                {submissions.map((sub) => {
                  return (
                    <tr key={sub.id} className="hover:bg-slate-900 transition-colors">
                      <td className="py-4 px-4 font-bold text-slate-200 max-w-[240px] truncate">
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm shrink-0">{getTaskCategoryIcon(sub.task.category)}</span>
                          <span className="truncate">{sub.task.title}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-slate-400 font-medium">
                        {getTaskCategoryLabel(sub.task.category)}
                      </td>
                      <td className="py-4 px-4 font-extrabold text-[#059669]">
                        {formatCurrency(Number(sub.task.pricePerWorker))}
                      </td>
                      <td className="py-4 px-4 text-slate-400 font-medium">
                        {sub.submittedAt ? formatDateTime(sub.submittedAt) : "-"}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          sub.status === "APPROVED" || sub.status === "APPEAL_APPROVED" ? "bg-slate-900 text-[#059669]" :
                          sub.status === "REJECTED" || sub.status === "APPEAL_REJECTED" ? "bg-red-500/100/100/100/10 text-red-400" :
                          sub.status === "APPEALING" ? "bg-slate-900 text-[#059669]" : "bg-amber-500/100/100/100/10 text-amber-500"
                        }`}>
                          {sub.status === "PENDING" ? "Menunggu" :
                           sub.status === "APPROVED" ? "Selesai" :
                           sub.status === "REJECTED" ? "Ditolak" :
                           sub.status === "APPEALING" ? "Banding" :
                           sub.status === "APPEAL_APPROVED" ? "Banding Diterima" : "Banding Ditolak"}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <Link 
                          href={`/dashboard/tasks/${sub.taskId}`} 
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-emerald-500/15 rounded-lg text-[10px] font-bold text-slate-200 hover:text-[#059669] hover:border-[#059669] transition-colors no-underline bg-slate-900"
                        >
                          <Eye size={10} />
                          <span>Detail</span>
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
