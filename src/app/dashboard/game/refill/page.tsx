"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { Zap, ArrowLeft, BatteryCharging, ExternalLink, Volume2, VolumeX } from "lucide-react"

export default function RefillPage() {
  const router = useRouter()
  const { config, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled } = useGameContext()
  const [refillState, setRefillState] = useState<"idle" | "cooldown" | "claimable">("idle")
  const [refillCooldownLeft, setRefillCooldownLeft] = useState(0)
  const cooldownIntervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    GameAudio.enabled = audioEnabled
    return () => { if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current) }
  }, [audioEnabled])

  const handleRefillClick = async () => {
    if (!config) return
    try {
      setRefillState("cooldown")
      setRefillCooldownLeft(config.refillCooldown)
      const res = await fetch("/api/user/game/refill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" })
      })
      if (!res.ok) throw new Error("Gagal refill")
      window.open(config.adUrl, "_blank")
      toast.success("Sponsor dibuka di tab baru. Harap tetap di halaman ini.")
      if (cooldownIntervalRef.current) clearInterval(cooldownIntervalRef.current)
      cooldownIntervalRef.current = setInterval(() => {
        GameAudio.playTick()
        setRefillCooldownLeft(prev => {
          if (prev <= 1) {
            clearInterval(cooldownIntervalRef.current!)
            setRefillState("claimable")
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch {
      setRefillState("idle")
    }
  }

  const handleClaimRefill = async () => {
    try {
      const res = await fetch("/api/user/game/refill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim" })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || "Gagal klaim")
      toast.success(data.message)
      GameAudio.playWin()
      setLocalEnergy(data.energy)
      setRefillState("idle")
    } catch (err: any) {
      toast.error(err.message)
      setRefillState("idle")
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-800/40 rounded-lg p-4 text-white shadow-xl mb-6 flex items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/dashboard/game")} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 transition-colors cursor-pointer">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-base font-black tracking-tight flex items-center gap-2">
              <Zap size={18} className="text-emerald-400" /> Refill Energi
            </h1>
            <p className="text-[10px] text-emerald-300/70 font-medium">Tonton sponsor untuk dapat energi</p>
          </div>
        </div>
        <button onClick={() => setAudioEnabled(!audioEnabled)} className="p-2 rounded-lg bg-emerald-800/50 text-emerald-400 cursor-pointer">
          {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
      </div>

      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center gap-4">
        {/* Energy icon */}
        <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
          <BatteryCharging size={40} className="text-white" />
        </div>

        {/* Energy display */}
        <div className="text-center">
          <p className="text-3xl font-black text-white">
            {localEnergy}
            <span className="text-lg text-emerald-400"> / {config?.energyMax}</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Energi Saat Ini</p>
        </div>

        {/* Energy bar */}
        <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500 rounded-full"
            style={{ width: `${Math.min(100, (localEnergy / (config?.energyMax ?? 100)) * 100)}%` }}
          />
        </div>

        {/* Info box */}
        <div className="w-full bg-slate-900/50 rounded-lg p-4 border border-emerald-800/20">
          <p className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider mb-2">Cara Refill</p>
          <ul className="space-y-1.5">
            <li className="text-[12px] text-slate-300 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-500/100/100/100/100/100/100/20 text-emerald-400 flex items-center justify-center text-[10px] font-black shrink-0">1</span>
              Klik tombol di bawah untuk membuka sponsor
            </li>
            <li className="text-[12px] text-slate-300 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-500/100/100/100/100/100/100/20 text-emerald-400 flex items-center justify-center text-[10px] font-black shrink-0">2</span>
              Tunggu hitung mundur <span className="text-emerald-400 font-bold ml-1">{config?.refillCooldown}s</span>
            </li>
            <li className="text-[12px] text-slate-300 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-500/100/100/100/100/100/100/20 text-emerald-400 flex items-center justify-center text-[10px] font-black shrink-0">3</span>
              Klaim <span className="text-emerald-400 font-bold ml-1">{config?.refillAmount} energi</span> gratis!
            </li>
          </ul>
        </div>

        {/* Action buttons */}
        {refillState === "idle" && (
          <button
            onClick={handleRefillClick}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 shadow-lg shadow-emerald-500/25 cursor-pointer flex items-center justify-center gap-2 text-[13px]"
          >
            <ExternalLink size={16} /> Tonton Sponsor &amp; Refill
          </button>
        )}

        {refillState === "cooldown" && (
          <div className="w-full text-center">
            <div className="text-5xl font-black text-emerald-400 mb-2 tabular-nums">{refillCooldownLeft}s</div>
            <p className="text-[12px] text-slate-400 mb-4">Menunggu konfirmasi sponsor...</p>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500/100/100/100/100/100/100 transition-all duration-1000 rounded-full"
                style={{ width: `${(1 - refillCooldownLeft / (config?.refillCooldown ?? 30)) * 100}%` }}
              />
            </div>
          </div>
        )}

        {refillState === "claimable" && (
          <button
            onClick={handleClaimRefill}
            className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black rounded-lg hover:opacity-90 shadow-lg shadow-amber-500/25 cursor-pointer flex items-center justify-center gap-2 text-[13px] animate-pulse"
          >
            <Zap size={16} /> Klaim {config?.refillAmount} Energi Sekarang!
          </button>
        )}

        {/* Back to games */}
        <button
          onClick={() => router.push("/dashboard/game")}
          className="text-[12px] text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer"
        >
          ← Kembali ke Game Hub
        </button>
      </div>
    </div>
  )
}
