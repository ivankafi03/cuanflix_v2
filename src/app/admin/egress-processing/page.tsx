"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency, formatDateTime } from "@/lib/utils"
import { Wallet, Coins, Eye, Check, X } from "lucide-react"

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [reviewingId, setReviewingId] = useState<string | null>(null)
  const [adminNote, setAdminNote] = useState("")
  const [minWithdraw, setMinWithdraw] = useState(50000)
  const [minWithdrawInput, setMinWithdrawInput] = useState("50")
  const [savingConfig, setSavingConfig] = useState(false)

  useEffect(() => {
    loadPendingWithdrawals()
    loadConfig()
  }, [])

  async function loadConfig() {
    try {
      const res = await fetch("/api/admin/egress-processing/config")
      const data = await res.json()
      if (data.minWithdraw !== undefined) {
        setMinWithdraw(data.minWithdraw)
        setMinWithdrawInput((data.minWithdraw / 1000).toString())
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleSaveConfig() {
    const val = parseFloat(minWithdrawInput)
    if (isNaN(val) || val < 1.0) {
      toast.error("Minimal withdraw tidak boleh kurang dari $1.00")
      return
    }
    setSavingConfig(true)
    try {
      const res = await fetch("/api/admin/egress-processing/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minWithdraw: Math.round(val * 1000) }),
      })
      const data = await res.json()
      if (res.ok) {
        setMinWithdraw(data.minWithdraw)
        toast.success("Batas minimal withdraw berhasil diperbarui!")
      } else {
        toast.error(data.message || "Gagal memperbarui batas minimal")
      }
    } catch (e) {
      console.error(e)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setSavingConfig(false)
    }
  }

  async function loadPendingWithdrawals() {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/egress-processing")
      const data = await res.json()
      if (Array.isArray(data)) {
        setWithdrawals(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(withdrawalId: string, action: "approve" | "reject") {
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/egress-processing/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ withdrawalId, action, adminNote }),
      })

      const data = await res.json()

      if (res.ok) {
        toast.success(action === "approve" ? "Withdrawal disetujui!" : "Withdrawal ditolak!")
        setWithdrawals(withdrawals.filter((w) => w.id !== withdrawalId))
        setReviewingId(null)
        setAdminNote("")
      } else {
        toast.error(data.message || "Gagal memproses withdraw")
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
        <h1 className="text-xl font-extrabold text-emerald-950 tracking-tight">Approval Withdraw</h1>
        <p className="text-[13px] text-gray-500 mt-1 font-medium">
          Tinjau permintaan pencairan dana member dan konfirmasi setelah transfer berhasil dikirim.
        </p>
      </div>

      {/* Settings Card */}
      <div className="bg-white border border-emerald-100/40 rounded-2xl p-5 md:p-6 shadow-sm mb-6 bg-batik animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-[12px] font-extrabold text-emerald-950 flex items-center gap-1.5 uppercase tracking-wider">
              Pengaturan Batas Penarikan
            </h2>
            <p className="text-[13px] text-gray-500 font-medium mt-1">
              Batas minimal pencairan dana member saat ini:{" "}
              <span className="font-extrabold text-emerald-600">{formatCurrency(minWithdraw)}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative flex-1 md:w-48">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-extrabold text-gray-400">$</span>
              <input
                type="number"
                step="0.01"
                value={minWithdrawInput}
                onChange={(e) => setMinWithdrawInput(e.target.value)}
                placeholder="50"
                className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-emerald-100/40 rounded-xl text-[13px] text-emerald-950 font-extrabold outline-none focus:border-emerald-500 focus:bg-white transition-all h-11"
              />
            </div>
            <button
              onClick={handleSaveConfig}
              disabled={savingConfig}
              className="px-5 py-2.5 text-[12px] font-extrabold rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white transition-all shadow-sm cursor-pointer border-none h-11 flex items-center justify-center min-w-[140px]"
            >
              {savingConfig ? "Menyimpan..." : "Simpan Batas"}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-[180px] rounded-2xl"></div>
          ))}
        </div>
      ) : withdrawals.length === 0 ? (
        <div className="bg-white border border-emerald-100/40 rounded-2xl p-16 text-center bg-batik shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-2xl mx-auto mb-4">
            <Wallet size={24} />
          </div>
          <h3 className="text-[16px] font-extrabold text-emerald-950 mb-1.5">Semua bersih!</h3>
          <p className="text-[13px] text-gray-500 font-medium">Tidak ada permintaan withdraw pending saat ini.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {withdrawals.map((w) => (
            <div key={w.id} className="bg-white border border-emerald-100/40 rounded-2xl p-5 md:p-6 shadow-sm flex flex-col gap-4 bg-batik animate-fade-in">
              <div className="flex justify-between items-start gap-4 flex-wrap">
                <div>
                  <h3 className="text-[14px] font-extrabold text-emerald-950 leading-snug">{w.user?.name}</h3>
                  <p className="text-[10px] text-gray-400 font-semibold mt-1">{w.user?.email}</p>
                  <p className="text-[10px] text-gray-500 font-semibold mt-2.5">Diajukan: {formatDateTime(w.createdAt)}</p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Jumlah Withdraw</p>
                  <p className="text-lg font-black text-red-500 mt-0.5">{formatCurrency(w.amount)}</p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-amber-50 text-amber-600 border border-amber-100/30 mt-1">
                    {w.method}
                  </span>
                </div>
              </div>

              <div className="h-px bg-emerald-100/20 w-full" />

              {/* Destination Bank Info */}
              <div className="bg-emerald-50/20 border border-emerald-100/20 rounded-2xl p-4 text-[13px] leading-relaxed text-gray-600">
                <p className="font-extrabold text-emerald-950 mb-2 flex items-center gap-1.5"><Coins size={14} className="text-emerald-600" /> Tujuan Pengiriman Dana:</p>
                <div className="grid grid-cols-[110px_1fr] gap-x-2 gap-y-1 font-semibold text-gray-600">
                  <span>Nama Penerima:</span>
                  <strong className="text-emerald-950">{w.recipientName}</strong>
                  <span>Nomor Rekening:</span>
                  <strong className="text-emerald-950">{w.accountNumber}</strong>
                  <span>Bank/E-Wallet:</span>
                  <strong className="text-emerald-950">{w.bankName || "-"}</strong>
                </div>
              </div>

              {reviewingId !== w.id ? (
                <div className="flex gap-2.5 justify-end">
                  <button
                    onClick={() => { setReviewingId(w.id); setAdminNote("") }}
                    className="px-4 py-2 text-[12px] font-extrabold rounded-xl border border-emerald-200 bg-white hover:bg-emerald-50 text-gray-600 transition-colors shadow-sm cursor-pointer"
                    disabled={submitting}
                  >
                    Proses Review
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50/30 border border-emerald-100/30 p-4 rounded-2xl flex flex-col gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-emerald-950 uppercase tracking-wider mb-2">Catatan Admin / Bukti Transfer (Opsional)</label>
                    <input
                      type="text"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Masukkan No Ref transfer atau alasan jika ditolak..."
                      className="w-full p-3 bg-white border border-emerald-100/40 rounded-xl text-[13px] text-emerald-950 font-medium placeholder-gray-400 outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all h-11"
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
                      onClick={() => handleAction(w.id, "reject")}
                      className="px-4 py-1.5 text-[11px] font-extrabold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shadow-sm cursor-pointer border-none flex items-center gap-1.5"
                      disabled={submitting}
                    >
                      <X size={13} />
                      <span>Tolak & Refund Saldo</span>
                    </button>
                    <button
                      onClick={() => handleAction(w.id, "approve")}
                      className="px-4 py-1.5 text-[11px] font-extrabold rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:shadow-md transition-all shadow-sm cursor-pointer border-none flex items-center gap-1.5"
                      disabled={submitting}
                    >
                      <Check size={13} />
                      <span>Setujui & Selesaikan</span>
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

