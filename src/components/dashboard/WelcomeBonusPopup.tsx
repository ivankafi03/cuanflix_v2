"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Sparkles, Coins, ArrowRight, X } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

export default function WelcomeBonusPopup() {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [data, setData] = useState<{
    minWithdrawFirst: number
    minWithdrawSubsequent: number
    isFirstTime: boolean
  } | null>(null)

  useEffect(() => {
    // Check if dismissed in localStorage
    const dismissed = localStorage.getItem("cuanflix_welcome_popup_dismissed")
    if (dismissed === "true") return

    // Fetch config
    fetch("/api/wallet/withdraw/config")
      .then(res => res.json())
      .then(configData => {
        setData(configData)
        if (configData.isFirstTime) {
          setIsOpen(true)
        }
      })
      .catch(err => console.error("Error loading welcome popup data:", err))
  }, [])

  if (!isOpen || !data) return null

  const handleClose = () => {
    localStorage.setItem("cuanflix_welcome_popup_dismissed", "true")
    setIsOpen(false)
  }

  const handleWithdrawClick = () => {
    handleClose()
    router.push("/dashboard/withdraw")
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-emerald-950/30 backdrop-blur-md select-none transition-all duration-300">
      <div className="relative w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl border border-emerald-100/60 shadow-[0_25px_50px_-12px_rgba(4,120,87,0.15)] p-6 md:p-8 text-center overflow-hidden animate-in fade-in zoom-in duration-300">
        {/* Decorative background lights */}
        <div className="absolute -top-12 -left-12 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
        <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />

        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
        >
          <X size={20} />
        </button>

        {/* Gift Icon Header */}
        <div className="mx-auto w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
          <Sparkles size={32} className="text-emerald-600" />
        </div>

        {/* Title */}
        <h2 className="text-xl font-extrabold text-emerald-950 tracking-tight mb-2">
          Selamat Datang di CuanFlix!
        </h2>
        <p className="text-[13px] text-gray-500 font-medium mb-6 px-2">
          Akun Anda telah berhasil dibuat dan kami telah menambahkan bonus saldo awal pendaftaran langsung ke dompet Anda!
        </p>

        {/* Card info */}
        <div className="bg-emerald-50/50 border border-emerald-100/50 rounded-2xl p-5 mb-6 text-left">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center shadow-sm">
              <Coins size={18} />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Bonus Pendaftaran</span>
              <span className="text-lg font-black text-emerald-700">{formatCurrency(data.minWithdrawFirst)}</span>
            </div>
          </div>
          
          <div className="space-y-2.5 pt-2.5 border-t border-emerald-100/50 text-[11px] text-slate-600 font-medium">
            <p className="flex items-start gap-1.5">
              <span className="text-emerald-500 font-bold">✓</span>
              <span>Saldo bonus ini <strong className="text-emerald-700">dapat langsung dicairkan</strong> ke rekening Anda sekarang juga!</span>
            </p>
            <p className="flex items-start gap-1.5">
              <span className="text-emerald-500 font-bold">✓</span>
              <span>Batas minimal penarikan pertama adalah sebesar <strong>{formatCurrency(data.minWithdrawFirst)}</strong>.</span>
            </p>
            <p className="flex items-start gap-1.5 text-gray-400">
              <span className="text-gray-400 font-bold">•</span>
              <span>Penarikan selanjutnya berlaku batas minimal reguler sebesar {formatCurrency(data.minWithdrawSubsequent)}.</span>
            </p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={handleWithdrawClick}
            className="flex items-center justify-center gap-2 w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-500/20 hover:from-emerald-600 hover:to-emerald-700 transition-all cursor-pointer"
          >
            Tarik Saldo Sekarang
            <ArrowRight size={14} />
          </button>
          <button
            onClick={handleClose}
            className="w-full py-2.5 text-gray-500 hover:text-gray-700 font-bold text-xs hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
          >
            Nanti Saja, Saya Ingin Jelajah
          </button>
        </div>
      </div>
    </div>
  )
}
