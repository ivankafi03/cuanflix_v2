"use client"
import React, { useState, useEffect } from "react"
import { ShieldAlert, RefreshCw, Bot } from "lucide-react"

export function AdBlockDetector({ children }: { children: React.ReactNode }) {
  const [adBlockDetected, setAdBlockDetected] = useState(false)
  const [botDetected, setBotDetected] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const runChecks = async () => {
      let isBot = false
      let isAdBlock = false

      // 1. Detect Automation Footprints (Puppeteer / Playwright / Selenium)
      if (typeof window !== 'undefined') {
        const userAgent = navigator.userAgent || ""
        const hostname = window.location.hostname
        const isLocalhost = 
          hostname === 'localhost' || 
          hostname === '127.0.0.1' || 
          hostname.endsWith('.local') ||
          hostname.includes('gitpod') ||
          hostname.includes('github.dev') ||
          hostname.includes('codespaces') ||
          hostname.includes('preview') ||
          hostname.includes('gemini') ||
          hostname.includes('wsv') ||
          process.env.NODE_ENV === 'development'

        if (!isLocalhost) {
          // Footprint A: webdriver flag (only true in automation tools)
          if (navigator.webdriver) {
            isBot = true
          }
          // Footprint B: Headless Chrome User Agent (explicit headless indicator)
          else if (/HeadlessChrome/i.test(userAgent)) {
            isBot = true
          }
          // Note: window.chrome and navigator.plugins checks removed — false positives
          // on modern Chrome (plugins deprecated), Firefox, and extension-modified browsers
        }
      }

      setBotDetected(isBot)

      // 2. DOM AdBlocker test (only if not already flagged as bot)
      // Note: Network fetch test removed — caused false positives on Firefox/Brave/ISP-level blocks
      if (!isBot) {
        try {
          const testAd = document.createElement('div')
          testAd.innerHTML = '&nbsp;'
          testAd.className = 'adsbox ad-zone ad-banner doubleclick-ad ads-holder'
          testAd.setAttribute('style', 'position: absolute; top: -9999px; left: -9999px; width: 1px; height: 1px;')
          document.body.appendChild(testAd)

          await new Promise((resolve) => setTimeout(resolve, 100))

          const styles = window.getComputedStyle(testAd)
          if (
            testAd.offsetHeight === 0 ||
            styles.display === 'none' ||
            styles.visibility === 'hidden'
          ) {
            isAdBlock = true
          }
          document.body.removeChild(testAd)
        } catch (e) {
          // ignore
        }
      }

      setAdBlockDetected(isAdBlock)
      setChecking(false)
    }

    const delayTimer = setTimeout(runChecks, 1000)
    return () => clearTimeout(delayTimer)
  }, [])

  if (checking) {
    return <>{children}</>
  }

  // Render Bot / Automation Warning Overlay
  if (botDetected) {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950 p-4 select-none">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/30 rounded-lg p-4 sm:p-4 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-red-500/100/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-red-500/100/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <div className="mx-auto w-16 h-16 rounded-lg bg-red-500/100/100/100/100/100/100/100/10 border border-red-500/30 flex items-center justify-center text-red-500">
              <Bot size={36} />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Browser Otomatis Terdeteksi!
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 font-semibold leading-relaxed">
                Sistem kami mendeteksi penggunaan browser otomatis (seperti Puppeteer/Playwright/Selenium) atau emulator pada perangkat Anda.
              </p>
            </div>

            <div className="bg-slate-900 rounded-lg p-4 border border-slate-800 text-left">
              <p className="text-xs text-slate-300 font-bold leading-relaxed">
                Untuk menjaga keadilan dan mencegah kecurangan, aktivitas bot dan browser headless <strong>dilarang keras</strong> di platform CuanFlix.
              </p>
              <p className="text-[10px] text-slate-400 mt-2 font-semibold">
                Silakan gunakan browser standar (Chrome, Safari, Firefox, Edge) pada perangkat fisik / HP Anda untuk mengakses website.
              </p>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg font-black text-xs bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all"
            >
              <RefreshCw size={14} />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Render AdBlock Warning Overlay
  if (adBlockDetected) {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 select-none">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-lg p-4 sm:p-4 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-red-500/100/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-red-500/100/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <div className="mx-auto w-16 h-16 rounded-lg bg-red-500/100/100/100/100/100/100/100/10 border border-red-500/20 flex items-center justify-center text-red-500 animate-pulse">
              <ShieldAlert size={36} />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                AdBlock Terdeteksi!
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 font-semibold leading-relaxed">
                Kami mendeteksi Anda menggunakan pemblokir iklan (AdBlocker). 
                Platform CuanFlix didukung oleh iklan sponsor untuk membiayai dan membayar saldo gratis Anda.
              </p>
            </div>

            <div className="bg-slate-900 rounded-lg p-4 border border-slate-800 text-left space-y-2">
              <h4 className="text-[11px] font-extrabold text-red-400 uppercase tracking-wider">
                Cara Melanjutkan:
              </h4>
              <ul className="text-[10px] sm:text-xs text-slate-300 font-semibold space-y-1.5 list-decimal pl-4">
                <li>Klik ikon ekstensi AdBlocker di sudut kanan atas browser Anda.</li>
                <li>Pilih opsi <strong>"Selalu Izinkan"</strong> atau matikan proteksi iklan untuk domain ini.</li>
                <li>Klik tombol di bawah ini untuk memuat ulang halaman.</li>
              </ul>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg font-black text-xs bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all"
            >
              <RefreshCw size={14} className="animate-spin" style={{ animationDuration: '4s' }} />
              Saya Sudah Mematikannya (Muat Ulang)
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
