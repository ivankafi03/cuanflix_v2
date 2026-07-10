"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { formatDateTime } from "@/lib/utils"
import { CheckCircle2, XCircle, Image as ImageIcon } from "lucide-react"

interface Props {
  submission: {
    id: string
    worker: {
      name: string
      email: string
    }
    status: string
    screenshotUrl: string | null
    note: string | null
    rejectionReason: string | null
    submittedAt: string | Date | null
  }
}

export function SubmissionReviewItem({ submission }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [rejectReason, setRejectReason] = useState("")

  async function handleReview(action: "APPROVE" | "REJECT") {
    if (action === "REJECT" && !rejectReason.trim()) {
      toast.error("Alasan penolakan wajib diisi!")
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/submissions/${submission.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          rejectionReason: action === "REJECT" ? rejectReason : undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal memproses review")
      } else {
        toast.success(action === "APPROVE" ? "Pengerjaan disetujui!" : "Pengerjaan ditolak!")
        setShowRejectForm(false)
        setRejectReason("")
        router.refresh()
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan jaringan")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div 
      id={`submission-${submission.id}`}
      className="bg-slate-900 border border-white/5 rounded-lg p-4 flex flex-col gap-4 shadow-sm hover:shadow-md transition-all target:border-emerald-500 target:border-2 target:ring-4 target:ring-emerald-500/10"
    >
      {/* Header */}
      <div className="flex justify-between items-start gap-4 flex-wrap select-none">
        <div>
          <p className="text-sm font-extrabold text-slate-200 leading-tight">{submission.worker.name}</p>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">{submission.worker.email}</p>
          <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase tracking-wider">
            Dikirim: <span className="text-slate-600 font-extrabold">{submission.submittedAt ? formatDateTime(submission.submittedAt) : "-"}</span>
          </p>
        </div>

        <div>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-extrabold border uppercase tracking-wider ${
            submission.status === "APPROVED" || submission.status === "APPEAL_APPROVED" ? "bg-emerald-500/100/100/100/100/100/10 text-emerald-400 border-emerald-250/20" :
            submission.status === "REJECTED" || submission.status === "APPEAL_REJECTED" ? "bg-rose-50 text-rose-700 border-rose-250/20" :
            submission.status === "APPEALING" ? "bg-amber-500/100/100/100/100/100/10 text-amber-400 border-amber-250/20" : "bg-slate-900 text-slate-600 border-white/5"
          }`}>
            {submission.status === "PENDING" ? "Menunggu Review" :
             submission.status === "APPROVED" ? "Disetujui" :
             submission.status === "REJECTED" ? "Ditolak" :
             submission.status === "APPEALING" ? "Banding Diajukan" :
             submission.status === "APPEAL_APPROVED" ? "Banding Diterima" : "Banding Ditolak"}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-4">
        {submission.screenshotUrl ? (
          <a 
            href={submission.screenshotUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="block border border-white/5 rounded-lg overflow-hidden hover:opacity-90 transition-opacity max-w-[120px] h-[100px] shrink-0 shadow-sm"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={submission.screenshotUrl} alt="Screenshot bukti" className="w-full h-full object-cover block" />
          </a>
        ) : (
          <div className="w-[120px] h-[100px] bg-slate-900 rounded-lg flex items-center justify-center border border-white/5 shrink-0">
            <ImageIcon size={20} className="text-slate-400" />
          </div>
        )}

        <div className="flex flex-col justify-between min-w-0">
          <div>
            <p className="text-slate-400 text-[9px] font-bold uppercase tracking-wider select-none">Catatan Worker:</p>
            <p className={`text-xs text-slate-200 mt-1 font-semibold leading-relaxed break-words ${submission.note ? "" : "italic text-slate-400 font-medium"}`}>
              {submission.note || "Tidak ada catatan"}
            </p>
          </div>

          {submission.rejectionReason && (
            <div className="mt-3.5 p-3.5 bg-rose-50/40 border border-rose-100/50 rounded-lg">
              <p className="text-rose-700 text-[9px] font-bold uppercase tracking-wider select-none">Alasan Penolakan:</p>
              <p className="text-slate-300 text-xs mt-1 leading-normal font-medium">{submission.rejectionReason}</p>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      {submission.status === "PENDING" && (
        <div className="w-full border-t border-white/5 pt-3.5 flex gap-2 justify-end select-none">
          {!showRejectForm ? (
            <>
              <button
                type="button"
                onClick={() => setShowRejectForm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/5 rounded-lg text-xs font-black text-rose-600 hover:bg-rose-50/50 transition-all cursor-pointer bg-slate-900"
                disabled={loading}
              >
                <XCircle size={14} />
                <span>Tolak</span>
              </button>
              <button
                type="button"
                onClick={() => handleReview("APPROVE")}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-black shadow-sm shadow-emerald-600/10 transition-all cursor-pointer border-none"
                disabled={loading}
              >
                <CheckCircle2 size={14} />
                <span>Setujui & Bayar</span>
              </button>
            </>
          ) : (
            <div className="w-full flex flex-col gap-3 bg-slate-900/50 p-4 rounded-lg border border-white/5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-1">
                Tulis Alasan Penolakan (Wajib)
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Screenshot buram, nama akun berbeda dengan catatan, dll..."
                className="w-full px-4 py-3 bg-slate-900 text-slate-200 placeholder-slate-400 border border-white/5 rounded-lg text-xs focus:outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all resize-none font-medium leading-relaxed"
                rows={2}
                required
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => { setShowRejectForm(false); setRejectReason("") }}
                  className="px-3.5 py-2 border border-white/5 rounded-lg text-xs font-black text-slate-500 hover:bg-slate-700 transition-all cursor-pointer bg-slate-900"
                  disabled={loading}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleReview("REJECT")}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-black shadow-sm shadow-rose-600/10 transition-all cursor-pointer border-none"
                  disabled={loading}
                >
                  Kirim Penolakan
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
