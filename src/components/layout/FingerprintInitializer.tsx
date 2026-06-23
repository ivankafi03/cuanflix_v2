"use client"

import { useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"

// Helper to set a cookie
function setCookie(name: string, value: string, days: number) {
  let expires = ""
  if (days) {
    const date = new Date()
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
    expires = "; expires=" + date.toUTCString()
  }
  document.cookie = name + "=" + (value || "") + expires + "; path=/; SameSite=Lax"
}

// Simple djb2 hashing to convert strings to a short hex string
function djb2Hash(str: string): string {
  let hash = 5381
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i)
  }
  return (hash >>> 0).toString(16)
}

// Generate canvas fingerprint
function getCanvasFingerprint(): string {
  try {
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    if (!ctx) return ""
    canvas.width = 200
    canvas.height = 50
    ctx.textBaseline = "top"
    ctx.font = "14px 'Arial'"
    ctx.fillStyle = "#f60"
    ctx.fillRect(125, 1, 62, 20)
    ctx.fillStyle = "#069"
    ctx.fillText("CuanFlix, anti-fraud!", 2, 15)
    ctx.fillStyle = "rgba(102, 204, 0, 0.7)"
    ctx.fillText("CuanFlix, anti-fraud!", 4, 17)
    return canvas.toDataURL()
  } catch (e) {
    return ""
  }
}

function FingerprintInitializerInner() {
  const searchParams = useSearchParams()

  useEffect(() => {
    // 1. Check for referral code in URL
    const ref = searchParams?.get("ref")
    if (ref) {
      setCookie("cuanflix_referral_code", ref.toUpperCase(), 30)
    }

    // 2. Device ID setup (LocalStorage + Cookie)
    let deviceId = localStorage.getItem("cuanflix_device_id")
    if (!deviceId) {
      deviceId = 'dvc_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36)
      localStorage.setItem("cuanflix_device_id", deviceId)
    }
    setCookie("cuanflix_device_id", deviceId, 3650)

    // 3. Browser Fingerprint setup
    try {
      const rawFingerprint = [
        navigator.userAgent,
        window.screen.width,
        window.screen.height,
        new Date().getTimezoneOffset(),
        navigator.language,
        navigator.hardwareConcurrency || 2,
        window.screen.colorDepth,
        getCanvasFingerprint()
      ].join("|")

      const fingerprintHash = djb2Hash(rawFingerprint)
      setCookie("cuanflix_device_fingerprint", fingerprintHash, 3650)
    } catch (e) {
      console.error("Fingerprint generation failed:", e)
    }
  }, [searchParams])

  return null
}

export function FingerprintInitializer() {
  return (
    <Suspense fallback={null}>
      <FingerprintInitializerInner />
    </Suspense>
  )
}
