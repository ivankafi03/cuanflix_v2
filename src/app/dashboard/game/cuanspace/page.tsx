"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { Play, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Sparkles } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

const drawHeart = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.fillStyle = "#ef4444"
  ctx.beginPath()
  ctx.moveTo(x, y - r / 4)
  ctx.bezierCurveTo(x, y - r, x - r, y - r, x - r, y - r / 4)
  ctx.bezierCurveTo(x - r, y + r / 3, x - r / 4, y + r * 0.8, x, y + r)
  ctx.bezierCurveTo(x + r / 4, y + r * 0.8, x + r, y + r / 3, x + r, y - r / 4)
  ctx.bezierCurveTo(x + r, y - r, x, y - r, x, y - r / 4)
  ctx.fill()
}

export default function CuanSpacePage() {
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
    const result = await submitScore("space", score)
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

  const initSpaceGame = useCallback((startingScore = 0, isRevived = false) => {
    const canvas = canvasRef.current
    if (!canvas) { setTimeout(() => initSpaceGame(startingScore, isRevived), 50); return }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = Math.min(window.innerWidth - 32, 700)
    canvas.height = 400

    let score = startingScore
    let lives = 3
    let gameOver = false

    const player = {
      x: canvas.width / 2,
      y: canvas.height - 40,
      r: 15,
      speed: 6,
      targetX: canvas.width / 2
    }

    let bullets: Array<{ x: number; y: number; r: number; speed: number }> = []
    let enemies: Array<{ x: number; y: number; r: number; speed: number; type: string; color: string; symbol: string; hits?: number; dx?: number }> = []
    let stars: Array<{ x: number; y: number; size: number; speed: number }> = []

    for (let i = 0; i < 20; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.5 + 0.5,
        speed: Math.random() * 0.5 + 0.2
      })
    }

    let lastShot = 0
    const shootInterval = 250
    let lastSpawn = Date.now()
    const spawnDelay = 1200

    const triggerShoot = () => {
      const now = Date.now()
      if (now - lastShot >= shootInterval) {
        bullets.push({ x: player.x, y: player.y - 12, r: 3, speed: 8 })
        GameAudio.playLaser()
        lastShot = now
      }
    }

    let keys: Record<string, boolean> = {}
    let isMouseDown = false

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.key] = true
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        triggerShoot()
        e.preventDefault()
      }
      if (["ArrowLeft", "ArrowRight", "a", "d", "A", "D"].includes(e.key)) {
        e.preventDefault()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => { keys[e.key] = false }

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        isMouseDown = true
        triggerShoot()
      }
    }
    const onMouseUp = () => { isMouseDown = false }

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    canvas.addEventListener("mousedown", onMouseDown)
    window.addEventListener("mouseup", onMouseUp)

    const handleMove = (clientX: number) => {
      const rect = canvas.getBoundingClientRect()
      const scaleX = canvas.width / rect.width
      player.targetX = (clientX - rect.left) * scaleX
    }

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX)
    const onTouchMove = (e: TouchEvent) => { if (e.touches.length > 0) handleMove(e.touches[0].clientX) }

    canvas.addEventListener("mousemove", onMouseMove)
    canvas.addEventListener("touchmove", onTouchMove, { passive: true })

    const moveLeftMobile = () => { player.targetX = Math.max(20, player.targetX - 25) }
    const moveRightMobile = () => { player.targetX = Math.min(canvas.width - 20, player.targetX + 25) }
    const fireMobile = () => { triggerShoot() }

    ;(window as any).moveSpaceLeft = moveLeftMobile
    ;(window as any).moveSpaceRight = moveRightMobile
    ;(window as any).fireSpaceLaser = fireMobile

    const endGame = (crashed: boolean) => {
      gameOver = true
      isMouseDown = false
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)

      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      canvas.removeEventListener("mousedown", onMouseDown)
      window.removeEventListener("mouseup", onMouseUp)
      canvas.removeEventListener("mousemove", onMouseMove)
      canvas.removeEventListener("touchmove", onTouchMove)

      delete (window as any).moveSpaceLeft
      delete (window as any).moveSpaceRight
      delete (window as any).fireSpaceLaser

      if (crashed && !isRevived && !hasRevived) {
        setPendingScore(score)
        setModalType("revive")
        resumeGameCallback.current = () => {
          setHasRevived(true)
          setModalType(null)
          setTimeout(() => initSpaceGame(score, true), 100)
        }
      } else {
        handleSubmitScore(score)
      }
    }

    let shakeTimer = 0

    const draw = () => {
      if (gameOver) return

      stars.forEach(star => {
        star.y += star.speed
        if (star.y > canvas.height) {
          star.y = 0
          star.x = Math.random() * canvas.width
        }
      })

      player.x += (player.targetX - player.x) * 0.2
      if (player.x < 20) player.x = 20
      if (player.x > canvas.width - 20) player.x = canvas.width - 20

      if (keys[" "] || keys["ArrowUp"] || keys["w"] || keys["W"] || isMouseDown) {
        triggerShoot()
      }
      if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
        player.targetX = Math.max(20, player.x - player.speed - 2)
      }
      if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
        player.targetX = Math.min(canvas.width - 20, player.x + player.speed + 2)
      }

      bullets.forEach((b, bIdx) => {
        b.y -= b.speed
        if (b.y < 0) bullets.splice(bIdx, 1)
      })

      // Spawn
      const now = Date.now()
      if (now - lastSpawn > spawnDelay) {
        lastSpawn = now
        const rand = Math.random()
        let type = "asteroid"
        let r = 16
        let speed = Math.random() * 1.5 + 1.2
        let color = "#ef4444"
        let hits = 1
        let dx = 0

        if (rand < 0.45) {
          type = "asteroid"
          r = 16 + Math.random() * 6
          speed = Math.random() * 1.2 + 1.2
          color = "#94a3b8"
          hits = 2
        } else if (rand < 0.65) {
          type = "alien"
          r = 13
          speed = Math.random() * 1.0 + 1.5
          color = "#a855f7"
          dx = Math.random() > 0.5 ? 1.5 : -1.5
        } else if (rand < 0.8) {
          type = "piggy"
          r = 14
          speed = Math.random() * 0.8 + 1.8
          color = "#ec4899"
        } else if (rand < 0.94) {
          type = "coin"
          r = 10
          speed = Math.random() * 1 + 2
          color = "#fbbf24"
        } else {
          type = "heart"
          r = 12
          speed = Math.random() * 0.5 + 2
          color = "#f43f5e"
        }
        enemies.push({ x: Math.random() * (canvas.width - 40) + 20, y: -20, r, speed, type, color, symbol: "", hits, dx })
      }

      // Move & Collide
      enemies.forEach((e, eIdx) => {
        e.y += e.speed
        if (e.dx) {
          e.x += e.dx
          if (e.x < e.r || e.x > canvas.width - e.r) e.dx *= -1
        }

        if (e.y > canvas.height + 20) {
          enemies.splice(eIdx, 1)
          return
        }

        // Bullet collide
        bullets.forEach((b, bIdx) => {
          const dist = Math.hypot(b.x - e.x, b.y - e.y)
          if (dist < b.r + e.r) {
            bullets.splice(bIdx, 1)
            if (e.hits && e.hits > 1) {
              e.hits--
              GameAudio.playTick()
            } else {
              enemies.splice(eIdx, 1)
              GameAudio.playExplode()
              if (e.type === "asteroid") score += 5
              else if (e.type === "alien") score += 20
              else if (e.type === "piggy") score += 15
            }
          }
        })

        // Player collide
        const pDist = Math.hypot(player.x - e.x, player.y - e.y)
        if (pDist < player.r + e.r) {
          enemies.splice(eIdx, 1)
          if (e.type === "coin") {
            score += 5
            GameAudio.playWin()
          } else if (e.type === "heart") {
            lives = Math.min(5, lives + 1)
            GameAudio.playPowerUp()
          } else {
            lives--
            shakeTimer = 10
            GameAudio.playExplode()
            if (lives <= 0) {
              endGame(true)
              return
            }
          }
        }
      })

      // Draw
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#020617")
      bgGrad.addColorStop(0.7, "#0f172a")
      bgGrad.addColorStop(1, "#020617")
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.save()
      if (shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8)
        shakeTimer--
      }

      // Stars
      ctx.fillStyle = "rgba(16, 185, 129, 0.3)"
      stars.forEach(star => {
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
        ctx.fill()
      })

      // Bullets
      ctx.fillStyle = "#10b981"
      ctx.shadowBlur = 6
      ctx.shadowColor = "#10b981"
      bullets.forEach(b => {
        ctx.beginPath()
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.shadowBlur = 0

      // Player Rocket
      ctx.save()
      ctx.translate(player.x, player.y)
      // Thruster Flame
      ctx.fillStyle = Math.random() > 0.5 ? "#f59e0b" : "#ef4444"
      ctx.beginPath()
      ctx.moveTo(-5, 12)
      ctx.lineTo(0, 20 + Math.random() * 8)
      ctx.lineTo(5, 12)
      ctx.closePath()
      ctx.fill()
      // Rocket Wings/Body
      ctx.fillStyle = "#059669"
      ctx.strokeStyle = "#34d399"
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(0, -16)
      ctx.lineTo(12, 10)
      ctx.lineTo(5, 6)
      ctx.lineTo(-5, 6)
      ctx.lineTo(-12, 10)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      // Cabin glass
      ctx.fillStyle = "#e2e8f0"
      ctx.beginPath()
      ctx.arc(0, -2, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // Enemies
      enemies.forEach(e => {
        ctx.save()
        ctx.translate(e.x, e.y)
        if (e.type === "asteroid") {
          ctx.fillStyle = "#94a3b8"
          ctx.beginPath()
          ctx.arc(0, 0, e.r, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = "#64748b"
          ctx.beginPath()
          ctx.arc(-e.r * 0.3, -e.r * 0.3, e.r * 0.25, 0, Math.PI * 2)
          ctx.arc(e.r * 0.2, e.r * 0.4, e.r * 0.2, 0, Math.PI * 2)
          ctx.fill()
        } else if (e.type === "alien") {
          ctx.fillStyle = "#a855f7"
          ctx.beginPath()
          ctx.ellipse(0, 2, e.r, e.r * 0.5, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = "#38bdf8"
          ctx.beginPath()
          ctx.arc(0, -1, e.r * 0.5, Math.PI, 0)
          ctx.fill()
        } else if (e.type === "piggy") {
          ctx.fillStyle = "#f472b6"
          ctx.beginPath()
          ctx.arc(0, 0, e.r, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = "#f43f5e"
          ctx.beginPath()
          ctx.arc(0, e.r * 0.2, e.r * 0.3, 0, Math.PI * 2)
          ctx.fill()
        } else if (e.type === "coin") {
          const coinGrad = ctx.createRadialGradient(-1, -1, 1, 0, 0, e.r)
          coinGrad.addColorStop(0, "#fde047")
          coinGrad.addColorStop(1, "#d97706")
          ctx.fillStyle = coinGrad
          ctx.beginPath()
          ctx.arc(0, 0, e.r, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = "#78350f"
          ctx.font = `bold ${e.r * 1.1}px sans-serif`
          ctx.textAlign = "center"; ctx.textBaseline = "middle"
          ctx.fillText("$", 0, 0)
        } else if (e.type === "heart") {
          drawHeart(ctx, 0, -2, e.r)
        }
        ctx.restore()
      })

      ctx.restore() // shake

      // HUD
      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 13px sans-serif"
      ctx.textAlign = "left"
      ctx.fillText(`SKOR: ${score}`, 16, 26)
      ctx.textAlign = "center"
      ctx.fillText("CUAN SPACE", canvas.width / 2, 26)
      ctx.textAlign = "right"
      for (let i = 0; i < lives; i++) {
        drawHeart(ctx, canvas.width - 20 - i * 16, 20, 6)
      }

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
    const cost = config?.spaceEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)
    setCurrentScore(0); setHasRevived(false); setModalType(null); setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()
    setTimeout(() => initSpaceGame(0, false), 100)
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
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Sparkles size={18} className="text-emerald-400 shrink-0" /> Cuan Space</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Tembak alien, hindari asteroid!</p>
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
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Sparkles size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Cuan Space</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Gunakan mouse atau tombol arah A/D untuk bergerak, tahan SPASI atau klik layar untuk menembakkan laser. Tembak musuh dan kumpulkan koin!</p>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.spaceEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            <button onClick={startGame} disabled={localEnergy < (config?.spaceEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">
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
              <div className="flex gap-4 mt-2 select-none w-full max-w-3xl">
                <button onClick={() => (window as any).moveSpaceLeft?.()} className="flex-1 py-4 bg-slate-900 text-white font-black rounded-lg border border-emerald-700/30 cursor-pointer text-lg active:bg-emerald-850">Kiri</button>
                <button onClick={() => (window as any).fireSpaceLaser?.()} className="flex-1 py-4 bg-red-800 text-white font-black rounded-lg border border-red-700/30 cursor-pointer text-lg active:bg-red-900">Tembak</button>
                <button onClick={() => (window as any).moveSpaceRight?.()} className="flex-1 py-4 bg-slate-900 text-white font-black rounded-lg border border-emerald-700/30 cursor-pointer text-lg active:bg-emerald-850">Kanan</button>
              </div>
            )}
          </div>
        )}

        {/* Revive Modal */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-lg font-black text-white mb-1">Hancur!</h3>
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
