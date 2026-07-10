"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { Gamepad2, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy } from "lucide-react"

type ModalType = "revive" | "gameover" | null

interface GameResult {
  score: number; reward: number; xp: number; message: string; isLimitReached: boolean
}

export default function CuanCatchPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, isMobileDevice, submitScore, startGameSession } = useGameContext()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameLoopRef = useRef<number | null>(null)
  const resumeGameCallback = useRef<(() => void) | null>(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentScore, setCurrentScore] = useState(0)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const [pendingScore, setPendingScore] = useState(0)
  const [hasRevived, setHasRevived] = useState(false)
  const [refillState, setRefillState] = useState<"idle"|"cooldown"|"claimable">("idle")
  const [cooldownLeft, setCooldownLeft] = useState(0)
  const cooldownRef = useRef<NodeJS.Timeout | null>(null)
  const submittingRef = useRef(false)
  const lastLeftTouch = useRef(0)
  const lastRightTouch = useRef(0)

  const handleLeft = (e: React.TouchEvent | React.MouseEvent) => {
    if (e.type === 'click' || e.type === 'mousedown') {
      if (Date.now() - lastLeftTouch.current < 500) return
    } else {
      lastLeftTouch.current = Date.now()
    }
    ;(window as any).catchMoveLeft?.()
  }

  const handleRight = (e: React.TouchEvent | React.MouseEvent) => {
    if (e.type === 'click' || e.type === 'mousedown') {
      if (Date.now() - lastRightTouch.current < 500) return
    } else {
      lastRightTouch.current = Date.now()
    }
    ;(window as any).catchMoveRight?.()
  }

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => () => {
    if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    if (cooldownRef.current) clearInterval(cooldownRef.current)
  }, [])

  const handleSubmitScore = useCallback(async (score: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    const result = await submitScore("catch", score)
    submittingRef.current = false
    if (result) {
      setGameResult(result)
      setModalType("gameover")
      GameAudio.playWin()
      if (typeof window !== "undefined" && config?.replayAd) {
        localStorage.setItem("game_pending_ad", "true")
      }
    }
    setIsPlaying(false)
  }, [submitScore, config?.replayAd])

  const stopGame = useCallback(() => {
    if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    setIsPlaying(false)
    setModalType(null)
  }, [])

  const initCatchGame = useCallback((startingScore = 0, isRevived = false) => {
    const canvas = canvasRef.current
    if (!canvas) { setTimeout(() => initCatchGame(startingScore, isRevived), 50); return }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = Math.min(window.innerWidth - 32, 600)
    canvas.height = 450

    let score = startingScore
    let gameOver = false
    const catchDuration = (config?.catchDuration ?? 30) * 1000
    const startTime = Date.now()

    const basket = { x: canvas.width / 2, y: canvas.height - 40, w: 70, h: 20, targetX: canvas.width / 2, speed: 7 }
    let items: Array<{ x: number; y: number; r: number; speed: number; type: string; symbol: string; value: number }> = []
    let lastSpawn = Date.now()
    const spawnInterval = 900

    const endGame = (crashed: boolean) => {
      gameOver = true
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
      delete (window as any).catchMoveLeft
      delete (window as any).catchMoveRight
      if (crashed && !isRevived && !hasRevived) {
        setPendingScore(score)
        setModalType("revive")
        resumeGameCallback.current = () => {
          setHasRevived(true)
          setModalType(null)
          setTimeout(() => initCatchGame(score, true), 100)
        }
      } else {
        handleSubmitScore(score)
      }
    }

    const handleMove = (clientX: number) => {
      const rect = canvas.getBoundingClientRect()
      basket.targetX = (clientX - rect.left) * (canvas.width / rect.width)
    }
    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX)
    const onTouchMove = (e: TouchEvent) => { if (e.touches.length > 0) handleMove(e.touches[0].clientX) }
    canvas.addEventListener("mousemove", onMouseMove)
    canvas.addEventListener("touchmove", onTouchMove, { passive: true })
    ;(window as any).catchMoveLeft = () => { basket.targetX = Math.max(basket.w/2, basket.targetX - 30) }
    ;(window as any).catchMoveRight = () => { basket.targetX = Math.min(canvas.width - basket.w/2, basket.targetX + 30) }

    const draw = () => {
      if (gameOver) return
      const elapsed = Date.now() - startTime
      const timeLeft = Math.max(0, Math.ceil((catchDuration - elapsed) / 1000))
      if (elapsed >= catchDuration) { endGame(false); return }

      basket.x += (basket.targetX - basket.x) * 0.2

      const now = Date.now()
      if (now - lastSpawn > spawnInterval) {
        lastSpawn = now
        const rand = Math.random()
        let type = "coin", value = 10, r = 16
        if (rand < 0.5) { type = "coin"; value = 10; r = 14 }
        else if (rand < 0.7) { type = "piggy"; value = 20; r = 16 }
        else if (rand < 0.85) { type = "bomb"; value = -15; r = 15 }
        else if (rand < 0.95) { type = "heart"; value = 5; r = 12 }
        else { type = "diamond"; value = 50; r = 14 }
        items.push({ x: Math.random() * (canvas.width - 40) + 20, y: -20, r, speed: 2 + Math.random() * 3, type, symbol: "", value })
      }

      items = items.filter(item => {
        item.y += item.speed
        if (item.y > canvas.height + 20) return false
        const bLeft = basket.x - basket.w/2, bRight = basket.x + basket.w/2
        if (item.y + item.r >= basket.y - basket.h/2 && item.y - item.r <= basket.y + basket.h/2 && item.x >= bLeft && item.x <= bRight) {
          if (item.type === "bomb") { score = Math.max(0, score + item.value); GameAudio.playExplode() }
          else { score += item.value; GameAudio.playWin() }
          return false
        }
        return true
      })

      // Background
      const bg = ctx.createLinearGradient(0,0,0,canvas.height)
      bg.addColorStop(0,"#022c22"); bg.addColorStop(1,"#064e3b")
      ctx.fillStyle = bg; ctx.fillRect(0,0,canvas.width,canvas.height)

      // Grid
      ctx.strokeStyle="rgba(16,185,129,0.04)"; ctx.lineWidth=1
      for(let i=0;i<=canvas.width;i+=40){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,canvas.height);ctx.stroke()}
      for(let i=0;i<=canvas.height;i+=40){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(canvas.width,i);ctx.stroke()}

      // Items
      items.forEach(item => {
        ctx.save(); ctx.translate(item.x, item.y)
        
        let emoji = "🪙"
        if (item.type === "coin") emoji = "🪙"
        else if (item.type === "piggy") emoji = "🐷"
        else if (item.type === "bomb") emoji = "💣"
        else if (item.type === "heart") emoji = "❤️"
        else if (item.type === "diamond") emoji = "💎"

        ctx.font = `${item.r * 2.0}px sans-serif`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(emoji, 0, 0)
        
        ctx.restore()
      })

      // Basket
      const bGrad = ctx.createLinearGradient(basket.x-basket.w/2,0,basket.x+basket.w/2,0)
      bGrad.addColorStop(0,"#fbbf24"); bGrad.addColorStop(1,"#f59e0b")
      ctx.fillStyle=bGrad; ctx.shadowBlur=10; ctx.shadowColor="#f59e0b"
      ctx.beginPath(); ctx.roundRect(basket.x-basket.w/2, basket.y-basket.h/2, basket.w, basket.h, 6); ctx.fill()
      ctx.shadowBlur=0

      // HUD
      ctx.fillStyle="#ffffff"; ctx.font="bold 13px sans-serif"
      ctx.textAlign="left"; ctx.fillText(`SKOR: ${score}`, 16, 26)
      ctx.textAlign="right"; ctx.fillText(`Waktu: ${timeLeft}s`, canvas.width-16, 26)

      setCurrentScore(score)
      gameLoopRef.current = requestAnimationFrame(draw)
    }
    gameLoopRef.current = requestAnimationFrame(draw)
  }, [config, hasRevived, handleSubmitScore])

  const startGame = async () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.catchEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    
    const token = await startGameSession("catch")
    if (!token) return

    setLocalEnergy(prev => prev - cost)
    setCurrentScore(0); setHasRevived(false); setModalType(null); setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()
    setTimeout(() => initCatchGame(0, false), 100)
  }

  const triggerRevive = async () => {
    if (!config) return
    setRefillState("cooldown"); setCooldownLeft(10)
    window.open(config.adUrl, "_blank")
    toast.success("Sponsor dibuka. Tunggu hitung mundur!")
    if (cooldownRef.current) clearInterval(cooldownRef.current)
    cooldownRef.current = setInterval(() => {
      GameAudio.playTick()
      setCooldownLeft(prev => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current!)
          setRefillState("idle")
          if (resumeGameCallback.current) resumeGameCallback.current()
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20">
      <div className="bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-800/40 rounded-lg p-4 sm:p-4 text-white shadow-xl mb-6 flex items-center justify-between gap-2 sm:gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button onClick={() => { stopGame(); router.push("/dashboard/game") }} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 cursor-pointer shrink-0"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Gamepad2 size={18} className="text-emerald-400 shrink-0" /> Cuan Catch</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Tangkap koin, hindari bom!</p>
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

      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center min-h-[450px] relative overflow-hidden">
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-16 gap-4">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
              <Gamepad2 size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Cuan Catch</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Tangkap koin dan babi, hindari bom! Durasi {config?.catchDuration ?? 30} detik.</p>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.catchEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            {localEnergy < (config?.catchEnergyCost ?? 10) ? (
              <button onClick={() => router.push("/dashboard/game/refill")} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 shadow-lg shadow-emerald-500/25 cursor-pointer text-[13px]">
                Isi Ulang Energi
              </button>
            ) : (
              <button onClick={startGame} className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black rounded-lg hover:opacity-90 shadow-lg shadow-amber-500/25 cursor-pointer text-[13px]">
                Mulai Main
              </button>
            )}
          </div>
        )}

        {isPlaying && (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="flex items-center justify-between w-full max-w-2xl px-2">
              <span className="text-[12px] text-emerald-400 font-bold">Skor: {currentScore}</span>
            </div>
            <canvas ref={canvasRef} className="rounded-lg w-full max-w-2xl" style={{ touchAction: "none" }} />
            {isMobileDevice && (
              <div className="flex gap-4 mt-2">
                <button onTouchStart={handleLeft} onClick={handleLeft} className="w-14 h-14 rounded-lg bg-slate-900 text-white text-xl font-black border border-emerald-700/30 cursor-pointer active:bg-emerald-800">←</button>
                <button onTouchStart={handleRight} onClick={handleRight} className="w-14 h-14 rounded-lg bg-slate-900 text-white text-xl font-black border border-emerald-700/30 cursor-pointer active:bg-emerald-800">→</button>
              </div>
            )}
          </div>
        )}

        {/* Revive Modal */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-lg font-black text-white mb-1">Permainan Selesai!</h3>
              <p className="text-[12px] text-slate-400 mb-2">Skor kamu: <span className="text-emerald-400 font-bold">{pendingScore}</span></p>
              <p className="text-[11px] text-slate-500 mb-5">Tonton 1 iklan untuk lanjut bermain sekali lagi!</p>
              {refillState === "idle" && (
                <>
                  <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Tonton Iklan & Lanjut</button>
                  <button onClick={() => handleSubmitScore(pendingScore)} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">Selesai & Klaim Skor</button>
                </>
              )}
              {refillState === "cooldown" && <p className="text-2xl font-black text-emerald-450">{cooldownLeft}s</p>}
            </div>
          </div>
        )}

        {/* Gameover Modal */}
        {modalType === "gameover" && gameResult && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <Trophy size={40} className="text-amber-400 mx-auto mb-3" />
              <h3 className="text-lg font-black text-white mb-1">Hasil Game!</h3>
              <p className="text-[12px] text-slate-400 mb-4">{gameResult.message}</p>
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-slate-900 rounded-lg p-3"><p className="text-[9px] text-slate-500 uppercase">Skor</p><p className="text-lg font-black text-white">{gameResult.score}</p></div>
                <div className="bg-slate-900 rounded-lg p-3"><p className="text-[9px] text-slate-500 uppercase">Hadiah</p><p className="text-lg font-black text-amber-400">{formatCurrency(gameResult.reward)}</p></div>
              </div>
              <button onClick={() => {
                  if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
                    if (config?.adUrl) { window.open(config.adUrl, "_blank") }
                    localStorage.removeItem("game_pending_ad")
                  }
                  setModalType(null); setIsPlaying(false)
                }} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Main Lagi</button>
              <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">← Kembali ke Hub</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
