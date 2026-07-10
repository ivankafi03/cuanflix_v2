"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { Play, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Sparkles, Heart, Boxes } from "lucide-react"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface Brick {
  x: number
  y: number
  w: number
  h: number
  type: "normal" | "hard" | "iron" | "gold"
  hits: number
  points: number
  color: string
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: string
}

interface PowerUp {
  x: number
  y: number
  vx: number
  vy: number
  type: "wide" | "multiball" | "slow" | "laser" | "coin"
  w: number
  h: number
  color: string
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  alpha: number
  color: string
  radius: number
}

interface LaserBullet {
  x: number
  y: number
  vy: number
}

export default function CuanBreakerPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  const [isPlaying, setIsPlaying] = useState(false)
  const [level, setLevel] = useState(1)
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const [pendingScore, setPendingScore] = useState(0)
  const [hasRevived, setHasRevived] = useState(false)
  const [refillState, setRefillState] = useState<"idle"|"cooldown"|"claimable">("idle")
  const [cooldownLeft, setCooldownLeft] = useState(0)

  // Refs that mirror state for use inside game loop (avoids stale closures)
  const isPlayingRef = useRef(false)
  const livesRef = useRef(3)
  const levelRef = useRef(1)
  const scoreRef = useRef(0)
  const hasRevivedRef = useRef(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const cooldownRef = useRef<NodeJS.Timeout | null>(null)
  const submittingRef = useRef(false)
  const resumeGameCallback = useRef<(() => void) | null>(null)

  // Game Engine state refs
  const paddleX = useRef(200)
  const paddleW = useRef(80)
  const paddleH = 12
  const balls = useRef<Ball[]>([])
  const bricks = useRef<Brick[]>([])
  const powerups = useRef<PowerUp[]>([])
  const particles = useRef<Particle[]>([])
  const lasers = useRef<LaserBullet[]>([])
  const keys = useRef<{ [key: string]: boolean }>({})

  // Powerup active state timers
  const wideTimer = useRef<number>(0)
  const slowTimer = useRef<number>(0)
  const laserTimer = useRef<number>(0)

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      if (cooldownRef.current) clearInterval(cooldownRef.current)
    }
  }, [])

  useEffect(() => {
    if (!isPlaying) return

    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.key] = true
      if (["ArrowLeft", "ArrowRight", "a", "d", "A", "D"].includes(e.key)) {
        e.preventDefault()
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.key] = false
    }

    const handleWindowMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const scaleX = 480 / rect.width
      const clientX = e.clientX - rect.left
      const targetX = clientX * scaleX - paddleW.current / 2
      paddleX.current = Math.max(0, Math.min(480 - paddleW.current, targetX))
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)
    window.addEventListener("mousemove", handleWindowMouseMove)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
      window.removeEventListener("mousemove", handleWindowMouseMove)
    }
  }, [isPlaying])

  const handleSubmitScore = useCallback(async (finalScore: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    const result = await submitScore("breaker", finalScore)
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
    isPlayingRef.current = false
    setIsPlaying(false)
    setModalType(null)
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
  }, [])

  const generateLevelBricks = (lvl: number) => {
    const rows = 3 + lvl
    const cols = 8
    const brickW = 50
    const brickH = 16
    const padding = 6
    const offsetTop = 40
    const offsetLeft = 20

    const list: Brick[] = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * (brickW + padding) + offsetLeft
        const y = r * (brickH + padding) + offsetTop

        // Determine type based on level & row
        let type: "normal" | "hard" | "iron" | "gold" = "normal"
        let hits = 1
        let points = 100
        let color = "#10b981" // Emerald

        if (r === 0 && lvl >= 3) {
          type = "gold"
          points = 500
          color = "#eab308" // Gold
        } else if (r <= 1 && lvl >= 2) {
          type = "iron"
          hits = 2
          points = 300
          color = "#94a3b8" // Slate gray
        } else if (r === 2) {
          type = "hard"
          points = 200
          color = "#f43f5e" // Rose
        }

        list.push({ x, y, w: brickW, h: brickH, type, hits, points, color })
      }
    }
    bricks.current = list
  }

  const spawnParticles = (x: number, y: number, color: string) => {
    for (let i = 0; i < 8; i++) {
      particles.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        alpha: 1,
        color,
        radius: Math.random() * 2.5 + 1
      })
    }
  }

  const triggerPowerUp = (type: string, x: number, y: number) => {
    GameAudio.playWin()
    if (type === "wide") {
      wideTimer.current = 15 // 15 seconds
      paddleW.current = 120
      toast.success("Paddle Lebar!")
    } else if (type === "multiball") {
      const mainBall = balls.current[0] || { x: 240, y: 380, vx: 3, vy: -3 }
      balls.current.push(
        { x: mainBall.x, y: mainBall.y, vx: mainBall.vx - 1, vy: mainBall.vy, radius: 5, color: "#38bdf8" },
        { x: mainBall.x, y: mainBall.y, vx: mainBall.vx + 1, vy: mainBall.vy, radius: 5, color: "#38bdf8" }
      )
      toast.success("Multi-Ball!")
    } else if (type === "slow") {
      slowTimer.current = 10 // 10 seconds
      balls.current.forEach(b => {
        b.vx *= 0.6
        b.vy *= 0.6
      })
      toast.success("Slow-Mo!")
    } else if (type === "laser") {
      laserTimer.current = 15 // 15 seconds
      toast.success("Laser Paddle! Tembak otomatis!")
    } else if (type === "coin") {
      scoreRef.current += 500
      setScore(scoreRef.current)
      spawnParticles(x, y, "#eab308")
      toast.success("Cuan Koin Bonus! +500 Poin")
    }
  }

  const initGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.breakerEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)

    // Sync refs first (game loop reads these, not state)
    isPlayingRef.current = true
    livesRef.current = 3
    levelRef.current = 1
    scoreRef.current = 0
    hasRevivedRef.current = false

    setLevel(1)
    setScore(0)
    setLives(3)
    setHasRevived(false)
    setModalType(null)
    setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()

    // Setup entities
    paddleX.current = 200
    paddleW.current = 80
    balls.current = [{ x: 240, y: 380, vx: 3, vy: -4, radius: 5, color: "#ffffff" }]
    generateLevelBricks(1)
    powerups.current = []
    particles.current = []
    lasers.current = []
    wideTimer.current = 0
    slowTimer.current = 0
    laserTimer.current = 0

    // Start loop
    setTimeout(() => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      tick()
    }, 100)
  }

  const tick = () => {
    const canvas = canvasRef.current
    if (!canvas) {
      if (isPlayingRef.current) {
        setTimeout(tick, 50)
      }
      return
    }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    update()
    draw(ctx, canvas)

    if (isPlayingRef.current) {
      animationFrameRef.current = requestAnimationFrame(tick)
    }
  }

  const update = () => {
    // 1. Move Paddle via Keyboard keys
    if (keys.current["ArrowLeft"] || keys.current["a"] || keys.current["A"]) {
      paddleX.current = Math.max(0, paddleX.current - 7)
    }
    if (keys.current["ArrowRight"] || keys.current["d"] || keys.current["D"]) {
      paddleX.current = Math.min(480 - paddleW.current, paddleX.current + 7)
    }

    // Timers ticks
    if (wideTimer.current > 0) {
      wideTimer.current -= 1 / 60
      if (wideTimer.current <= 0) paddleW.current = 80
    }
    if (slowTimer.current > 0) {
      slowTimer.current -= 1 / 60
    }
    if (laserTimer.current > 0) {
      laserTimer.current -= 1 / 60
      // Shoot laser bullet automatically
      if (Math.random() < 0.03) {
        lasers.current.push(
          { x: paddleX.current, y: 390, vy: -5 },
          { x: paddleX.current + paddleW.current, y: 390, vy: -5 }
        )
      }
    }

    // 2. Move Balls & Bounce
    balls.current.forEach((ball, idx) => {
      ball.x += ball.vx
      ball.y += ball.vy

      // Left / Right Walls
      if (ball.x - ball.radius <= 0) {
        ball.x = ball.radius
        ball.vx = -ball.vx
        GameAudio.playClick()
      } else if (ball.x + ball.radius >= 480) {
        ball.x = 480 - ball.radius
        ball.vx = -ball.vx
        GameAudio.playClick()
      }

      // Ceiling
      if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius
        ball.vy = -ball.vy
        GameAudio.playClick()
      }

      // Paddle Collision
      if (
        ball.y + ball.radius >= 400 - paddleH &&
        ball.y - ball.radius <= 400 &&
        ball.x >= paddleX.current &&
        ball.x <= paddleX.current + paddleW.current
      ) {
        ball.vy = -Math.abs(ball.vy)
        // Adjust angle based on collision offset
        const hitX = ball.x - (paddleX.current + paddleW.current / 2)
        ball.vx = hitX * 0.15
        GameAudio.playClick()
      }
    })

    // Remove balls that fell below bottom
    balls.current = balls.current.filter(b => b.y - b.radius < 480)

    // Check if all balls are dead
    if (balls.current.length === 0) {
      if (livesRef.current > 1) {
        livesRef.current -= 1
        setLives(livesRef.current)
        balls.current = [{ x: paddleX.current + paddleW.current / 2, y: 380, vx: 2, vy: -4, radius: 5, color: "#ffffff" }]
        wideTimer.current = 0
        slowTimer.current = 0
        laserTimer.current = 0
        paddleW.current = 80
      } else {
        livesRef.current = 0
        setLives(0)
        handleGameOver()
      }
    }

    // 3. Move Lasers & hit bricks
    lasers.current.forEach(laser => {
      laser.y += laser.vy
    })
    lasers.current = lasers.current.filter(l => l.y > 0)

    // 4. Hit Bricks detection
    bricks.current.forEach(brick => {
      // Check balls vs bricks
      balls.current.forEach(ball => {
        if (
          ball.x + ball.radius >= brick.x &&
          ball.x - ball.radius <= brick.x + brick.w &&
          ball.y + ball.radius >= brick.y &&
          ball.y - ball.radius <= brick.y + brick.h
        ) {
          // Bounce
          ball.vy = -ball.vy
          brick.hits -= 1
          spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color)
          GameAudio.playClick()

          if (brick.hits <= 0) {
            scoreRef.current += brick.points
            setScore(scoreRef.current)
            // 20% powerup drop
            if (Math.random() < 0.25) {
              const types: Array<PowerUp["type"]> = ["wide", "multiball", "slow", "laser", "coin"]
              const type = types[Math.floor(Math.random() * types.length)]
              const colors = { wide: "#22c55e", multiball: "#3b82f6", slow: "#06b6d4", laser: "#f97316", coin: "#eab308" }
              powerups.current.push({
                x: brick.x + brick.w / 2 - 10,
                y: brick.y + brick.h,
                vx: 0,
                vy: 2,
                type,
                w: 20,
                h: 20,
                color: colors[type]
              })
            }
          }
        }
      })

      // Check lasers vs bricks
      lasers.current.forEach((laser, lIdx) => {
        if (
          laser.x >= brick.x &&
          laser.x <= brick.x + brick.w &&
          laser.y <= brick.y + brick.h &&
          laser.y >= brick.y
        ) {
          brick.hits -= 1
          spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color)
          lasers.current.splice(lIdx, 1)

          if (brick.hits <= 0) {
            scoreRef.current += brick.points
            setScore(scoreRef.current)
          }
        }
      })
    })

    // Filter out destroyed bricks
    const destroyed = bricks.current.filter(b => b.hits <= 0)
    bricks.current = bricks.current.filter(b => b.hits > 0)

    // Check level completion
    if (bricks.current.length === 0) {
      if (levelRef.current < 5) {
        GameAudio.playWin()
        levelRef.current += 1
        setLevel(levelRef.current)
        scoreRef.current += 1000 // Level completion bonus
        setScore(scoreRef.current)
        generateLevelBricks(levelRef.current)
        balls.current = [{ x: 240, y: 380, vx: 3, vy: -4, radius: 5, color: "#ffffff" }]
        powerups.current = []
        lasers.current = []
      } else {
        // Game Completed Perfect!
        isPlayingRef.current = false
        setIsPlaying(false)
        handleSubmitScore(scoreRef.current + 2000) // Perfect finish bonus
      }
    }

    // 5. Move PowerUps & collect
    powerups.current.forEach(p => {
      p.y += p.vy
      // Check collision with paddle
      if (
        p.y + p.h >= 400 - paddleH &&
        p.y <= 400 &&
        p.x + p.w >= paddleX.current &&
        p.x <= paddleX.current + paddleW.current
      ) {
        triggerPowerUp(p.type, p.x, p.y)
        p.y = 999 // remove
      }
    })
    powerups.current = powerups.current.filter(p => p.y < 480)

    // 6. Particles update
    particles.current.forEach(p => {
      p.x += p.vx
      p.y += p.vy
      p.alpha -= 0.02
    })
    particles.current = particles.current.filter(p => p.alpha > 0)

    // 7. Victory Score Cap (50,000 points)
    if (scoreRef.current >= 50000) {
      scoreRef.current = 50000
      setScore(50000)
      isPlayingRef.current = false
      setIsPlaying(false)
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      setTimeout(() => {
        handleSubmitScore(50000)
      }, 100)
      return
    }
  }

  const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Background Gradient Space Theme
    const grad = ctx.createLinearGradient(0, 0, 0, 480)
    grad.addColorStop(0, "#090d16")
    grad.addColorStop(1, "#022c22")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 480, 480)

    // Draw Bricks
    bricks.current.forEach(b => {
      ctx.fillStyle = b.color
      ctx.shadowColor = b.color
      ctx.shadowBlur = 8
      ctx.fillRect(b.x, b.y, b.w, b.h)

      // Highlight top border
      ctx.shadowBlur = 0
      ctx.fillStyle = "rgba(255,255,255,0.25)"
      ctx.fillRect(b.x, b.y, b.w, 2)
    })

    // Draw Paddle
    ctx.fillStyle = laserTimer.current > 0 ? "#f97316" : "#10b981"
    ctx.shadowColor = ctx.fillStyle
    ctx.shadowBlur = 12
    ctx.fillRect(paddleX.current, 400 - paddleH, paddleW.current, paddleH)
    ctx.shadowBlur = 0

    // Draw Balls
    balls.current.forEach(b => {
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2)
      ctx.fillStyle = b.color
      ctx.shadowColor = b.color
      ctx.shadowBlur = 6
      ctx.fill()
      ctx.shadowBlur = 0
    })

    // Draw Lasers
    lasers.current.forEach(l => {
      ctx.fillStyle = "#ef4444"
      ctx.fillRect(l.x - 2, l.y, 4, 10)
    })

    // Draw PowerUps (capsules)
    powerups.current.forEach(p => {
      ctx.fillStyle = p.color
      ctx.shadowColor = p.color
      ctx.shadowBlur = 8
      ctx.beginPath()
      ctx.arc(p.x + 10, p.y + 10, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0

      // Letter label
      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 9px sans-serif"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      const letter = p.type === "wide" ? "W" : p.type === "multiball" ? "M" : p.type === "slow" ? "S" : p.type === "laser" ? "L" : "$"
      ctx.fillText(letter, p.x + 10, p.y + 10)
    })

    // Draw Particles
    particles.current.forEach(p => {
      ctx.save()
      ctx.globalAlpha = p.alpha
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })
  }

  const handleGameOver = () => {
    isPlayingRef.current = false
    setIsPlaying(false)
    setPendingScore(scoreRef.current)
    if (!hasRevivedRef.current) {
      setModalType("revive")
      resumeGameCallback.current = () => {
        hasRevivedRef.current = true
        setHasRevived(true)
        livesRef.current = 1
        setLives(1)
        setModalType(null)
        isPlayingRef.current = true
        setIsPlaying(true)
        // Respawn ball
        balls.current = [{ x: paddleX.current + paddleW.current / 2, y: 380, vx: 2, vy: -4, radius: 5, color: "#ffffff" }]
        setTimeout(() => tick(), 50)
      }
    } else {
      handleSubmitScore(scoreRef.current)
    }
  }

  // Mouse Move listener
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isPlayingRef.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const scaleX = 480 / rect.width
    const clientX = e.clientX - rect.left
    const targetX = clientX * scaleX - paddleW.current / 2
    paddleX.current = Math.max(0, Math.min(480 - paddleW.current, targetX))
  }

  // Touch Move listener
  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isPlayingRef.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const scaleX = 480 / rect.width
    const clientX = e.touches[0].clientX - rect.left
    const targetX = clientX * scaleX - paddleW.current / 2
    paddleX.current = Math.max(0, Math.min(480 - paddleW.current, targetX))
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
    <div className="w-full max-w-4xl mx-auto pb-20 select-none">
      {/* Header HUD */}
      <div className="bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-800/40 rounded-lg p-4 sm:p-4 text-white shadow-xl mb-6 flex items-center justify-between gap-2 sm:gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button onClick={() => { stopGame(); router.push("/dashboard/game") }} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 transition-colors cursor-pointer shrink-0"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Boxes size={18} className="text-emerald-400 shrink-0" /> Cuan Breaker</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 font-medium truncate">Hancurkan bata, tangkap kapsul power-up!</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="bg-emerald-900/60 border border-emerald-700/30 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
            <BatteryCharging size={14} className="text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-bold leading-none">{localEnergy}</span>
            <span className="text-[9px] sm:text-[10px] text-emerald-400 leading-none">/ {config?.energyMax}</span>
          </div>
          <button onClick={() => setAudioEnabled(!audioEnabled)} className="p-2 rounded-lg bg-emerald-800/50 text-emerald-400 hover:bg-emerald-700/50 transition-colors cursor-pointer shrink-0">{audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
        </div>
      </div>

      {/* Canvas Frame */}
      <div className="bg-slate-950 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center min-h-[460px] relative overflow-hidden">
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-10 gap-4 w-full">
            <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/30">
              <Boxes size={32} className="text-white animate-pulse" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Cuan Breaker</h2>
              <p className="text-[12px] text-slate-400 max-w-sm px-4">Pantulkan bola untuk menghancurkan bata di atas. Tangkap kapsul khusus untuk mengaktifkan Multi-Ball, Laser, dan Koin Emas!</p>
            </div>

            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.breakerEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>

            <button onClick={initGame} disabled={localEnergy < (config?.breakerEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px] flex items-center gap-2">
              <Play size={14} /> Mulai Main
            </button>
          </div>
        )}

        {isPlaying && (
          <div className="flex flex-col items-center gap-4 w-full">
            {/* HUD Status */}
            <div className="flex items-center justify-between w-full max-w-2xl px-2">
              <span className="text-[12px] text-slate-400 font-bold">Level: <span className="text-emerald-400">{level} / 5</span></span>
              <span className="text-[12px] text-slate-400 font-bold">Skor: <span className="text-emerald-400">{score}</span></span>
              <span className="text-[12px] text-slate-400 font-bold flex items-center gap-1">
                {Array.from({ length: lives }).map((_, i) => <Heart key={i} size={12} className="text-red-500 fill-red-500" />)}
              </span>
            </div>

            {/* Canvas */}
            <canvas
              ref={canvasRef}
              width={480}
              height={480}
              onTouchMove={handleTouchMove}
              className="bg-slate-900 border border-emerald-800/20 rounded-lg w-full max-w-2xl aspect-square cursor-none touch-none shadow-2xl"
            />
            
            <p className="text-[9px] text-slate-500 font-medium">Geser mouse atau sentuh layar untuk menggerakkan paddle.</p>
          </div>
        )}

        {/* Revive Modal */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/75 flex items-center justify-center rounded-lg p-4 z-10">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <div className="flex justify-center mb-3">
                <Heart size={40} className="text-red-500 fill-red-500 animate-bounce" />
              </div>
              <h3 className="text-base font-black text-white mb-1">Permainan Selesai</h3>
              <p className="text-[12px] text-slate-400 mb-2">Skor kamu saat ini: <span className="text-emerald-400 font-bold">{pendingScore}</span></p>
              <p className="text-[11px] text-slate-500 mb-4">Tonton 1 iklan sponsor untuk mendapatkan <span className="text-emerald-400 font-bold">+1 Nyawa Tambahan</span>!</p>
              {refillState === "idle" && (
                <>
                  <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Pulihkan Nyawa</button>
                  <button onClick={() => handleSubmitScore(pendingScore)} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">Selesai & Kirim Skor</button>
                </>
              )}
              {refillState === "cooldown" && <p className="text-2xl font-black text-emerald-400">{cooldownLeft}s</p>}
            </div>
          </div>
        )}

        {/* GameOver Modal */}
        {modalType === "gameover" && gameResult && (
          <div className="absolute inset-0 bg-black/75 flex items-center justify-center rounded-lg p-4 z-10">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <Trophy size={40} className="text-amber-400 mx-auto mb-3" />
              <h3 className="text-base font-black text-white mb-1">
                {gameResult.score >= 50000 ? "🎉 Kemenangan Maksimal!" : "Hasil Permainan!"}
              </h3>
              <p className="text-[12px] text-slate-400 mb-4">{gameResult.message}</p>
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-slate-900 rounded-lg p-3"><p className="text-[9px] text-slate-500 uppercase">Skor Akhir</p><p className="text-lg font-black text-white">{gameResult.score}</p></div>
                <div className="bg-slate-900 rounded-lg p-3"><p className="text-[9px] text-slate-500 uppercase">Hadiah</p><p className="text-lg font-black text-amber-400">{formatCurrency(gameResult.reward)}</p></div>
              </div>
              <button onClick={() => {
                  if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
                    if (config?.adUrl) { window.open(config.adUrl, "_blank") }
                    localStorage.removeItem("game_pending_ad")
                  }
                  setModalType(null); setIsPlaying(false)
                }} className="w-full py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white font-black rounded-lg text-[12px] mb-2 cursor-pointer flex items-center justify-center gap-2">
                <Play size={12} /> Main Lagi
              </button>
              <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer flex items-center justify-center gap-1">
                <ArrowLeft size={12} /> Kembali ke Hub
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
