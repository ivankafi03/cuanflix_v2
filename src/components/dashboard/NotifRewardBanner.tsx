"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { Bell, X, Zap, Coins, CheckCircle2, AlertTriangle, ExternalLink, RefreshCw } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

// Deteksi jenis browser
function detectBrowser(): "chrome" | "firefox" | "safari" | "edge" | "other" {
  if (typeof navigator === "undefined") return "other"
  const ua = navigator.userAgent
  if (ua.includes("Edg/")) return "edge"
  if (ua.includes("Chrome/")) return "chrome"
  if (ua.includes("Firefox/")) return "firefox"
  if (ua.includes("Safari/") && !ua.includes("Chrome")) return "safari"
  return "other"
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

const BROWSER_GUIDES: Record<string, { name: string; icon: string; instruction: string; hint: string }> = {
  chrome: {
    name: "Chrome",
    icon: "🔒",
    instruction: "Ketuk ikon 🔒 / settings di address bar → pilih \"Izin\" (atau \"Setelan Situs\") → aktifkan \"Notifikasi\".",
    hint: "Setelah mengizinkan, ketuk tombol Muat Ulang di bawah.",
  },
  edge: {
    name: "Edge",
    icon: "🔒",
    instruction: "Ketuk ikon 🔒 di address bar → \"Izin untuk situs ini\" → \"Notifikasi\" → \"Izinkan\".",
    hint: "Setelah mengizinkan, ketuk tombol Muat Ulang di bawah.",
  },
  firefox: {
    name: "Firefox",
    icon: "🛡️",
    instruction: "Ketuk ikon 🔒 di address bar → \"Izin Lainnya\" → \"Terima Notifikasi\" → \"Izinkan\".",
    hint: "Setelah mengizinkan, ketuk tombol Muat Ulang di bawah.",
  },
  safari: {
    name: "Safari",
    icon: "⚙️",
    instruction: "Ketuk menu \"Safari\" → \"Pengaturan untuk Situs Ini\" → \"Notifikasi\" → \"Izinkan\".",
    hint: "Setelah mengizinkan, ketuk tombol Muat Ulang di bawah.",
  },
  other: {
    name: "Browser",
    icon: "⚙️",
    instruction: "Buka Pengaturan browser → \"Izin Situs\" → \"Notifikasi\" → cari situs ini dan pilih \"Izinkan\".",
    hint: "Setelah mengizinkan, ketuk tombol Muat Ulang di bawah.",
  },
}

function BlockedPopover({ onClose }: { onClose: () => void }) {
  return (
    <>
      {/* Click-away overlay (transparent) to close popover */}
      <div 
        className="fixed inset-0 z-[998] cursor-default" 
        onClick={onClose} 
      />
      
      {/* The popover container */}
      <div
        className="absolute top-full right-0 z-[999] mt-2.5 w-[280px] bg-slate-900 border border-emerald-500/20/80 rounded-lg shadow-xl shadow-emerald-950/10 p-4 animate-popover-in-down"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-2.5">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <AlertTriangle size={12} className="text-amber-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold text-white leading-tight">Panduan Chrome</p>
            <p className="text-[9px] text-slate-500 font-medium leading-none mt-0.5 sm:hidden">Cara aktifkan izin notifikasi</p>
            <p className="text-[9px] text-slate-500 font-medium leading-none mt-0.5 hidden sm:block">Aktifkan dalam 2 langkah mudah</p>
          </div>
          <button
            onClick={onClose}
            className="w-5 h-5 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center cursor-pointer border-none shrink-0 transition-colors"
          >
            <X size={10} className="text-slate-500" />
          </button>
        </div>

        {/* Content - MOBILE ONLY */}
        <div className="block sm:hidden bg-emerald-500/100/100/100/100/100/10/30 border border-emerald-500/15 rounded-lg p-3 mb-2.5">
          <p className="text-[10px] font-extrabold text-emerald-300 mb-1.5 uppercase">Cara 1 (Melalui Alamat Web):</p>
          <ol className="text-[11px] text-white font-semibold space-y-1.5 list-decimal pl-3.5 leading-normal mb-3">
            <li>
              Ketuk ikon <span className="font-extrabold text-emerald-400">Setelan (Sliders/🔒)</span> di kiri alamat URL.
            </li>
            <li>
              Pilih menu <span className="font-extrabold text-emerald-400">"Izin"</span>.
            </li>
            <li>
              Aktifkan sakelar <span className="font-extrabold text-emerald-400">"Notifikasi"</span>.
            </li>
          </ol>

          <p className="text-[10px] font-extrabold text-emerald-300 mb-1.5 uppercase">Cara 2 (Melalui Setelan Chrome):</p>
          <ol className="text-[11px] text-white font-semibold space-y-1.5 list-decimal pl-3.5 leading-normal">
            <li>
              Ketuk ikon <span className="font-extrabold text-emerald-400">tiga titik (⋮)</span> di pojok kanan atas browser.
            </li>
            <li>
              Pilih <span className="font-extrabold text-emerald-400">"Setelan"</span> → <span className="font-extrabold text-emerald-400">"Setelan Situs"</span>.
            </li>
            <li>
              Pilih <span className="font-extrabold text-emerald-400">"Notifikasi"</span> → cari situs ini dan ubah menjadi <span className="text-emerald-400 font-extrabold">"Izinkan"</span>.
            </li>
          </ol>
        </div>

        {/* Content - DESKTOP ONLY */}
        <div className="hidden sm:block bg-emerald-500/100/100/100/100/100/10/30 border border-emerald-500/15 rounded-lg p-3 mb-2.5">
          <ol className="text-[11px] text-white font-semibold space-y-2 list-decimal pl-3.5 leading-normal">
            <li>
              Klik ikon <span className="font-extrabold text-emerald-400">🔒</span> atau <span className="font-extrabold text-emerald-400">Setelan</span> di kiri alamat URL browser.
            </li>
            <li>
              Aktifkan tombol sakelar <span className="font-extrabold text-emerald-400">"Notifikasi"</span> langsung di menu pop-up.
            </li>
          </ol>
        </div>

        {/* Action */}
        <button
          onClick={() => window.location.reload()}
          className="flex items-center justify-center gap-1.5 w-full py-2 bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 text-white font-extrabold text-[11px] rounded-lg transition-all shadow-sm shadow-emerald-500/20 cursor-pointer border-none"
        >
          <RefreshCw size={11} />
          Sudah Diaktifkan — Muat Ulang
        </button>

        {/* Arrow pointing to button */}
        <div className="absolute top-[-6px] right-[74px] sm:right-[120px] w-3 h-3 bg-slate-900 border-l border-t border-emerald-500/20/80 rotate-45" />
      </div>
    </>
  )
}

export default function NotifRewardBanner() {
  const { data: session } = useSession()
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [claimed, setClaimed] = useState(false)
  const [showBlockedModal, setShowBlockedModal] = useState(false)
  const [isBlocked, setIsBlocked] = useState(false)
  const [rewardAmount, setRewardAmount] = useState(200)
  const [rewardEnergy, setRewardEnergy] = useState(20)

  useEffect(() => {
    if (!session?.user) return
    if (typeof window === "undefined") return

    const dismissed = sessionStorage.getItem("notif_banner_dismissed")
    if (dismissed) return

    // Cek apakah sudah diblokir
    if (typeof Notification !== "undefined" && Notification.permission === "denied") {
      setIsBlocked(true)
      // Tetap tampilkan banner tapi dengan state "blocked"
      fetchRewardConfig()
      return
    }

    if (typeof Notification !== "undefined" && Notification.permission === "granted") return

    fetchRewardConfig()
  }, [session])

  async function fetchRewardConfig() {
    try {
      const res = await fetch("/api/user/notif-reward-status")
      if (!res.ok) return
      const data = await res.json()
      if (data.alreadyClaimed) return
      setRewardAmount(data.rewardAmount || 200)
      setRewardEnergy(data.rewardEnergy || 20)
      setVisible(true)
    } catch {
      setVisible(true)
    }
  }

  function handleDismiss() {
    sessionStorage.setItem("notif_banner_dismissed", "1")
    setVisible(false)
  }

  async function handleActivate() {
    // Jika sudah diblokir, langsung tampilkan panduan
    if (isBlocked || (typeof Notification !== "undefined" && Notification.permission === "denied")) {
      setShowBlockedModal(true)
      return
    }

    if (typeof Notification === "undefined") {
      toast.error("Browser Anda tidak mendukung notifikasi.")
      return
    }

    setLoading(true)
    try {
      const permission = await Notification.requestPermission()

      if (permission === "denied") {
        setIsBlocked(true)
        setShowBlockedModal(true)
        setLoading(false)
        return
      }

      if (permission !== "granted") {
        toast.error("Izin tidak diberikan. Aktifkan notifikasi untuk klaim hadiah.")
        setLoading(false)
        return
      }

      // Register web push subscription
      try {
        if ('serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.ready
          const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

          if (vapidKey) {
            const subscription = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(vapidKey)
            })

            // Save to server
            await fetch("/api/user/push-subscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ subscription })
            })
          }
        }
      } catch (err) {
        console.error("Failed to subscribe to push notifications:", err)
      }

      const res = await fetch("/api/user/claim-notif-reward", { method: "POST" })
      const data = await res.json()

      if (res.ok) {
        setClaimed(true)
        toast.success(
          `Hadiah diklaim! +${formatCurrency(rewardAmount)} & +${rewardEnergy} Energi masuk!`,
          { duration: 5000 }
        )
        setTimeout(() => setVisible(false), 3500)
      } else {
        toast.error(data.message || "Gagal mengklaim hadiah.")
      }
    } finally {
      setLoading(false)
    }
  }

  if (!visible) return null

  // State sukses
  if (claimed) {
    return (
      <div className="animate-slide-up mb-4">
        <div className="flex items-center gap-2 bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/20 rounded-lg px-3.5 py-2.5 shadow-sm">
          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
          <p className="text-[11px] font-bold text-emerald-300">
            Hadiah diklaim! Saldo <span className="text-white">+{formatCurrency(rewardAmount)}</span> &amp;{" "}
            <span className="text-white">+{rewardEnergy} Energi</span> sudah masuk.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-slide-up mb-4 relative z-[50]">
      {showBlockedModal && <BlockedPopover onClose={() => setShowBlockedModal(false)} />}

      <div className="flex items-center justify-between gap-3 bg-slate-900 border border-emerald-500/20 rounded-lg px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isBlocked ? "bg-amber-500/100/100/100/100/100/10 border border-amber-500/20" : "bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/20"}`}>
            {isBlocked ? <AlertTriangle size={13} className="text-amber-400" /> : <Bell size={13} className="text-emerald-400" />}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-white leading-tight truncate">
              {isBlocked ? "Aktifkan notifikasi browser dari CuanFlix!" : "Aktifkan Notifikasi, Dapat Hadiah Gratis!"}
            </p>
            <p className="text-[9.5px] text-slate-400 leading-normal truncate mt-0.5">
              {isBlocked ? "Buka izin situs di browser Anda." : "Dapatkan $0.20 + 20 Energi instan!"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleActivate}
            disabled={loading}
            className={`px-3 py-1.5 text-white font-extrabold text-[10px] rounded-lg transition-all disabled:opacity-60 cursor-pointer border-none whitespace-nowrap ${isBlocked ? "bg-amber-500/100/100/100/100/100 hover:bg-amber-600" : "bg-emerald-500/100/100/100/100/100 hover:bg-emerald-600"}`}
          >
            {loading ? "..." : isBlocked ? "Panduan" : "Aktifkan & Klaim"}
          </button>
          <button
            onClick={handleDismiss}
            className="w-6 h-6 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center transition-colors cursor-pointer border-none"
            aria-label="Tutup"
          >
            <X size={10} className="text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  )
}

