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
        className="absolute top-full right-0 z-[999] mt-2.5 w-[280px] bg-white border border-emerald-100/80 rounded-2xl shadow-xl shadow-emerald-950/10 p-4 animate-popover-in-down"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-2.5">
          <div className="w-6 h-6 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
            <AlertTriangle size={12} className="text-amber-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold text-emerald-950 leading-tight">Panduan Chrome</p>
            <p className="text-[9px] text-gray-400 font-medium leading-none mt-0.5 sm:hidden">Cara aktifkan izin notifikasi</p>
            <p className="text-[9px] text-gray-400 font-medium leading-none mt-0.5 hidden sm:block">Aktifkan dalam 2 langkah mudah</p>
          </div>
          <button
            onClick={onClose}
            className="w-5 h-5 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center cursor-pointer border-none shrink-0 transition-colors"
          >
            <X size={10} className="text-gray-400" />
          </button>
        </div>

        {/* Content - MOBILE ONLY */}
        <div className="block sm:hidden bg-emerald-50/30 border border-emerald-100/40 rounded-xl p-3 mb-2.5">
          <p className="text-[10px] font-extrabold text-emerald-800 mb-1.5 uppercase">Cara 1 (Melalui Alamat Web):</p>
          <ol className="text-[11px] text-emerald-950 font-semibold space-y-1.5 list-decimal pl-3.5 leading-normal mb-3">
            <li>
              Ketuk ikon <span className="font-extrabold text-emerald-700">Setelan (Sliders/🔒)</span> di kiri alamat URL.
            </li>
            <li>
              Pilih menu <span className="font-extrabold text-emerald-700">"Izin"</span>.
            </li>
            <li>
              Aktifkan sakelar <span className="font-extrabold text-emerald-700">"Notifikasi"</span>.
            </li>
          </ol>

          <p className="text-[10px] font-extrabold text-emerald-800 mb-1.5 uppercase">Cara 2 (Melalui Setelan Chrome):</p>
          <ol className="text-[11px] text-emerald-950 font-semibold space-y-1.5 list-decimal pl-3.5 leading-normal">
            <li>
              Ketuk ikon <span className="font-extrabold text-emerald-700">tiga titik (⋮)</span> di pojok kanan atas browser.
            </li>
            <li>
              Pilih <span className="font-extrabold text-emerald-700">"Setelan"</span> → <span className="font-extrabold text-emerald-700">"Setelan Situs"</span>.
            </li>
            <li>
              Pilih <span className="font-extrabold text-emerald-700">"Notifikasi"</span> → cari situs ini dan ubah menjadi <span className="text-emerald-600 font-extrabold">"Izinkan"</span>.
            </li>
          </ol>
        </div>

        {/* Content - DESKTOP ONLY */}
        <div className="hidden sm:block bg-emerald-50/30 border border-emerald-100/40 rounded-xl p-3 mb-2.5">
          <ol className="text-[11px] text-emerald-950 font-semibold space-y-2 list-decimal pl-3.5 leading-normal">
            <li>
              Klik ikon <span className="font-extrabold text-emerald-700">🔒</span> atau <span className="font-extrabold text-emerald-700">Setelan</span> di kiri alamat URL browser.
            </li>
            <li>
              Aktifkan tombol sakelar <span className="font-extrabold text-emerald-700">"Notifikasi"</span> langsung di menu pop-up.
            </li>
          </ol>
        </div>

        {/* Action */}
        <button
          onClick={() => window.location.reload()}
          className="flex items-center justify-center gap-1.5 w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-[11px] rounded-xl transition-all shadow-sm shadow-emerald-500/20 cursor-pointer border-none"
        >
          <RefreshCw size={11} />
          Sudah Diaktifkan — Muat Ulang
        </button>

        {/* Arrow pointing to button */}
        <div className="absolute top-[-6px] right-[74px] sm:right-[120px] w-3 h-3 bg-white border-l border-t border-emerald-100/80 rotate-45" />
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
    } catch {
      toast.error("Terjadi kesalahan koneksi.")
    } finally {
      setLoading(false)
    }
  }

  if (!visible) return null

  // State sukses
  if (claimed) {
    return (
      <div className="animate-slide-up mb-4">
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200/60 rounded-2xl px-4 py-3 shadow-sm">
          <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
          <p className="text-[12px] font-bold text-emerald-700 flex-1">
            Hadiah diklaim! Saldo <span className="text-emerald-600">+{formatCurrency(rewardAmount)}</span> &amp;{" "}
            <span className="text-emerald-600">+{rewardEnergy} Energi</span> sudah masuk.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-slide-up mb-4 relative z-[50]">
      {/* Popover panduan jika diblokir */}
      {showBlockedModal && <BlockedPopover onClose={() => setShowBlockedModal(false)} />}

      {/* ── MOBILE: compact horizontal strip ── */}
      <div className="flex sm:hidden items-center gap-2.5 bg-white border border-emerald-100/60 rounded-2xl px-3 py-2.5 shadow-sm">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isBlocked ? "bg-amber-50 border border-amber-100/60" : "bg-emerald-50 border border-emerald-100/60"}`}>
          {isBlocked
            ? <AlertTriangle size={14} className="text-amber-500" />
            : <Bell size={14} className="text-emerald-600" />
          }
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-extrabold text-emerald-950 leading-tight truncate">
            {isBlocked ? "Notifikasi Diblokir — Cara Aktifkan?" : "Aktifkan Notif & Dapat Hadiah!"}
          </p>
          {!isBlocked && (
            <div className="flex items-center gap-2 mt-0.5">
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-600">
                <Coins size={9} className="shrink-0" />
                {formatCurrency(rewardAmount)}
              </span>
              <span className="text-emerald-300 text-[9px]">•</span>
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                <Zap size={9} className="shrink-0" />
                +{rewardEnergy} Energi
              </span>
            </div>
          )}
          {isBlocked && (
            <p className="text-[10px] text-gray-400 font-medium mt-0.5">Ketuk untuk lihat panduan aktivasi</p>
          )}
        </div>

        <button
          onClick={handleActivate}
          disabled={loading}
          className={`shrink-0 px-3 py-1.5 text-white font-extrabold text-[10px] rounded-xl transition-all shadow-sm disabled:opacity-60 cursor-pointer border-none whitespace-nowrap ${isBlocked ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/20" : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20"}`}
        >
          {loading ? "..." : isBlocked ? "Panduan" : "Klaim"}
        </button>

        <button
          onClick={handleDismiss}
          className="shrink-0 w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors cursor-pointer border-none"
          aria-label="Tutup"
        >
          <X size={11} className="text-gray-400" />
        </button>
      </div>

      {/* ── DESKTOP: card lebih lebar ── */}
      <div className="hidden sm:flex items-center gap-4 bg-white border border-emerald-100/60 rounded-2xl px-5 py-4 shadow-sm">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isBlocked ? "bg-amber-50 border border-amber-100/60" : "bg-emerald-50 border border-emerald-100/60"}`}>
          {isBlocked
            ? <AlertTriangle size={18} className="text-amber-500" />
            : <Bell size={18} className="text-emerald-600" />
          }
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-extrabold text-emerald-950">
            {isBlocked ? "Notifikasi Diblokir oleh Browser" : "Aktifkan Notifikasi, Dapat Hadiah Gratis!"}
          </p>
          <p className="text-[11px] text-gray-400 font-medium mt-0.5">
            {isBlocked
              ? "Aktifkan notifikasi secara manual di pengaturan browser untuk bisa klaim hadiah."
              : "Izinkan notifikasi browser dari CuanFlix dan dapatkan reward secara instan."
            }
          </p>
        </div>

        {!isBlocked && (
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100/60 rounded-xl px-2.5 py-1.5">
              <Coins size={12} className="text-emerald-500 shrink-0" />
              <span className="text-emerald-700 font-extrabold text-[11px]">{formatCurrency(rewardAmount)}</span>
            </div>
            <div className="flex-1 flex items-center gap-1.5 bg-amber-50 border border-amber-100/60 rounded-xl px-2.5 py-1.5">
              <Zap size={12} className="text-amber-500 shrink-0" />
              <span className="text-amber-600 font-extrabold text-[11px]">+{rewardEnergy} Energi</span>
            </div>
          </div>
        )}

        <button
          onClick={handleActivate}
          disabled={loading}
          className={`shrink-0 flex items-center gap-1.5 px-4 py-2 text-white font-extrabold text-[12px] rounded-xl transition-all shadow-sm disabled:opacity-60 cursor-pointer border-none whitespace-nowrap ${isBlocked ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/20" : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20"}`}
        >
          {isBlocked && <ExternalLink size={13} />}
          {loading ? "Memproses..." : isBlocked ? "Lihat Panduan" : "Aktifkan & Klaim"}
        </button>

        <button
          onClick={handleDismiss}
          className="shrink-0 w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors cursor-pointer border-none"
          aria-label="Tutup banner notifikasi"
        >
          <X size={13} className="text-gray-400" />
        </button>
      </div>
    </div>
  )
}
