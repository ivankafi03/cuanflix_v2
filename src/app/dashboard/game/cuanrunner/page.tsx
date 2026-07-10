"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { Play, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

export default function CuanRunnerPage() {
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
  const submittingRef = useRef(false)

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => () => {
    if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    if (cooldownRef.current) clearInterval(cooldownRef.current)
  }, [])

  const handleSubmitScore = useCallback(async (score: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    const result = await submitScore("runner", score)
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

  const initRunnerGame = useCallback((startingScore = 0, isRevived = false) => {
    const canvas = canvasRef.current
    if (!canvas) { setTimeout(() => initRunnerGame(startingScore, isRevived), 50); return }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = Math.min(window.innerWidth - 32, 700)
    canvas.height = 300

    let score = startingScore
    let speed = 4
    let scoreProgress = 0
    let gameOver = false
    const gameStart = Date.now()
    const baseSpeed = isRevived ? Math.min(10, 4 + Math.floor(startingScore / 150)) : 4

    const player = {
      x: 60,
      y: canvas.height - 50,
      r: 12,
      vy: 0,
      gravity: 0.6,
      jumpPower: -11,
      jumpCount: 0,
      angle: 0
    }

    let obstacles: Array<{ x: number; y: number; width: number; height: number; type: string; color: string; active: boolean }> = []
    let trail: Array<{ x: number; y: number }> = []
    let stars: Array<{ x: number; y: number; size: number; speed: number }> = []

    for (let i = 0; i < 15; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.5 + 0.5,
        speed: Math.random() * 0.4 + 0.1
      })
    }

    let lastSpawn = Date.now()
    const spawnDelay = 1800

    const triggerJump = () => {
      if (player.jumpCount < 2) {
        player.vy = player.jumpPower
        player.jumpCount++
        GameAudio.playJump()
      }
    }

    const onAction = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== " " && e.key !== "ArrowUp") return
      e.preventDefault()
      triggerJump()
    }

    canvas.addEventListener("pointerdown", onAction)
    window.addEventListener("keydown", onAction)
    ;(window as any).runnerJump = triggerJump

    const endGame = (crashed: boolean) => {
      gameOver = true
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
      canvas.removeEventListener("pointerdown", onAction)
      window.removeEventListener("keydown", onAction)
      delete (window as any).runnerJump

      if (crashed && !isRevived && !hasRevived) {
        setPendingScore(score)
        setModalType("revive")
        resumeGameCallback.current = () => {
          setHasRevived(true)
          setModalType(null)
          setTimeout(() => initRunnerGame(score, true), 100)
        }
      } else {
        handleSubmitScore(score)
      }
    }

    const draw = () => {
      if (gameOver) return

      // Physics
      player.vy += player.gravity
      player.y += player.vy
      const groundY = canvas.height - 40
      if (player.y > groundY - player.r) {
        player.y = groundY - player.r
        player.vy = 0
        player.jumpCount = 0
      }

      player.angle += 0.15

      // Spawn obstacles
      const now = Date.now()
      const currentSpawnDelay = Math.max(1000, 1800 - (speed - 4) * 150)
      if (now - lastSpawn > currentSpawnDelay) {
        lastSpawn = now
        const rand = Math.random()
        let type = "spike"
        let color = "#ef4444"
        let w = 15, h = 25
        let oy = groundY - h
        if (rand < 0.45) {
          type = "spike"
          color = "#ef4444"
        } else if (rand < 0.75) {
          type = "bomb"
          color = "#f97316"
          w = 18
          h = 18
          oy = groundY - 45 - Math.random() * 50
        } else {
          type = "coin"
          color = "#fbbf24"
          w = 14
          h = 14
          oy = groundY - 30 - Math.random() * 50
        }
        obstacles.push({ x: canvas.width + 20, y: oy, width: w, height: h, type, color, active: true })
      }

      // Update obstacles
      obstacles.forEach((obs, index) => {
        obs.x -= speed
        if (obs.x < -40) obstacles.splice(index, 1)

        // Collision Check
        if (obs.active && obs.x < player.x + player.r && obs.x + obs.width > player.x - player.r) {
          const py = player.y
          if (obs.type === "coin") {
            if (py + player.r > obs.y && py - player.r < obs.y + obs.height) {
              obs.active = false
              score += 10
              GameAudio.playClick()
            }
          } else {
            if (py + player.r > obs.y && py - player.r < obs.y + obs.height) {
              GameAudio.playExplode()
              endGame(true)
              return
            }
          }
        }
      })

      // Increase speed and score
      scoreProgress += 0.033
      score += Math.floor(scoreProgress)
      scoreProgress = scoreProgress % 1
      const elapsedSeconds = (Date.now() - gameStart) / 1000
      speed = Math.min(12, baseSpeed + Math.floor(elapsedSeconds / 15))

      trail.push({ x: player.x, y: player.y })
      if (trail.length > 8) trail.shift()

      // Move background stars
      stars.forEach(star => {
        star.x -= star.speed + speed * 0.1
        if (star.x < -5) {
          star.x = canvas.width + 5
          star.y = Math.random() * canvas.height
        }
      })

      // Draw Background Gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#022c22")
      bgGrad.addColorStop(0.7, "#064e3b")
      bgGrad.addColorStop(1, "#022c22")
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Parallax Stars
      ctx.fillStyle = "rgba(16, 185, 129, 0.3)"
      stars.forEach(star => {
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
        ctx.fill()
      })

      // Parallax Hills
      ctx.fillStyle = "rgba(4, 120, 87, 0.08)"
      ctx.beginPath()
      ctx.moveTo(0, groundY)
      ctx.quadraticCurveTo(120, groundY - 60, 240, groundY - 20)
      ctx.quadraticCurveTo(320, groundY - 50, 400, groundY - 30)
      ctx.lineTo(canvas.width, groundY)
      ctx.lineTo(0, groundY)
      ctx.fill()

      // Ground
      ctx.fillStyle = "#022c22"
      ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY)
      ctx.strokeStyle = "#10b981"
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(0, groundY)
      ctx.lineTo(canvas.width, groundY)
      ctx.stroke()

      // Ground pattern
      ctx.strokeStyle = "rgba(16, 185, 129, 0.15)"
      ctx.lineWidth = 1
      for (let i = 0; i < canvas.width; i += 30) {
        ctx.beginPath()
        ctx.moveTo(i, groundY + 2)
        ctx.lineTo(i - 8, canvas.height)
        ctx.stroke()
      }

      // Draw Player Trail
      trail.forEach((pos, idx) => {
        const opacity = ((idx + 1) / trail.length) * 0.35
        const radius = player.r * ((idx + 1) / trail.length) * 0.8
        ctx.fillStyle = `rgba(251, 191, 36, ${opacity})`
        ctx.beginPath()
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2)
        ctx.fill()
      })

      // Draw Player (Gold Coin)
      ctx.save()
      ctx.translate(player.x, player.y)
      ctx.rotate(player.angle)
      const coinGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, player.r)
      coinGrad.addColorStop(0, "#fde047")
      coinGrad.addColorStop(0.5, "#eab308")
      coinGrad.addColorStop(1, "#a16207")
      ctx.fillStyle = coinGrad
      ctx.shadowBlur = 6
      ctx.shadowColor = "rgba(234, 179, 8, 0.6)"
      ctx.beginPath()
      ctx.arc(0, 0, player.r, 0, Math.PI * 2)
      ctx.fill()
      // Inner ring
      ctx.shadowBlur = 0
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(0, 0, player.r - 3, 0, Math.PI * 2)
      ctx.stroke()
      // Rp text
      ctx.fillStyle = "#78350f"
      ctx.font = "bold 9px sans-serif"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("Rp", 0.5, 0.5)
      ctx.restore()

      // Draw Obstacles
      obstacles.forEach(obs => {
        if (!obs.active) return
        if (obs.type === "spike") {
          const spikeGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height)
          spikeGrad.addColorStop(0, "#f43f5e")
          spikeGrad.addColorStop(1, "#9f1239")
          ctx.fillStyle = spikeGrad
          ctx.shadowBlur = 4
          ctx.shadowColor = "#f43f5e"
          ctx.beginPath()
          ctx.moveTo(obs.x, obs.y + obs.height)
          ctx.lineTo(obs.x + obs.width / 2, obs.y)
          ctx.lineTo(obs.x + obs.width, obs.y + obs.height)
          ctx.fill()
          ctx.shadowBlur = 0
          ctx.strokeStyle = "#ffe4e6"
          ctx.lineWidth = 1
          ctx.stroke()
        } else if (obs.type === "bomb") {
          ctx.save()
          ctx.translate(obs.x + obs.width / 2, obs.y + obs.height / 2)
          ctx.fillStyle = "#1e293b"
          ctx.shadowBlur = 4
          ctx.shadowColor = "#f43f5e"
          ctx.beginPath()
          ctx.arc(0, 0, obs.width / 2, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = "#ef4444"
          ctx.beginPath()
          ctx.arc(0, 0, obs.width / 4, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        } else if (obs.type === "coin") {
          ctx.save()
          ctx.translate(obs.x + obs.width / 2, obs.y + obs.height / 2)
          const coinGrad = ctx.createRadialGradient(-1, -1, 1, 0, 0, obs.width / 2)
          coinGrad.addColorStop(0, "#fde047")
          coinGrad.addColorStop(1, "#d97706")
          ctx.fillStyle = coinGrad
          ctx.beginPath()
          ctx.arc(0, 0, obs.width / 2, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }
      })

      // HUD
      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 13px sans-serif"
      ctx.textAlign = "left"
      ctx.shadowBlur = 0
      ctx.fillText(`SKOR: ${score}`, 16, 26)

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
    const cost = config?.runnerEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)
    setCurrentScore(0); setHasRevived(false); setModalType(null); setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()
    setTimeout(() => initRunnerGame(0, false), 100)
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
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Play size={18} className="text-emerald-400 shrink-0" /> Cuan Runner</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Lompat secepat mungkin, kumpulkan koin!</p>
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

      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center min-h-[400px] relative overflow-hidden">
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-16 gap-4">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Play size={40} className="text-white fill-white ml-1" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Cuan Runner</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Tekan SPASI, tombol ATAS atau TAP layar untuk melompat (Bisa Double Jump). Hindari duri dan bom, kumpulkan koin!</p>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.runnerEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            <button onClick={startGame} disabled={localEnergy < (config?.runnerEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/25 cursor-pointer text-[13px]">
              Mulai Main
            </button>
          </div>
        )}

        {isPlaying && (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="flex items-center justify-between w-full max-w-3xl px-2">
              <span className="text-[12px] text-emerald-400 font-bold">Skor: {currentScore}</span>
            </div>
            <canvas ref={canvasRef} className="rounded-lg w-full max-w-3xl" style={{ touchAction: "none" }} />
            {isMobileDevice && (
              <button onClick={() => (window as any).runnerJump?.()} className="w-full max-w-3xl py-4 bg-slate-900 text-white font-black rounded-lg border border-emerald-700/30 cursor-pointer text-xl active:bg-emerald-800">TAP untuk Melompat</button>
            )}
          </div>
        )}

        {/* Revive Modal */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-lg font-black text-white mb-1">Tabrakan!</h3>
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
