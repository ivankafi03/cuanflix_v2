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

const GRID_COUNT = 18

export default function UlarCuanPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, isMobileDevice, submitScore } = useGameContext()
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
  const snakeDirRef = useRef({ x: 0, y: 0 })
  const submittingRef = useRef(false)

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => () => {
    if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    if (cooldownRef.current) clearInterval(cooldownRef.current)
  }, [])

  const handleSubmitScore = useCallback(async (score: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    const result = await submitScore("snake", score)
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

  const initSnakeGame = useCallback((startingScore = 0, isRevived = false) => {
    const canvas = canvasRef.current
    if (!canvas) { setTimeout(() => initSnakeGame(startingScore, isRevived), 50); return }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = 450
    canvas.height = 450
    const cellSize = canvas.width / GRID_COUNT
    let score = startingScore
    let gameOver = false

    let snake = [
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 }
    ]

    snakeDirRef.current = { x: 0, y: 0 }
    let food = { x: 13, y: 9 }

    const spawnFood = () => {
      let rx = Math.floor(Math.random() * GRID_COUNT)
      let ry = Math.floor(Math.random() * GRID_COUNT)
      while (snake.some(segment => segment.x === rx && segment.y === ry)) {
        rx = Math.floor(Math.random() * GRID_COUNT)
        ry = Math.floor(Math.random() * GRID_COUNT)
      }
      food = { x: rx, y: ry }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const dir = snakeDirRef.current
      const isStationary = dir.x === 0 && dir.y === 0
      let keyHandled = false

      if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && (dir.y === 0 || isStationary)) {
        snakeDirRef.current = { x: 0, y: -1 }
        keyHandled = true
      } else if ((e.key === "ArrowDown" || e.key === "s" || e.key === "S") && (dir.y === 0 || isStationary)) {
        snakeDirRef.current = { x: 0, y: 1 }
        keyHandled = true
      } else if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && (dir.x === 0 || isStationary)) {
        if (!isStationary) {
          snakeDirRef.current = { x: -1, y: 0 }
          keyHandled = true
        }
      } else if ((e.key === "ArrowRight" || e.key === "d" || e.key === "D") && (dir.x === 0 || isStationary)) {
        snakeDirRef.current = { x: 1, y: 0 }
        keyHandled = true
      }

      if (keyHandled || ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "s", "a", "d", "W", "S", "A", "D"].includes(e.key)) {
        e.preventDefault()
      }
    }

    window.addEventListener("keydown", onKeyDown)

    const setMobileDirection = (newDir: { x: number; y: number }) => {
      const dir = snakeDirRef.current
      const isStationary = dir.x === 0 && dir.y === 0
      if (isStationary) {
        if (newDir.x === -1 && newDir.y === 0) return // block left initially
        snakeDirRef.current = newDir
      } else if (newDir.x !== 0 && dir.x === 0) {
        snakeDirRef.current = newDir
      } else if (newDir.y !== 0 && dir.y === 0) {
        snakeDirRef.current = newDir
      }
    }
    ;(window as any).setSnakeDirection = setMobileDirection

    const endGame = (crashed: boolean) => {
      gameOver = true
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
      window.removeEventListener("keydown", onKeyDown)
      delete (window as any).setSnakeDirection

      if (crashed && !isRevived && !hasRevived) {
        setPendingScore(score)
        setModalType("revive")
        resumeGameCallback.current = () => {
          setHasRevived(true)
          setModalType(null)
          setTimeout(() => initSnakeGame(score, true), 100)
        }
      } else {
        handleSubmitScore(score)
      }
    }

    let lastTime = Date.now()
    const getGameSpeed = () => Math.max(70, 145 - Math.floor(score / 50) * 10)

    const draw = () => {
      if (gameOver) return

      const now = Date.now()
      const elapsed = now - lastTime
      const currentSpeed = getGameSpeed()
      const isStationary = snakeDirRef.current.x === 0 && snakeDirRef.current.y === 0

      if (!isStationary && elapsed >= currentSpeed) {
        lastTime = now
        const dir = snakeDirRef.current
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y }

        // Wall collision
        if (head.x < 0 || head.x >= GRID_COUNT || head.y < 0 || head.y >= GRID_COUNT) {
          GameAudio.playExplode()
          endGame(true)
          return
        }

        // Tail collision
        if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
          GameAudio.playExplode()
          endGame(true)
          return
        }

        snake.unshift(head)

        // Food collision
        if (head.x === food.x && head.y === food.y) {
          score += 10
          GameAudio.playWin()
          spawnFood()
        } else {
          snake.pop()
        }
      }

      // Draw Grid Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#022c22")
      bgGrad.addColorStop(0.7, "#064e3b")
      bgGrad.addColorStop(1, "#022c22")
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Grid lines
      ctx.strokeStyle = "rgba(16, 185, 129, 0.04)"
      ctx.lineWidth = 1
      for (let i = 0; i <= GRID_COUNT; i++) {
        ctx.beginPath()
        ctx.moveTo(i * cellSize, 0)
        ctx.lineTo(i * cellSize, canvas.height)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, i * cellSize)
        ctx.lineTo(canvas.width, i * cellSize)
        ctx.stroke()
      }

      // Draw Food
      ctx.save()
      const fx = food.x * cellSize + cellSize / 2
      const fy = food.y * cellSize + cellSize / 2
      const fr = cellSize / 2 - 2
      ctx.translate(fx, fy)
      const coinGrad = ctx.createRadialGradient(-1, -1, 1, 0, 0, fr)
      coinGrad.addColorStop(0, "#fde047")
      coinGrad.addColorStop(0.5, "#eab308")
      coinGrad.addColorStop(1, "#a16207")
      ctx.fillStyle = coinGrad
      ctx.shadowBlur = 6
      ctx.shadowColor = "rgba(234, 179, 8, 0.7)"
      ctx.beginPath()
      ctx.arc(0, 0, fr, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(0, 0, fr - 2, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      // Draw Snake
      snake.forEach((segment, idx) => {
        const sx = segment.x * cellSize
        const sy = segment.y * cellSize
        const padding = 1.5
        const size = cellSize - padding * 2
        ctx.save()

        if (idx === 0) {
          // Head
          const headGrad = ctx.createLinearGradient(sx, sy, sx + size, sy + size)
          headGrad.addColorStop(0, "#fbbf24")
          headGrad.addColorStop(1, "#d97706")
          ctx.fillStyle = headGrad
          ctx.shadowBlur = 8
          ctx.shadowColor = "#f59e0b"
          ctx.beginPath()
          ctx.roundRect(sx + padding, sy + padding, size, size, 6)
          ctx.fill()

          // Eyes
          ctx.shadowBlur = 0
          ctx.fillStyle = "#ffffff"
          const dir = snakeDirRef.current
          if (dir.x !== 0) {
            ctx.beginPath()
            ctx.arc(sx + cellSize / 2, sy + 5, 2, 0, Math.PI * 2)
            ctx.arc(sx + cellSize / 2, sy + size - 3, 2, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = "#000000"
            ctx.beginPath()
            ctx.arc(sx + cellSize / 2 + dir.x * 1, sy + 5, 1, 0, Math.PI * 2)
            ctx.arc(sx + cellSize / 2 + dir.x * 1, sy + size - 3, 1, 0, Math.PI * 2)
            ctx.fill()
          } else {
            ctx.beginPath()
            ctx.arc(sx + 5, sy + cellSize / 2, 2, 0, Math.PI * 2)
            ctx.arc(sx + size - 3, sy + cellSize / 2, 2, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = "#000000"
            ctx.beginPath()
            ctx.arc(sx + 5, sy + cellSize / 2 + dir.y * 1, 1, 0, Math.PI * 2)
            ctx.arc(sx + size - 3, sy + cellSize / 2 + dir.y * 1, 1, 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          // Body
          const bodyGrad = ctx.createLinearGradient(sx, sy, sx + size, sy + size)
          bodyGrad.addColorStop(0, "#10b981")
          bodyGrad.addColorStop(1, "#047857")
          ctx.fillStyle = bodyGrad
          const opacity = Math.max(0.4, 1 - idx / snake.length)
          ctx.globalAlpha = opacity
          ctx.beginPath()
          ctx.roundRect(sx + padding, sy + padding, size, size, 4)
          ctx.fill()
        }
        ctx.restore()
      })

      // HUD
      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 13px sans-serif"
      ctx.textAlign = "left"
      ctx.shadowBlur = 0
      ctx.fillText(`SKOR: ${score}`, 16, 26)

      if (isStationary) {
        ctx.save()
        ctx.fillStyle = "rgba(16, 185, 129, 0.9)"
        ctx.font = "bold 11px sans-serif"
        ctx.textAlign = "center"
        ctx.shadowBlur = 10
        ctx.shadowColor = "#10b981"
        ctx.fillText("TEKAN TOMBOL ARAH / WASD UNTUK MULAI", canvas.width / 2, canvas.height / 2 + 45)
        ctx.restore()
      }

      setCurrentScore(score)
      gameLoopRef.current = requestAnimationFrame(draw)
    }

    gameLoopRef.current = requestAnimationFrame(draw)
  }, [hasRevived, handleSubmitScore])

  const startGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.snakeEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)
    setCurrentScore(0); setHasRevived(false); setModalType(null); setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()
    setTimeout(() => initSnakeGame(0, false), 100)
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
      <div className="bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-800/40 rounded-lg p-4 text-white shadow-xl mb-6 flex items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-3">
          <button onClick={() => { stopGame(); router.push("/dashboard/game") }} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 cursor-pointer"><ArrowLeft size={16} /></button>
          <div>
            <h1 className="text-base font-black flex items-center gap-2"><Layers size={18} className="text-emerald-400" /> Ular Cuan</h1>
            <p className="text-[10px] text-emerald-300/70">Kumpulkan koin emas, hindari tabrakan!</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-emerald-900/60 border border-emerald-700/30 px-3 py-2 rounded-lg flex items-center gap-2">
            <BatteryCharging size={14} className="text-emerald-400" />
            <span className="text-sm font-bold">{localEnergy}</span>
          </div>
          <button onClick={() => setAudioEnabled(!audioEnabled)} className="p-2 rounded-lg bg-emerald-800/50 text-emerald-400 cursor-pointer">{audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
        </div>
      </div>

      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center min-h-[400px] relative overflow-hidden">
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-16 gap-4">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Layers size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Ular Cuan</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Gunakan tombol arah panah atau WASD untuk mengendalikan ular. Kumpulkan koin emas sebanyak mungkin tanpa menabrak tembok atau tubuh sendiri!</p>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.snakeEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            <button onClick={startGame} disabled={localEnergy < (config?.snakeEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">
              Mulai Main
            </button>
          </div>
        )}

        {isPlaying && (
          <div className="flex flex-col items-center gap-4 w-full">
            <canvas ref={canvasRef} className="rounded-lg border border-emerald-800/30 w-full max-w-xl" style={{ touchAction: "none" }} />
            {isMobileDevice && (
              <div className="flex flex-col items-center gap-2 mt-2 select-none">
                <button onClick={() => (window as any).setSnakeDirection?.({ x: 0, y: -1 })} className="w-12 h-12 rounded-lg bg-slate-900 text-white font-black border border-emerald-700/30 active:bg-emerald-800">↑</button>
                <div className="flex gap-10">
                  <button onClick={() => (window as any).setSnakeDirection?.({ x: -1, y: 0 })} className="w-12 h-12 rounded-lg bg-slate-900 text-white font-black border border-emerald-700/30 active:bg-emerald-800">←</button>
                  <button onClick={() => (window as any).setSnakeDirection?.({ x: 1, y: 0 })} className="w-12 h-12 rounded-lg bg-slate-900 text-white font-black border border-emerald-700/30 active:bg-emerald-800">→</button>
                </div>
                <button onClick={() => (window as any).setSnakeDirection?.({ x: 0, y: 1 })} className="w-12 h-12 rounded-lg bg-slate-900 text-white font-black border border-emerald-700/30 active:bg-emerald-800">↓</button>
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
