"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { Play, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy } from "lucide-react"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface Platform {
  x: number
  y: number
  w: number
  h: number
  type: "normal" | "moving" | "fragile"
  dx?: number
  broken?: boolean
  item: "coin" | "booster" | null
}

export default function CuanJumpPage() {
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
    const result = await submitScore("jump", score)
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

  const initJumpGame = useCallback((startingScore = 0, isRevived = false) => {
    const canvas = canvasRef.current
    if (!canvas) { setTimeout(() => initJumpGame(startingScore, isRevived), 50); return }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = Math.min(window.innerWidth - 32, 600)
    canvas.height = 500

    let score = startingScore
    let gameOver = false

    const player = {
      x: canvas.width / 2,
      y: canvas.height - 100,
      vy: -10,
      r: 10,
      gravity: 0.32,
      jumpForce: -9.5,
      targetX: canvas.width / 2,
      boosterTimer: 0
    }

    let platforms: Platform[] = []

    const spawnInitialPlatforms = () => {
      platforms = []
      // Base platform
      platforms.push({
        x: canvas.width / 2 - 40,
        y: canvas.height - 40,
        w: 80,
        h: 12,
        type: "normal",
        item: null
      })

      let cy = canvas.height - 100
      while (cy > 0) {
        const rand = Math.random()
        let type: "normal" | "moving" | "fragile" = "normal"
        let dx: number | undefined = undefined

        if (rand < 0.25) {
          type = "moving"
          dx = Math.random() > 0.5 ? 1.5 : -1.5
        } else if (rand < 0.4) {
          type = "fragile"
        }

        let item: "coin" | "booster" | null = null
        if (type === "normal" || type === "moving") {
          const itemRand = Math.random()
          if (itemRand < 0.15) {
            item = "coin"
          } else if (itemRand < 0.04) {
            item = "booster"
          }
        }

        platforms.push({
          x: Math.random() * (canvas.width - 70),
          y: cy,
          w: 60,
          h: 12,
          type,
          dx,
          item
        })
        cy -= 65 + Math.random() * 25
      }
    }

    spawnInitialPlatforms()

    let keys: Record<string, boolean> = {}
    const onKeyDown = (e: KeyboardEvent) => { keys[e.key] = true }
    const onKeyUp = (e: KeyboardEvent) => { keys[e.key] = false }

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)

    const handleMove = (clientX: number) => {
      const rect = canvas.getBoundingClientRect()
      const scaleX = canvas.width / rect.width
      player.targetX = (clientX - rect.left) * scaleX
    }

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX)
    const onTouchMove = (e: TouchEvent) => { if (e.touches.length > 0) handleMove(e.touches[0].clientX) }

    canvas.addEventListener("mousemove", onMouseMove)
    canvas.addEventListener("touchmove", onTouchMove, { passive: true })

    const moveLeftMobile = () => { player.targetX = Math.max(10, player.targetX - 35) }
    const moveRightMobile = () => { player.targetX = Math.min(canvas.width - 10, player.targetX + 35) }
    ;(window as any).moveJumpLeft = moveLeftMobile
    ;(window as any).moveJumpRight = moveRightMobile

    const endGame = (crashed: boolean) => {
      gameOver = true
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      canvas.removeEventListener("mousemove", onMouseMove)
      canvas.removeEventListener("touchmove", onTouchMove)
      delete (window as any).moveJumpLeft
      delete (window as any).moveJumpRight

      if (crashed && !isRevived && !hasRevived) {
        setPendingScore(score)
        setModalType("revive")
        resumeGameCallback.current = () => {
          setHasRevived(true)
          setModalType(null)
          setTimeout(() => initJumpGame(score, true), 100)
        }
      } else {
        handleSubmitScore(score)
      }
    }

    const draw = () => {
      if (gameOver) return

      if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
        player.targetX = Math.max(10, player.x - 7)
      }
      if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
        player.targetX = Math.min(canvas.width - 10, player.x + 7)
      }

      player.x += (player.targetX - player.x) * 0.25

      if (player.boosterTimer > 0) {
        player.vy = -14
        player.boosterTimer--
        if (player.boosterTimer === 0) {
          player.gravity = 0.32
        }
      } else {
        player.vy += player.gravity
      }
      player.y += player.vy

      // Screen scrolling
      if (player.y < canvas.height / 2) {
        const offset = canvas.height / 2 - player.y
        player.y = canvas.height / 2
        score += Math.round(offset / 3)
        platforms.forEach(p => { p.y += offset })
      }

      // Recycle platforms
      platforms.forEach((p, idx) => {
        if (p.y > canvas.height + 20) {
          platforms.splice(idx, 1)
          let highestY = canvas.height
          platforms.forEach(p2 => { if (p2.y < highestY) highestY = p2.y })

          const rand = Math.random()
          let type: "normal" | "moving" | "fragile" = "normal"
          let dx: number | undefined = undefined

          if (rand < 0.3) {
            type = "moving"
            dx = Math.random() > 0.5 ? 1.8 : -1.8
          } else if (rand < 0.45) {
            type = "fragile"
          }

          let item: "coin" | "booster" | null = null
          if (type === "normal" || type === "moving") {
            const itemRand = Math.random()
            if (itemRand < 0.2) item = "coin"
            else if (itemRand < 0.05) item = "booster"
          }

          platforms.push({
            x: Math.random() * (canvas.width - 70),
            y: highestY - 65 - Math.random() * 25,
            w: 60,
            h: 12,
            type,
            dx,
            item
          })
        }
      })

      // Collision checks platforms
      if (player.vy > 0 && player.boosterTimer === 0) {
        platforms.forEach(p => {
          if (p.broken) return
          if (player.x + player.r >= p.x && player.x - player.r <= p.x + p.w && player.y + player.r >= p.y && player.y - player.r <= p.y + p.h) {
            if (p.type === "fragile") {
              p.broken = true
              GameAudio.playExplode()
            } else {
              player.vy = player.jumpForce
              GameAudio.playJump()
            }
          }
        })
      }

      // Items collide
      platforms.forEach(p => {
        if (p.broken || !p.item) return
        const itemX = p.x + p.w / 2
        const itemY = p.y - 10
        const dist = Math.hypot(player.x - itemX, player.y - itemY)
        if (dist < player.r + 8) {
          if (p.item === "coin") {
            score += 15
            GameAudio.playWin()
          } else if (p.item === "booster") {
            player.boosterTimer = 100
            player.vy = -14
            GameAudio.playPowerUp()
          }
          p.item = null
        }
      })

      // Falling down
      if (player.y > canvas.height + 20) {
        GameAudio.playExplode()
        endGame(true)
        return
      }

      // Draw
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#022c22")
      bgGrad.addColorStop(0.7, "#064e3b")
      bgGrad.addColorStop(1, "#022c22")
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.strokeStyle = "rgba(16, 185, 129, 0.04)"
      ctx.lineWidth = 1
      for (let i = 0; i <= canvas.width; i += 40) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke()
      }
      for (let i = 0; i <= canvas.height; i += 40) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke()
      }

      // Platforms
      platforms.forEach(p => {
        if (p.broken) return
        let color1 = "#059669"
        let color2 = "#047857"
        if (p.type === "moving") {
          color1 = "#2563eb"
          color2 = "#1d4ed8"
          if (p.dx) {
            p.x += p.dx
            if (p.x < 0 || p.x > canvas.width - p.w) p.dx *= -1
          }
        } else if (p.type === "fragile") {
          color1 = "#ea580c"
          color2 = "#c2410c"
        }

        const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h)
        grad.addColorStop(0, color1)
        grad.addColorStop(1, color2)
        ctx.fillStyle = grad
        ctx.shadowBlur = 4
        ctx.shadowColor = color1
        ctx.beginPath()
        ctx.roundRect(p.x, p.y, p.w, p.h, 4)
        ctx.fill()
        ctx.shadowBlur = 0

        // Draw items
        if (p.item === "coin") {
          ctx.save()
          ctx.fillStyle = "#fbbf24"
          ctx.strokeStyle = "#ffffff44"
          ctx.shadowBlur = 6
          ctx.shadowColor = "#eab308"
          ctx.beginPath()
          ctx.arc(p.x + p.w / 2, p.y - 8, 6, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        } else if (p.item === "booster") {
          ctx.save()
          ctx.fillStyle = "#ec4899"
          ctx.beginPath()
          ctx.moveTo(p.x + p.w / 2 - 4, p.y - 2)
          ctx.lineTo(p.x + p.w / 2, p.y - 12)
          ctx.lineTo(p.x + p.w / 2 + 4, p.y - 2)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
      })

      // Player
      ctx.save()
      ctx.translate(player.x, player.y)
      if (player.boosterTimer > 0) {
        ctx.fillStyle = Math.random() > 0.5 ? "#fbbf24" : "#ec4899"
        ctx.beginPath()
        ctx.moveTo(-4, 8)
        ctx.lineTo(0, 18 + Math.random() * 10)
        ctx.lineTo(4, 8)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = player.boosterTimer > 0 ? "#ec4899" : "#fbbf24"
      ctx.shadowBlur = 10
      ctx.shadowColor = player.boosterTimer > 0 ? "#f472b6" : "#fde047"
      ctx.beginPath()
      ctx.arc(0, 0, player.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // HUD
      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 13px sans-serif"
      ctx.textAlign = "left"
      ctx.fillText(`SKOR: ${score}`, 16, 26)
      ctx.textAlign = "right"
      ctx.fillText("CUAN JUMP", canvas.width - 16, 26)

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
    const cost = config?.jumpEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)
    setCurrentScore(0); setHasRevived(false); setModalType(null); setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()
    setTimeout(() => initJumpGame(0, false), 100)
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
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Play size={18} className="text-emerald-400 shrink-0" /> Cuan Jump</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Lompat lebih tinggi, raih cuan maksimal!</p>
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
              <h2 className="text-xl font-black text-white mb-2">Cuan Jump</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Gunakan mouse atau tombol arah A/D untuk mengarahkan lompatan ke kiri dan kanan. Gunakan platform untuk naik setinggi mungkin, ambil koin dan roket booster!</p>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.jumpEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            <button onClick={startGame} disabled={localEnergy < (config?.jumpEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">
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
            {isMobileDevice && (
              <div className="flex gap-4 mt-2 select-none w-full max-w-2xl">
                <button onClick={() => (window as any).moveJumpLeft?.()} className="flex-1 py-4 bg-slate-900 text-white font-black rounded-lg border border-emerald-700/30 cursor-pointer text-lg active:bg-emerald-850">← Kiri</button>
                <button onClick={() => (window as any).moveJumpRight?.()} className="flex-1 py-4 bg-slate-900 text-white font-black rounded-lg border border-emerald-700/30 cursor-pointer text-lg active:bg-emerald-850">Kanan →</button>
              </div>
            )}
          </div>
        )}

        {/* Revive Modal */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-lg font-black text-white mb-1">Jatuh!</h3>
              <p className="text-[12px] text-slate-400 mb-2">Skor kamu: <span className="text-emerald-400 font-bold">{pendingScore}</span></p>
              <p className="text-[11px] text-slate-500 mb-5">Tonton 1 iklan untuk lanjut bermain sekali lagi!</p>
              {refillState === "idle" && (
                <>
                  <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Tonton Iklan & Lanjut</button>
                  <button onClick={() => handleSubmitScore(pendingScore)} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">Selesai & Klaim Skor</button>
                </>
              )}
              {refillState === "cooldown" && <p className="text-2xl font-black text-emerald-400">{cooldownLeft}s</p>}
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
