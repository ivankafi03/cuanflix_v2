"use client"

import { useEffect, useState } from "react"
import { Smartphone, X, ChevronRight } from "lucide-react"

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export default function PWAInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showBanner, setShowBanner] = useState(false)
  const [isIOSDevice, setIsIOSDevice] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return

    // Jangan tampilkan jika sudah ditutup dalam 7 hari
    const dismissed = localStorage.getItem("pwa_banner_dismissed")
    if (dismissed) {
      const dismissedDate = parseInt(dismissed, 10)
      const sevenDays = 7 * 24 * 60 * 60 * 1000
      if (Date.now() - dismissedDate < sevenDays) return
    }

    // Jangan tampilkan jika sudah diinstal (standalone mode)
    if (window.matchMedia("(display-mode: standalone)").matches) return
    if ((window.navigator as any).standalone === true) return

    // Deteksi iOS Safari
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
    if (isIOS && isSafari) {
      setIsIOSDevice(true)
      // Tunda munculnya 3 detik agar tidak mengganggu
      setTimeout(() => setShowBanner(true), 3000)
      return
    }

    // Tangkap event beforeinstallprompt untuk Android Chrome
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setTimeout(() => setShowBanner(true), 2000)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall)

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
    }
  }, [])

  function handleDismiss() {
    localStorage.setItem("pwa_banner_dismissed", Date.now().toString())
    setShowBanner(false)
    setShowGuide(false)
  }

  function handleActionClick() {
    setShowGuide((prev) => !prev)
  }

  async function handleConfirmAndroidInstall() {
    if (!deferredPrompt) return
    setInstalling(true)
    setShowGuide(false)
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === "accepted") {
      localStorage.setItem("pwa_banner_dismissed", Date.now().toString())
      setShowBanner(false)
    }
    setInstalling(false)
    setDeferredPrompt(null)
  }

  if (!showBanner) return null

  return (
    <div className="fixed bottom-[calc(72px+env(safe-area-inset-bottom))] md:hidden left-0 right-0 z-50 px-3 animate-slide-up">
      <div className="mx-auto max-w-lg bg-slate-900/95 backdrop-blur-md border border-white/5 rounded-lg shadow-2xl p-3.5 flex items-center gap-3">
        {/* Logo */}
        <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
          <Smartphone size={20} className="text-white" />
        </div>

        {/* Teks */}
        <div className="flex-1 min-w-0">
          <p className="text-slate-100 font-extrabold text-[12px] leading-snug">Instal CuanFlix di Layar Utama</p>
          <p className="text-slate-400 text-[10px] font-semibold mt-0.5">Akses lebih cepat & hemat kuota!</p>
        </div>

        {/* Tombol aksi */}
        <div className="flex items-center gap-2 shrink-0 relative">
          <button
            onClick={handleActionClick}
            disabled={installing}
            className="flex items-center gap-1 px-3.5 py-1.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-extrabold text-[11px] rounded-lg shadow-md shadow-emerald-500/20 hover:shadow-lg transition-all disabled:opacity-70 cursor-pointer border-none"
          >
            {installing ? "..." : "Instal"}
            {!installing && <ChevronRight size={11} />}
          </button>
          
          <button
            onClick={handleDismiss}
            className="w-7 h-7 rounded-lg bg-slate-700/70 hover:bg-slate-600/80 flex items-center justify-center transition-colors cursor-pointer border-none"
            aria-label="Tutup banner instalasi"
          >
            <X size={13} className="text-slate-400" />
          </button>

          {/* Guide / Confirmation Popover */}
          {showGuide && (
            <>
              {/* Overlay transparent background for clickaway */}
              <div 
                className="fixed inset-0 z-40 bg-transparent"
                onClick={() => setShowGuide(false)}
              />
              
              {/* Popover container */}
              <div className="absolute right-0 bottom-full mb-3 z-50 w-[280px] bg-slate-900 border border-emerald-500/20 rounded-lg shadow-xl p-4 animate-popover-in origin-bottom-right">
                {/* Arrow pointer pointing down to the Install button */}
                <div className="absolute bottom-[-6px] right-[62px] w-3 h-3 bg-slate-900 border-r border-b border-emerald-500/20 transform rotate-45" />

                {isIOSDevice ? (
                  <>
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/5">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                        <Smartphone size={13} />
                      </div>
                      <p className="text-white font-extrabold text-[11px]">Panduan Instalasi iOS</p>
                    </div>

                    <ol className="text-[10px] text-slate-400 font-semibold space-y-2.5 pl-0.5">
                      <li className="flex items-start gap-2">
                        <span className="w-4.5 h-4.5 rounded-full bg-emerald-500/100/100/100/100/100/10 text-emerald-400 text-[9px] font-extrabold flex items-center justify-center shrink-0">1</span>
                        <span>Ketuk tombol <strong className="text-emerald-400 font-extrabold">Bagikan</strong> (ikon kotak dengan panah ke atas) di menu Safari.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-4.5 h-4.5 rounded-full bg-emerald-500/100/100/100/100/100/10 text-emerald-400 text-[9px] font-extrabold flex items-center justify-center shrink-0">2</span>
                        <span>Pilih menu <strong className="text-emerald-400 font-extrabold">Tambahkan ke Layar Utama</strong>.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-4.5 h-4.5 rounded-full bg-emerald-500/100/100/100/100/100/10 text-emerald-400 text-[9px] font-extrabold flex items-center justify-center shrink-0">3</span>
                        <span>Ketuk <strong className="text-emerald-400 font-extrabold">Tambah</strong> di pojok kanan atas untuk menyelesaikan.</span>
                      </li>
                    </ol>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/5">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                        <Smartphone size={13} />
                      </div>
                      <p className="text-white font-extrabold text-[11px]">Konfirmasi Instalasi</p>
                    </div>

                    <p className="text-[10px] text-slate-400 font-semibold mb-4 leading-relaxed">
                      Apakah Anda ingin menginstal CuanFlix ke layar utama? Dapatkan akses instan dan hemat penggunaan kuota internet Anda.
                    </p>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setShowGuide(false)}
                        className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 font-extrabold text-[10px] rounded-lg transition-colors cursor-pointer border-none"
                      >
                        Batal
                      </button>
                      <button
                        onClick={handleConfirmAndroidInstall}
                        disabled={installing}
                        className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-extrabold text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer border-none"
                      >
                        {installing ? "..." : "Instal Sekarang"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
