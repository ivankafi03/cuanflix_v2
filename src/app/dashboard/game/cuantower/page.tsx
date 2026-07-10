"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { Play, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Layers } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface TowerBlock {
  x: number
  y: number
  w: number
}

const BLOCK_HEIGHT = 25
const COLORS = [
  ["#047857", "#065f46"],
  ["#10b981", "#059669"],
  ["#34d399", "#10b981"],
  ["#f59e0b", "#d97706"],
  ["#fde047", "#f59e0b"]
]

export default function CuanTowerPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, submitScore } = useGameContext()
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

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => () => {
    if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    if (cooldownRef.current) clearInterval(cooldownRef.current)
  }, [])

  const handleSubmitScore = useCallback(async (score: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    const result = await submitScore("tower", score)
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

  const initTowerGame = useCallback((startingScore = 0, isRevived = false) => {
    const canvas = canvasRef.current
    if (!canvas) { setTimeout(() => initTowerGame(startingScore, isRevived), 50); return }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = Math.min(window.innerWidth - 32, 600)
    canvas.height = 450

    let score = startingScore
    let gameOver = false

    let blocks: TowerBlock[] = [
      { x: canvas.width / 2 - 80, y: canvas.height - BLOCK_HEIGHT, w: 160 }
    ]

    let currentBlock = {
      x: 0,
      y: canvas.height - BLOCK_HEIGHT * 2,
      w: 160,
      dx: 4
    }

    let cameraOffset = 0
    let perfectStreak = 0
    let perfectTextTimer = 0

    const triggerDrop = () => {
      if (gameOver) return
      const lastBlock = blocks[blocks.length - 1]

      const leftDiff = currentBlock.x - lastBlock.x
      if (Math.abs(leftDiff) < 4) {
        currentBlock.x = lastBlock.x
        perfectStreak++
        perfectTextTimer = 30
        score += 15 + perfectStreak * 5
        GameAudio.playPowerUp()
      } else {
        perfectStreak = 0
        if (leftDiff > 0) {
          currentBlock.w -= leftDiff
        } else {
          currentBlock.w += leftDiff
          currentBlock.x = lastBlock.x
        }
        score += 10
        GameAudio.playClick()
      }

      if (currentBlock.w <= 0) {
        GameAudio.playExplode()
        endGame(true)
        return
      }

      blocks.push({ x: currentBlock.x, y: currentBlock.y, w: currentBlock.w })

      const speed = Math.min(8, 4.2 + Math.floor(score / 80) * 0.8)
      currentBlock = {
        x: Math.random() > 0.5 ? 0 : canvas.width - currentBlock.w,
        y: canvas.height - BLOCK_HEIGHT * (blocks.length + 1) + cameraOffset,
        w: currentBlock.w,
        dx: Math.random() > 0.5 ? speed : -speed
      }

      const threshold = 180
      if (currentBlock.y < threshold) {
        const diff = threshold - currentBlock.y
        cameraOffset += diff
        blocks.forEach(b => { b.y += diff })
        currentBlock.y += diff
      }
    }

    const onAction = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== " " && e.key !== "ArrowDown") return
      e.preventDefault()
      triggerDrop()
    }

    canvas.addEventListener("pointerdown", onAction)
    window.addEventListener("keydown", onAction)
    ;(window as any).towerDrop = triggerDrop

    const endGame = (crashed: boolean) => {
      gameOver = true
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
      canvas.removeEventListener("pointerdown", onAction)
      window.removeEventListener("keydown", onAction)
      delete (window as any).towerDrop

      if (crashed && !isRevived && !hasRevived) {
        setPendingScore(score)
        setModalType("revive")
        resumeGameCallback.current = () => {
          setHasRevived(true)
          setModalType(null)
          setTimeout(() => initTowerGame(score, true), 100)
        }
      } else {
        handleSubmitScore(score)
      }
    }

    const draw = () => {
      if (gameOver) return

      currentBlock.x += currentBlock.dx
      if (currentBlock.x < 0) {
        currentBlock.x = 0
        currentBlock.dx *= -1
      }
      if (currentBlock.x > canvas.width - currentBlock.w) {
        currentBlock.x = canvas.width - currentBlock.w
        currentBlock.dx *= -1
      }

      // Draw
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#090d16")
      bgGrad.addColorStop(0.7, "#064e3b")
      bgGrad.addColorStop(1, "#090d16")
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.strokeStyle = "rgba(16, 185, 129, 0.05)"
      ctx.lineWidth = 1
      for (let i = 0; i < canvas.width; i += BLOCK_HEIGHT) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke()
      }

      // Stacked Blocks
      blocks.forEach((b, idx) => {
        const c = COLORS[Math.min(COLORS.length - 1, Math.floor(idx / 3) % COLORS.length)]
        const blockGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + BLOCK_HEIGHT)
        blockGrad.addColorStop(0, c[0])
        blockGrad.addColorStop(1, c[1])
        ctx.fillStyle = blockGrad
        ctx.shadowBlur = 4
        ctx.shadowColor = c[0]
        ctx.beginPath()
        ctx.roundRect(b.x, b.y, b.w, BLOCK_HEIGHT - 1, 4)
        ctx.fill()
        ctx.shadowBlur = 0

        ctx.strokeStyle = "rgba(255, 255, 255, 0.15)"
        ctx.strokeRect(b.x, b.y, b.w, BLOCK_HEIGHT - 1)
      })

      // Current Block
      const currentGrad = ctx.createLinearGradient(currentBlock.x, currentBlock.y, currentBlock.x, currentBlock.y + BLOCK_HEIGHT)
      currentGrad.addColorStop(0, "#38bdf8")
      currentGrad.addColorStop(1, "#0284c7")
      ctx.fillStyle = currentGrad
      ctx.shadowBlur = 8
      ctx.shadowColor = "#38bdf8"
      ctx.beginPath()
      ctx.roundRect(currentBlock.x, currentBlock.y, currentBlock.w, BLOCK_HEIGHT - 1, 4)
      ctx.fill()
      ctx.shadowBlur = 0

      // Perfect message overlay
      if (perfectTextTimer > 0) {
        ctx.fillStyle = "#fbbf24"
        ctx.font = "bold 20px sans-serif"
        ctx.textAlign = "center"
        ctx.shadowBlur = 10
        ctx.shadowColor = "#fbbf24"
        ctx.fillText(`PERFECT! x${perfectStreak}`, canvas.width / 2, canvas.height / 2 - 50)
        ctx.shadowBlur = 0
        perfectTextTimer--
      }

      // HUD
      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 13px sans-serif"
      ctx.textAlign = "left"
      ctx.fillText(`SKOR: ${score}`, 16, 26)
      ctx.textAlign = "right"
      ctx.fillText(`LANTAI: ${blocks.length - 1}`, canvas.width - 16, 26)

      setCurrentScore(score)
      gameLoopRef.current = requestAnimationFrame(draw)
    }

    gameLoopRef.current = requestAnimationFrame(draw)
  }, [config, hasRevived, handleSubmitScore])

  const startGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.towerEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)
    setCurrentScore(0); setHasRevived(false); setModalType(null); setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()
    setTimeout(() => initTowerGame(0, false), 100)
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
          <button onClick={() => { stopGame(); router.push("/dashboard/game") }} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 transition-colors cursor-pointer shrink-0"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Layers size={18} className="text-emerald-400 shrink-0" /> Cuan Tower</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Tumpuk balok, bangun menara setinggi langit!</p>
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
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center shadow-lg shadow-teal-500/30">
              <Layers size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Cuan Tower</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Tekan SPASI, tombol BAWAH atau TAP layar untuk menjatuhkan balok tepat di atas balok sebelumnya. Tumpukan sempurna (Perfect Stack) memberikan skor berlipat ganda!</p>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.towerEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            <button onClick={startGame} disabled={localEnergy < (config?.towerEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">
              Mulai Main
            </button>
          </div>
        )}

        {isPlaying && (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="flex items-center justify-between w-full max-w-2xl px-2">
              <span className="text-[12px] text-emerald-400 font-bold">Skor: {currentScore}</span>
            </div>
            <canvas ref={canvasRef} className="rounded-lg w-full max-w-2xl" style={{ touchAction: "none" }} />
            <button onClick={() => (window as any).towerDrop?.()} className="w-full max-w-2xl py-4 bg-slate-900 text-white font-black rounded-lg border border-emerald-700/30 cursor-pointer text-lg active:bg-emerald-850">TAP untuk Jatuhkan Balok</button>
          </div>
        )}

        {/* Revive Modal */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-lg font-black text-white mb-1">Runtuh!</h3>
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
              <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">← Hub</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
