"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency, formatDateTime, getTaskCategoryIcon, getTaskCategoryLabel } from "@/lib/utils"
import { Scale, Eye, MessageSquare, Check, X } from "lucide-react"

export default function AdminAppealsPage() {
  const [appeals, setAppeals] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [reviewingId, setReviewingId] = useState<string | null>(null)
  const [adminNote, setAdminNote] = useState("")

  useEffect(() => {
    loadPendingAppeals()
  }, [])

  async function loadPendingAppeals() {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/ticket-resolution")
      const data = await res.json()
      if (Array.isArray(data)) {
        setAppeals(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(appealId: string, decision: "APPROVE_WORKER" | "REJECT_WORKER") {
    if (!adminNote.trim()) {
      toast.error("Catatan resolusi wajib diisi!")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/ticket-resolution/${appealId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: adminNote }),
      })

      const data = await res.json()

      if (res.ok) {
        toast.success(decision === "APPROVE_WORKER" ? "Banding diterima! Saldo dibayarkan ke worker." : "Banding ditolak!")
        setAppeals(appeals.filter((a) => a.id !== appealId))
        setReviewingId(null)
        setAdminNote("")
      } else {
        toast.error(data.message || "Gagal memproses keputusan")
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
        <h1 className="text-xl font-extrabold text-emerald-950 tracking-tight">Penyelesaian Banding</h1>
        <p className="text-[13px] text-gray-500 mt-1 font-medium">
          Selesaikan perselisihan antara worker dan advertiser secara adil.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-[180px] rounded-2xl"></div>
          ))}
        </div>
      ) : appeals.length === 0 ? (
        <div className="bg-white border border-emerald-100/40 rounded-2xl p-16 text-center bg-batik shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-2xl mx-auto mb-4">
            <Scale size={24} />
          </div>
          <h3 className="text-[16px] font-extrabold text-emerald-950 mb-1.5">Semua bersih!</h3>
          <p className="text-[13px] text-gray-500 font-medium">Tidak ada pengajuan banding pending saat ini.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {appeals.map((appeal) => (
            <div key={appeal.id} className="bg-white border border-emerald-100/40 rounded-2xl p-5 md:p-6 shadow-sm flex flex-col gap-4 bg-batik animate-fade-in">
              {/* Task Details */}
              <div className="flex justify-between items-start gap-4 flex-wrap">
                <div className="flex gap-3.5 items-center">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-lg shadow-sm shadow-emerald-500/5 shrink-0">
                    {getTaskCategoryIcon(appeal.submission.task?.category)}
                  </div>
                  <div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-violet-50 text-violet-600 border border-violet-100/30 mb-1">
                      {getTaskCategoryLabel(appeal.submission.task?.category)}
                    </span>
                    <h3 className="text-[14px] font-extrabold text-emerald-950 leading-snug">{appeal.submission.task?.title}</h3>
                    <p className="text-[10px] text-gray-400 font-semibold mt-1 flex items-center gap-1.5 flex-wrap">
                      <span>Worker: <span className="text-gray-600 font-extrabold">{appeal.worker?.name}</span> ({appeal.worker?.email})</span>
                      <span className="text-gray-300">|</span>
                      <span>Advertiser: <span className="text-gray-600 font-extrabold">{appeal.submission.task?.creator?.name}</span> ({appeal.submission.task?.creator?.email})</span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Bayaran Terkait</p>
                  <p className="text-lg font-black text-emerald-600 mt-0.5">{formatCurrency(appeal.submission.task?.pricePerWorker)}</p>
                  <p className="text-[10px] text-gray-500 font-semibold mt-1">Diajukan: {formatDateTime(appeal.createdAt)}</p>
                </div>
              </div>

              <div className="h-px bg-emerald-100/20 w-full" />

              {/* Arguments Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-red-500/[0.03] border border-red-500/10 rounded-2xl p-4 text-[13px] leading-relaxed">
                  <p className="font-extrabold text-red-600 mb-1.5 flex items-center gap-1.5"><X size={14} /> Alasan Penolakan Advertiser:</p>
                  <p className="text-gray-600 font-semibold italic">
                    "{appeal.submission?.rejectionReason || "Tidak ada keterangan"}"
                  </p>
                </div>

                <div className="bg-emerald-500/[0.03] border border-emerald-500/10 rounded-2xl p-4 text-[13px] leading-relaxed">
                  <p className="font-extrabold text-emerald-600 mb-1.5 flex items-center gap-1.5"><Scale size={14} /> Alasan Banding Worker:</p>
                  <p className="text-gray-600 font-semibold">
                    "{appeal.workerReason}"
                  </p>
                </div>
              </div>

              {/* Screenshot & Note */}
              <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] gap-4 items-center">
                {appeal.submission?.screenshotUrl ? (
                  <a href={appeal.submission.screenshotUrl} target="_blank" rel="noopener noreferrer" className="block border border-emerald-100/30 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group shrink-0 w-full">
                    <img src={appeal.submission.screenshotUrl} alt="Bukti screenshot" className="w-full h-24 object-cover block group-hover:scale-105 transition-transform duration-200" />
                    <span className="block bg-emerald-50/50 text-center text-[10px] font-extrabold py-1.5 text-emerald-700 transition-colors group-hover:bg-emerald-100/50">Lihat Bukti</span>
                  </a>
                ) : (
                  <div className="h-24 bg-emerald-50/10 border border-emerald-100/20 border-dashed rounded-2xl flex items-center justify-center text-[11px] font-bold text-gray-400 text-center p-3">
                    Tidak ada bukti
                  </div>
                )}

                <div className="bg-emerald-50/20 border border-emerald-100/20 rounded-2xl p-4 text-[13px] leading-relaxed text-gray-600">
                  <p className="font-extrabold text-emerald-950 mb-1 flex items-center gap-1.5"><MessageSquare size={14} className="text-emerald-600" /> Catatan Pengerjaan Worker:</p>
                  <p className="font-semibold text-gray-600 mt-1 italic">
                    {appeal.submission?.note || "Tidak ada catatan"}
                  </p>
                </div>
              </div>

              {/* Action Resolution Area */}
              {reviewingId !== appeal.id ? (
                <div className="flex gap-2.5 justify-end">
                  <button
                    onClick={() => { setReviewingId(appeal.id); setAdminNote("") }}
                    className="px-4 py-2 text-[12px] font-extrabold rounded-xl border border-emerald-200 bg-white hover:bg-emerald-50 text-gray-600 transition-colors shadow-sm cursor-pointer"
                    disabled={submitting}
                  >
                    Tinjau Banding
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50/30 border border-emerald-100/30 p-4 rounded-2xl flex flex-col gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-emerald-950 uppercase tracking-wider mb-2">Catatan Resolusi Admin (Wajib diisi untuk kejelasan)</label>
                    <textarea
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Jelaskan alasan keputusan Anda (misal: Bukti screenshot valid dan sesuai instruksi, atau bukti screenshot palsu)..."
                      className="w-full p-3 bg-white border border-emerald-100/40 rounded-xl text-[13px] text-emerald-950 font-medium placeholder-gray-400 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all resize-none h-20"
                      rows={2}
                      required
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => { setReviewingId(null); setAdminNote("") }}
                      className="px-3.5 py-1.5 text-[11px] font-extrabold rounded-xl border border-emerald-100 bg-white hover:bg-emerald-50 text-gray-600 transition-colors cursor-pointer"
                      disabled={submitting}
                    >
                      Batal
                    </button>
                    <button
                      onClick={() => handleAction(appeal.id, "REJECT_WORKER")}
                      className="px-4 py-1.5 text-[11px] font-extrabold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-sm cursor-pointer border-none"
                      disabled={submitting}
                    >
                      <span className="flex items-center gap-1.5"><X size={12} /> Memihak Advertiser (Tolak Banding)</span>
                    </button>
                    <button
                      onClick={() => handleAction(appeal.id, "APPROVE_WORKER")}
                      className="px-4 py-1.5 text-[11px] font-extrabold rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:shadow-md transition-all shadow-sm cursor-pointer border-none"
                      disabled={submitting}
                    >
                      <span className="flex items-center gap-1.5"><Check size={12} /> Memihak Worker (Bayar Worker)</span>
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

