"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import toast from "react-hot-toast"
import { formatCurrency, getTaskCategoryIcon, getTaskCategoryLabel } from "@/lib/utils"
import { Sparkles, Globe, ClipboardList, Check, X } from "lucide-react"

export default function AdminTasksPage() {
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewingTaskId, setReviewingTaskId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadPendingTasks()
  }, [])

  async function loadPendingTasks() {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/queue-moderation/list")
      const data = await res.json()
      if (Array.isArray(data)) {
        setTasks(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleModeration(taskId: string, action: "approve" | "reject") {
    if (action === "reject" && !rejectReason.trim()) {
      toast.error("Alasan penolakan wajib diisi!")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/queue-moderation/${taskId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: rejectReason }),
      })

      const data = await res.json()

      if (res.ok) {
        toast.success(action === "approve" ? "Tugas berhasil disetujui!" : "Tugas berhasil ditolak!")
        setTasks(tasks.filter((t) => t.id !== taskId))
        setReviewingTaskId(null)
        setRejectReason("")
      } else {
        toast.error(data.message || "Gagal memproses tugas")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20 animate-fade-in">
      {/* Header */}
      <div className="mb-6 select-none">
        <h1 className="text-xl font-extrabold text-emerald-950 tracking-tight">Moderasi Tugas</h1>
        <p className="text-[13px] text-gray-500 mt-1 font-medium">
          Tinjau dan setujui tugas yang diajukan oleh advertiser sebelum ditayangkan ke worker.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-[180px] rounded-2xl"></div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white border border-emerald-100/40 rounded-2xl p-16 text-center bg-batik shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-2xl mx-auto mb-4">
            <Sparkles size={24} />
          </div>
          <h3 className="text-[16px] font-extrabold text-emerald-950 mb-1.5">Semua bersih!</h3>
          <p className="text-[13px] text-gray-500 font-medium">Tidak ada tugas yang menunggu review saat ini.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {tasks.map((task) => (
            <div key={task.id} className="bg-white border border-emerald-100/40 rounded-2xl p-5 md:p-6 shadow-sm flex flex-col gap-4 bg-batik animate-fade-in">
              {/* Upper Section */}
              <div className="flex justify-between items-start gap-4 flex-wrap">
                <div className="flex gap-3.5 items-center">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-lg shadow-sm shadow-emerald-500/5 shrink-0">
                    {getTaskCategoryIcon(task.category)}
                  </div>
                  <div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-violet-50 text-violet-600 border border-violet-100/30 mb-1">
                      {getTaskCategoryLabel(task.category)}
                    </span>
                    <h3 className="text-[14px] font-extrabold text-emerald-950 leading-snug">{task.title}</h3>
                    <p className="text-[10px] text-gray-400 font-semibold mt-1">Diajukan oleh: <span className="text-gray-600 font-extrabold">{task.creator?.name}</span></p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Total Budget</p>
                  <p className="text-lg font-black text-emerald-600 mt-0.5">{formatCurrency(task.totalBudget)}</p>
                  <p className="text-[10px] text-gray-500 font-semibold mt-1">
                    {task.totalSlots} Slot × {formatCurrency(task.pricePerWorker)}
                  </p>
                </div>
              </div>

              {/* Detail Section */}
              <div className="bg-emerald-50/20 border border-emerald-100/20 rounded-2xl p-4 text-[13px] leading-relaxed text-gray-600">
                <p className="font-extrabold text-emerald-950 mb-1 flex items-center gap-1.5"><Globe size={14} className="text-emerald-600" /> URL Target:</p>
                <a href={task.targetUrl} target="_blank" rel="noopener noreferrer" className="text-violet-600 hover:text-violet-700 hover:underline font-bold break-all inline-block mb-3">
                  {task.targetUrl}
                </a>

                <p className="font-extrabold text-emerald-950 mb-1 flex items-center gap-1.5"><ClipboardList size={14} className="text-emerald-600" /> Instruksi:</p>
                <p className="white-space-pre-wrap font-medium">{task.instructions}</p>
              </div>

              {/* Moderation Controls */}
              {reviewingTaskId !== task.id ? (
                <div className="flex gap-2.5 justify-end">
                  <button
                    onClick={() => setReviewingTaskId(task.id)}
                    className="px-4 py-2 text-[12px] font-extrabold rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 transition-colors shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <X size={13} />
                    <span>Tolak Tugas</span>
                  </button>
                  <button
                    onClick={() => handleModeration(task.id, "approve")}
                    className="px-4 py-2 text-[12px] font-extrabold rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:shadow-md transition-all shadow-sm cursor-pointer border-none flex items-center gap-1.5"
                    disabled={submitting}
                  >
                    <Check size={13} />
                    <span>Setujui Tugas</span>
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50/30 border border-emerald-100/30 p-4 rounded-2xl flex flex-col gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-emerald-950 uppercase tracking-wider mb-2">Alasan Penolakan Tugas (Wajib)</label>
                    <textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Contoh: Link target rusak, instruksi tidak jelas, atau melanggar ketentuan..."
                      className="w-full p-3 bg-white border border-emerald-100/40 rounded-xl text-[13px] text-emerald-950 font-medium placeholder-gray-400 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all resize-none h-20"
                      required
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => { setReviewingTaskId(null); setRejectReason("") }}
                      className="px-3.5 py-1.5 text-[11px] font-extrabold rounded-xl border border-emerald-100 bg-white hover:bg-emerald-50 text-gray-600 transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      onClick={() => handleModeration(task.id, "reject")}
                      className="px-4 py-1.5 text-[11px] font-extrabold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-sm cursor-pointer border-none"
                      disabled={submitting}
                    >
                      <span className="flex items-center gap-1.5"><X size={12} /> Kirim Penolakan & Refund</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
