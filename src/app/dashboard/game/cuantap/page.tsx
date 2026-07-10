"use client"
import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { MousePointerClick, BatteryCharging, ArrowLeft, Volume2, VolumeX } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

export default function CuanTapPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, startGameSession, activeGameToken } = useGameContext()
  const [tapScore, setTapScore] = useState(0)
  const [floatingTexts, setFloatingTexts] = useState<Array<{ id: number; x: number; y: number; text: string }>>([])
  const [submittingTaps, setSubmittingTaps] = useState(false)
  const tapTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const tapScoreRef = useRef(0)
  const lastTouchTime = useRef(0)
  const startingSessionRef = useRef<Promise<string | null> | null>(null)

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => () => { if (tapTimeoutRef.current) clearTimeout(tapTimeoutRef.current) }, [])

  const handleTap = (e: React.MouseEvent<HTMLButtonElement> | React.TouchEvent<HTMLButtonElement>) => {
    if (submittingTaps) return

    // Prevent double tap trigger on mobile due to simulated mouse events
    if (e.type === "mousedown") {
      if (Date.now() - lastTouchTime.current < 500) return
    } else if (e.type === "touchstart") {
      lastTouchTime.current = Date.now()
    }

    if (localEnergy <= 0) { toast.error("Energi habis!"); return }
    
    // Start session handshake on first tap of the batch
    if (tapScoreRef.current === 0 && !startingSessionRef.current) {
      startingSessionRef.current = startGameSession("tap")
    }

    GameAudio.playClick()
    setLocalEnergy((prev: number) => Math.max(0, prev - 1))
    const newScore = tapScoreRef.current + 1
    tapScoreRef.current = newScore
    setTapScore(newScore)
    const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    const x = clientX - rect.left
    const y = clientY - rect.top
    const id = Date.now() + Math.random()
    const rewardPerTap = config ? 1 / config.tapRatio : 0.1
    const textToShow = config && status && status.earnedToday >= config.dailyMaxEarning ? "+XP" : `+$${(rewardPerTap / 1000).toFixed(4)}`
    setFloatingTexts(prev => [...prev, { id, x, y, text: textToShow }])
    setTimeout(() => setFloatingTexts(prev => prev.filter(t => t.id !== id)), 800)
    if (tapTimeoutRef.current) clearTimeout(tapTimeoutRef.current)
    tapTimeoutRef.current = setTimeout(submitTaps, 1500)
  }

  async function submitTaps() {
    const scoreToSubmit = tapScoreRef.current
    if (scoreToSubmit <= 0) return
    setSubmittingTaps(true)
    try {
      let token = activeGameToken
      if (startingSessionRef.current) {
        token = await startingSessionRef.current
      }
      const res = await fetch("/api/user/game/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: "tap",
          score: scoreToSubmit,
          token,
          trustedInputCount: scoreToSubmit
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || "Gagal submit skor")
      toast.success(data.message)
      GameAudio.playWin()
      setUserBalance(data.newBalance)
      setLocalEnergy(data.newEnergy)
      setTapScore(0)
      tapScoreRef.current = 0
    } catch (err: any) { toast.error(err.message || "Terjadi kesalahan") }
    finally {
      setSubmittingTaps(false)
      startingSessionRef.current = null
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20">
      <div className="bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-800/40 rounded-lg p-4 sm:p-4 text-white shadow-xl mb-6 flex items-center justify-between gap-2 sm:gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button onClick={() => router.push("/dashboard/game")} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 transition-colors cursor-pointer shrink-0"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-2 truncate"><MousePointerClick size={18} className="text-emerald-400 shrink-0" /> Cuan Tap</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 font-medium truncate">Rasio: {config?.tapRatio} tap = $0.001</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="bg-emerald-900/60 border border-emerald-700/30 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
            <BatteryCharging size={14} className="text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-bold leading-none">{localEnergy}</span>
            <span className="text-[9px] sm:text-[10px] text-emerald-400 leading-none">/ {config?.energyMax}</span>
          </div>
          <button onClick={() => setAudioEnabled(!audioEnabled)} className="p-2 rounded-lg bg-emerald-800/50 text-emerald-400 cursor-pointer shrink-0">{audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
        </div>
      </div>

      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/100/100/100/100/100/100/5 rounded-full blur-3xl pointer-events-none" />
        <p className="text-[11px] text-emerald-400 font-bold uppercase tracking-widest mb-2">Skor Tap Sesi Ini</p>
        <div className="text-5xl font-black text-white mb-8 tabular-nums">{tapScore}</div>
        <div className="relative mb-8 select-none">
          {floatingTexts.map(t => (
            <span key={t.id} className="absolute text-emerald-400 font-black text-sm pointer-events-none z-10 animate-bounce" style={{ left: t.x, top: t.y, transform: "translate(-50%, -100%)" }}>{t.text}</span>
          ))}
          <button
            id="cuantap-btn"
            onMouseDown={handleTap as any}
            onTouchStart={e => { e.preventDefault(); handleTap(e as any) }}
            disabled={submittingTaps || localEnergy <= 0}
            className="relative w-44 h-44 rounded-full bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 shadow-[0_0_50px_rgba(245,158,11,0.5)] active:scale-95 transition-transform duration-75 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center border-4 border-white/20 hover:shadow-[0_0_70px_rgba(245,158,11,0.7)]"
          >
            <span className="text-4xl font-black text-white drop-shadow select-none">Rp</span>
          </button>
        </div>
        {submittingTaps && <p className="text-[11px] text-emerald-400 font-semibold animate-pulse">Menyimpan skor...</p>}
        {localEnergy <= 0 && (
          <div className="mt-4 text-center">
            <p className="text-[12px] text-red-400 font-bold">Energi habis!</p>
            <button onClick={() => router.push("/dashboard/game/refill")} className="mt-2 px-4 py-1.5 bg-emerald-600 text-white text-[11px] font-bold rounded-lg hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/100 cursor-pointer">Isi Energi</button>
          </div>
        )}
      </div>
    </div>
  )
}
