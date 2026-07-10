"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency, formatDateTime } from "@/lib/utils"
import { Coins, CreditCard, Eye, Check, X } from "lucide-react"

export default function AdminTopupsPage() {
  const [topups, setTopups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [adminDanaNumber, setAdminDanaNumber] = useState("0812-3456-7890")
  const [danaInput, setDanaInput] = useState("0812-3456-7890")
  const [savingDana, setSavingDana] = useState(false)

  useEffect(() => {
    loadPendingTopups()
    loadConfig()
  }, [])

  async function loadConfig() {
    try {
      const res = await fetch("/api/admin/ingress-verification/config")
      const data = await res.json()
      if (data.adminDanaNumber) {
        setAdminDanaNumber(data.adminDanaNumber)
        setDanaInput(data.adminDanaNumber)
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleSaveDana() {
    if (!danaInput.trim()) {
      toast.error("Nomor DANA tidak boleh kosong")
      return
    }
    setSavingDana(true)
    try {
      const res = await fetch("/api/admin/ingress-verification/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminDanaNumber: danaInput }),
      })
      const data = await res.json()
      if (res.ok) {
        setAdminDanaNumber(data.adminDanaNumber)
        toast.success("Nomor DANA Admin berhasil diperbarui!")
      } else {
        toast.error(data.message || "Gagal memperbarui nomor DANA")
      }
    } catch (e) {
      console.error(e)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setSavingDana(false)
    }
  }

  async function loadPendingTopups() {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/ingress-verification")
      const data = await res.json()
      if (Array.isArray(data)) {
        setTopups(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleAction(topupId: string, userId: string, amount: number, action: "approve" | "reject") {
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/ingress-verification/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topupId, userId, amount, action }),
      })

      const data = await res.json()

      if (res.ok) {
        toast.success(action === "approve" ? "Top up berhasil disetujui!" : "Top up ditolak!")
        setTopups(topups.filter((t) => t.id !== topupId))
      } else {
        toast.error(data.message || "Gagal memproses tindakan")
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
        <h1 className="text-xl font-extrabold text-white tracking-tight">Approval Top Up</h1>
        <p className="text-[13px] text-slate-400 mt-1 font-medium">
          Konfirmasi bukti transfer masuk dan setujui penambahan saldo akun member secara manual.
        </p>
      </div>

      {/* Settings Card */}
      <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm mb-6 bg-batik animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-[12px] font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider">
              ⚙️ Pengaturan Nomor DANA Pembayaran
            </h2>
            <p className="text-[13px] text-slate-400 font-medium mt-1">
              Nomor DANA Admin aktif saat ini:{" "}
              <span className="font-extrabold text-emerald-400">{adminDanaNumber}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative flex-1 md:w-56">
              <input
                type="text"
                value={danaInput}
                onChange={(e) => setDanaInput(e.target.value)}
                placeholder="0812-3456-7890"
                className="w-full px-4 py-2.5 bg-slate-900 border border-emerald-500/15 rounded-lg text-[13px] text-white font-extrabold outline-none focus:border-emerald-500 focus:bg-slate-900 transition-all h-11"
              />
            </div>
            <button
              onClick={handleSaveDana}
              disabled={savingDana}
              className="px-5 py-2.5 text-[12px] font-extrabold rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white transition-all shadow-sm cursor-pointer border-none h-11 flex items-center justify-center min-w-[140px]"
            >
              {savingDana ? "Menyimpan..." : "Simpan Nomor"}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-[180px] rounded-lg"></div>
          ))}
        </div>
      ) : topups.length === 0 ? (
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-16 text-center bg-batik shadow-sm">
          <div className="w-16 h-16 rounded-lg bg-emerald-500/100/100/100/100/100/10 text-emerald-400 flex items-center justify-center font-bold text-2xl mx-auto mb-4">
            <Coins size={24} />
          </div>
          <h3 className="text-[16px] font-extrabold text-white mb-1.5">Semua bersih!</h3>
          <p className="text-[13px] text-slate-400 font-medium">Tidak ada permintaan top up pending saat ini.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {topups.map((topup) => (
            <div key={topup.id} className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm flex flex-col gap-4 bg-batik animate-fade-in">
              <div className="flex justify-between items-start gap-4 flex-wrap">
                <div>
                  <h3 className="text-[14px] font-extrabold text-white leading-snug">{topup.user?.name}</h3>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">{topup.user?.email}</p>
                  <p className="text-[10px] text-slate-400 font-semibold mt-2.5">Diajukan: {formatDateTime(topup.createdAt)}</p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Jumlah Top Up</p>
                  <p className="text-lg font-black text-emerald-400 mt-0.5">{formatCurrency(topup.amount)}</p>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-violet-500/100/100/100/100/10 text-violet-400 border border-violet-100/30 mt-1">
                    {topup.method}
                  </span>
                </div>
              </div>

              <div className="h-px bg-emerald-500/100/100/100/100/15/20 w-full" />

              <div className="grid grid-cols-1 md:grid-cols-[1fr_160px] gap-4 items-center">
                {/* Transfer Info */}
                <div className="bg-emerald-500/100/100/100/100/10/20 border border-emerald-500/10 rounded-lg p-4 text-[13px] leading-relaxed text-slate-300">
                  <p className="font-extrabold text-white mb-2 flex items-center gap-1.5"><CreditCard size={14} className="text-emerald-400" /> Detail Pengirim Transfer:</p>
                  <div className="grid grid-cols-[110px_1fr] gap-x-2 gap-y-1 font-semibold text-slate-300">
                    <span>Nama Rekening:</span>
                    <strong className="text-white">{topup.accountName || "-"}</strong>
                    <span>Nomor Rekening:</span>
                    <strong className="text-white">{topup.accountNumber || "-"}</strong>
                    <span>Bank Tujuan:</span>
                    <strong className="text-white">{topup.bankName || "-"}</strong>
                  </div>
                </div>

                {/* Proof Image */}
                {topup.proofUrl ? (
                  <a href={topup.proofUrl} target="_blank" rel="noopener noreferrer" className="block border border-emerald-500/15 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow group shrink-0 w-full">
                    <img src={topup.proofUrl} alt="Bukti Transfer" className="w-full h-24 object-cover block group-hover:scale-105 transition-transform duration-200" />
                    <span className="block bg-emerald-500/100/100/100/100/10/50 text-center text-[10px] font-extrabold py-1.5 text-emerald-400 transition-colors group-hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/15/50 flex items-center justify-center gap-1.5"><Eye size={12} /> Lihat Bukti</span>
                  </a>
                ) : (
                  <div className="h-24 bg-emerald-500/100/100/100/100/10/10 border border-emerald-500/10 border-dashed rounded-lg flex items-center justify-center text-[11px] font-bold text-slate-500 text-center p-3">
                    Tidak ada bukti terlampir
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 justify-end mt-2">
                <button
                  onClick={() => handleAction(topup.id, topup.userId, Number(topup.amount), "reject")}
                  className="px-4 py-2 text-[12px] font-extrabold rounded-lg border border-red-200 bg-slate-900 hover:bg-red-500/100/100/100/100/100/100/100/100/100/10 text-red-400 transition-colors shadow-sm cursor-pointer flex items-center gap-1.5"
                  disabled={submitting}
                >
                  <X size={13} />
                  <span>Tolak</span>
                </button>
                <button
                  onClick={() => handleAction(topup.id, topup.userId, Number(topup.amount), "approve")}
                  className="px-4 py-2 text-[12px] font-extrabold rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:shadow-md transition-all shadow-sm cursor-pointer border-none flex items-center gap-1.5"
                  disabled={submitting}
                >
                  <Check size={13} />
                  <span>Setujui & Tambah Saldo</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

