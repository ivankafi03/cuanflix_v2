"use client"

import React, { useEffect, useState } from "react"
import { Crown, Coins, Film, ShieldCheck, ArrowRight, Loader2 } from "lucide-react"
import toast from "react-hot-toast"
import Link from "next/link"
import { formatCurrency } from "@/lib/utils"

export default function VipPage() {
  const [loading, setLoading] = useState(true)
  const [buying, setBuying] = useState(false)
  const [selectedPackageId, setSelectedPackageId] = useState<"3days" | "7days" | "30days">("3days")
  const [status, setStatus] = useState<{
    energy: number
    earnedToday: number
    balance: number
    vipUntil: string | null
    isVip: boolean
    vipPricingScheme?: "SCHEME_A" | "SCHEME_B"
  } | null>(null)

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/user/game/status")
      if (res.ok) {
        const data = await res.json()
        setStatus(data.status)
      } else {
        toast.error("Gagal mengambil status user")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
  }, [])

  const handleBuyVip = async () => {
    if (buying) return
    setBuying(true)
    try {
      const res = await fetch("/api/user/vip/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: selectedPackageId })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || "VIP Pass berhasil diaktifkan! 🌟")
        await fetchStatus()
      } else {
        toast.error(data.message || "Gagal mengaktifkan VIP Pass")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan sistem")
    } finally {
      setBuying(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
        <p className="text-sm text-slate-500 mt-2 font-medium">Memuat halaman VIP...</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto pb-12 select-none">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            VIP Pass Club 
            {status?.isVip ? (
              <span className="inline-flex items-center justify-center bg-amber-400 text-slate-950 p-1 px-2 rounded-full text-[10px] font-black tracking-widest gap-1 animate-pulse shadow-lg shadow-amber-400/20">
                <Crown size={12} className="fill-slate-950" />
                VIP MEMBER
              </span>
            ) : (
              <Crown className="w-6 h-6 text-amber-500 animate-bounce" />
            )}
          </h1>
          <p className="text-sm text-slate-500 mt-1">Dapatkan keuntungan eksklusif untuk mendulang cuan lebih cepat.</p>
        </div>
        <div className="bg-slate-900 border border-white/5 px-4 py-2 rounded-lg shadow-sm flex items-center gap-3">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saldo Anda</p>
            <p className="text-lg font-black text-emerald-400 leading-tight">
              {formatCurrency(status?.balance || 0)}
            </p>
          </div>
          <Link href="/dashboard/topup" className="bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-all no-underline">
            Top Up
          </Link>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        
        {/* VIP Premium Promo Card */}
        <div className="lg:col-span-3 flex flex-col justify-between bg-slate-950 rounded-lg p-4 md:p-4 border border-amber-500/30 relative overflow-hidden shadow-2xl">
          
          <div className="relative z-10">
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-amber-500/100/100/100/100/100/100/10 border border-amber-500/30 text-amber-400">
                PROMO MEMBER
              </span>
              {status?.isVip && (
                <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/100/100/100/100/100/100/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                  VIP AKTIF
                </span>
              )}
            </div>

            <h2 className="text-3xl font-extrabold text-white mt-4 tracking-tight leading-tight">
              VIP Pass Premium
            </h2>
            
            {/* Package Selector */}
            <div className="mt-6 mb-6">
              <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-3">Pilih Paket VIP Pass</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(status?.vipPricingScheme === "SCHEME_B"
                  ? [
                      { id: "3days", label: "3 Hari", price: "$1.00", costText: "$0.33 / hari", badge: "Populer" },
                      { id: "7days", label: "7 Hari", price: "$2.00", costText: "$0.29 / hari", badge: "Hemat 42%" },
                      { id: "30days", label: "30 Hari", price: "$5.00", costText: "$0.17 / hari", badge: "Hemat 50%" }
                    ]
                  : [
                      { id: "3days", label: "3 Hari", price: "$0.50", costText: "$0.17 / hari", badge: "Populer" },
                      { id: "7days", label: "7 Hari", price: "$1.00", costText: "$0.14 / hari", badge: "Hemat 16%" },
                      { id: "30days", label: "30 Hari", price: "$3.00", costText: "$0.10 / hari", badge: "Hemat 40%" }
                    ]
                ).map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackageId(pkg.id as any)}
                      className={`flex flex-col justify-between p-4 rounded-lg border text-left transition-all relative overflow-hidden cursor-pointer ${
                        isSelected
                          ? "bg-amber-500/100/100/100/100/100/100/10 border-amber-500 shadow-lg shadow-amber-500/5"
                          : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      {pkg.badge && (
                        <span className="absolute right-3 top-3 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/100/100/100/100/100/100 text-slate-950">
                          {pkg.badge}
                        </span>
                      )}
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Durasi</p>
                        <p className="text-sm font-extrabold text-white mt-1">{pkg.label}</p>
                      </div>
                      <div className="mt-5">
                        <p className="text-lg font-black text-amber-400 leading-none">{pkg.price}</p>
                        <p className="text-[9px] font-semibold text-slate-500 mt-1">{pkg.costText}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              Tingkatkan status akun Anda menjadi VIP untuk membuka seluruh koleksi film box office premium dan klaim reward menonton harian.
            </p>

            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-500/100/100/100/100/100/100/10 border border-amber-500/20 text-amber-400 rounded-lg mt-0.5">
                  <Film className="w-5 h-5 shrink-0" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white leading-tight">Akses Film Premium</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tonton seluruh koleksi film box office premium terlengkap di katalog CuanFlix Cinema tanpa batasan.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-500/100/100/100/100/100/100/10 border border-amber-500/20 text-amber-400 rounded-lg mt-0.5">
                  <Coins className="w-5 h-5 shrink-0" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white leading-tight font-sans">Reward Saldo Menonton</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Dapatkan reward saldo tambahan sebesar $0.50 langsung ke dompet Anda setiap kali selesai menonton film.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-500/100/100/100/100/100/100/10 border border-amber-500/20 text-amber-400 rounded-lg mt-0.5">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white leading-tight">Bebas Gangguan Iklan</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Nikmati sensasi menonton film favorit secara lancar tanpa adanya jeda iklan pop-up atau pengalihan sponsor.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 relative z-10">
            <div className="flex justify-between items-center mb-4">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Harga Tiket</p>
                <p className="text-2xl font-black text-amber-400 leading-none mt-1">
                  {status?.vipPricingScheme === "SCHEME_B"
                    ? (selectedPackageId === "3days" ? "$1.00" : selectedPackageId === "7days" ? "$2.00" : "$5.00")
                    : (selectedPackageId === "3days" ? "$0.50" : selectedPackageId === "7days" ? "$1.00" : "$3.00")
                  }
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Durasi Aktif</p>
                <p className="text-sm font-bold text-white leading-none mt-1.5 text-right">
                  {selectedPackageId === "3days" ? "3 Hari" : selectedPackageId === "7days" ? "7 Hari" : "30 Hari"} Penuh
                </p>
              </div>
            </div>

            <button
              onClick={handleBuyVip}
              disabled={buying}
              className="w-full py-4 px-6 rounded-lg bg-slate-950 hover:bg-black text-amber-400 hover:text-amber-300 font-extrabold text-sm border border-amber-500/30 hover:border-amber-400/50 shadow-xl shadow-amber-500/5 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {buying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sedang Memproses...</span>
                </>
              ) : (
                <>
                  <span>Beli VIP Pass Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </div>
        </div>

        {/* Current VIP Status details card */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="bg-slate-950 border border-amber-500/20 rounded-lg p-4 shadow-xl flex flex-col justify-between h-full text-white">
            <div>
              <h3 className="text-sm font-extrabold text-amber-400 uppercase tracking-wider mb-4">
                Status VIP Anda
              </h3>

              {status?.isVip ? (
                <div className="bg-slate-900 border border-amber-500/30 rounded-lg p-4 flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-amber-400 flex items-center justify-center text-slate-950 shadow-md shadow-amber-400/20 mb-3 animate-pulse">
                    <Crown className="w-6 h-6 fill-slate-950 text-slate-950" />
                  </div>
                  <h4 className="text-base font-extrabold text-amber-400 leading-snug">VIP Aktif!</h4>
                  <p className="text-xs text-slate-300 mt-1 max-w-[200px]">
                    Anda sedang menikmati semua keuntungan keanggotaan VIP CuanFlix.
                  </p>
                  <div className="w-full mt-4 pt-3 border-t border-amber-500/20 flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Aktif Sampai:</span>
                      <span className="font-bold text-amber-400">
                        {status?.vipUntil ? new Date(status.vipUntil).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }) : "-"}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-slate-500 mb-3">
                    <Crown className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-extrabold text-slate-400 leading-snug">VIP Belum Aktif</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Aktifkan VIP Pass untuk membuka akses katalog film premium.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-4">
              <div className="border-t border-slate-900 pt-4">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                  Informasi Tambahan
                </span>
                <ul className="text-xs text-slate-400 pl-4 list-disc space-y-1.5 mt-2 font-medium">
                  <li>Pembelian VIP Pass tidak dapat dibatalkan.</li>
                  <li>Dapat dibeli berkali-kali untuk memperpanjang durasi (kelipatan 3 hari).</li>
                  <li>Membantu menjaga akun Anda tetap aktif agar terhindar dari potongan biaya akun pasif.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
