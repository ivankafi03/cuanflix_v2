"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Sparkles, Coins, Zap, Timer, Play } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface Peg {
  x: number
  y: number
  radius: number
  hitScale?: number
  hitTime?: number
}

interface PlinkoCoin {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  isSuper: boolean
  active: boolean
}

interface TrailParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  alpha: number
  life: number
  maxLife: number
}

interface CosmicDust {
  x: number
  y: number
  size: number
  speed: number
  alpha: number
  color: string
}

const BIN_MULTIPLIERS = [10.0, 3.0, 1.0, -0.5, -2.0, -0.5, 1.0, 3.0, 10.0]
const BIN_COLORS = [
  "#ef4444", // 10x - Red
  "#f97316", // 3x - Orange
  "#f59e0b", // 1.0x - Amber
  "#6b7280", // -0.5x - Gray Penalty
  "#991b1b", // -2.0x - Dark Red Danger
  "#6b7280", // -0.5x - Gray Penalty
  "#f59e0b", // 1.0x - Amber
  "#f97316", // 3x - Orange
  "#ef4444", // 10x - Red
]

export default function CuanPlinkoPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  // Game states
  const [isPlaying, setIsPlaying] = useState(false)
  const [score, setScore] = useState(0)
  const [coinsLeft, setCoinsLeft] = useState(5)
  const [isSuperActive, setIsSuperActive] = useState(false)

  // Revive states
  const [hasRevived, setHasRevived] = useState(false)
  const [cooldownLeft, setCooldownLeft] = useState(0)
  const [refillState, setRefillState] = useState<"idle" | "cooldown">("idle")
  const cooldownRef = useRef<NodeJS.Timeout | null>(null)

  // Modals & results
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)

  // Refs for animation loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const submittingRef = useRef(false)

  // Physics engine refs
  const pegsRef = useRef<Peg[]>([])
  const coinsRef = useRef<PlinkoCoin[]>([])
  const coinsLeftRef = useRef(5)
  const scoreRef = useRef(0)

  const trailParticlesRef = useRef<TrailParticle[]>([])
  const cosmicDustRef = useRef<CosmicDust[]>([])
  const binScalesRef = useRef<number[]>([1, 1, 1, 1, 1, 1, 1, 1, 1])

  // Sync audio enabled setting
  useEffect(() => {
    GameAudio.enabled = audioEnabled
  }, [audioEnabled])

  // Cleanup & cosmic dust initialization on mount
  useEffect(() => {
    // Initialize cosmic dust
    const dust: CosmicDust[] = []
    for (let i = 0; i < 40; i++) {
      dust.push({
        x: Math.random() * 640,
        y: Math.random() * 480,
        size: 0.5 + Math.random() * 1.5,
        speed: 12 + Math.random() * 15,
        alpha: 0.1 + Math.random() * 0.45,
        color: Math.random() < 0.2 ? "#a5b4fc" : (Math.random() < 0.2 ? "#fde047" : "#ffffff")
      })
    }
    cosmicDustRef.current = dust

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      if (cooldownRef.current) clearInterval(cooldownRef.current)
    }
  }, [])

  // Initialize triangle peg structure
  const initPegs = () => {
    const pegs: Peg[] = []
    const rows = 8
    const startY = 85
    const spacingX = 46
    const spacingY = 38
    const radius = 5

    for (let r = 0; r < rows; r++) {
      // Row 0 has 3 pegs, Row 1 has 4, etc.
      const count = 3 + r
      const rowWidth = (count - 1) * spacingX
      const startX = 320 - rowWidth / 2

      for (let c = 0; c < count; c++) {
        pegs.push({
          x: startX + c * spacingX,
          y: startY + r * spacingY,
          radius,
          hitScale: 1.0,
          hitTime: 0
        })
      }
    }
    pegsRef.current = pegs
  }

  // Submit score API
  const handleSubmitScore = useCallback(async (finalScore: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    try {
      const result = await submitScore("plinko", finalScore)
      if (result) {
        setGameResult(result)
        setModalType("gameover")
        if (finalScore > 0) {
          GameAudio.playWin()
        }
        if (typeof window !== "undefined" && config?.replayAd) {
          localStorage.setItem("game_pending_ad", "true")
        }
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Gagal menyimpan skor")
      setGameResult({
        score: finalScore,
        reward: 0,
        xp: 0,
        message: err.message || "Gagal menghubungi server",
        isLimitReached: false
      })
      setModalType("gameover")
    } finally {
      submittingRef.current = false
      setIsPlaying(false)
    }
  }, [submitScore, config?.replayAd])

  // Trigger game start
  const handleStartGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.plinkoEnergyCost ?? 10
    if (localEnergy < cost) {
      toast.error(`Butuh minimal ${cost} energi!`)
      return
    }

    setLocalEnergy(prev => prev - cost)
    setIsPlaying(true)
    setScore(0)
    setCoinsLeft(5)
    setIsSuperActive(false)
    setHasRevived(false)
    setRefillState("idle")
    setModalType(null)
    setGameResult(null)

    coinsLeftRef.current = 5
    scoreRef.current = 0
    coinsRef.current = []
    trailParticlesRef.current = []
    binScalesRef.current = [1, 1, 1, 1, 1, 1, 1, 1, 1]
    
    initPegs()
    GameAudio.playClick()
  }

  // Drop single gold coin
  const handleDropCoin = (customX?: number) => {
    if (!isPlaying || modalType || coinsLeftRef.current <= 0) return

    // Limit active coin to 1 at a time to keep gameplay focused
    if (coinsRef.current.some(c => c.active)) return

    // Spawn X position centered or where clicked
    const dropX = customX !== undefined 
      ? Math.max(160, Math.min(480, customX))
      : 320 + (Math.random() - 0.5) * 40

    coinsRef.current.push({
      x: dropX,
      y: 40,
      vx: (Math.random() - 0.5) * 10,
      vy: 0,
      radius: 8,
      isSuper: isSuperActive,
      active: true
    })

    coinsLeftRef.current--
    setCoinsLeft(coinsLeftRef.current)

    GameAudio.playClick()
  }

  // Trigger revive with sponsor ad
  const triggerRevive = async () => {
    if (!config) return
    setRefillState("cooldown")
    setCooldownLeft(10)
    window.open(config.adUrl, "_blank")
    toast.success("Sponsor dibuka. Tunggu hitung mundur!")

    if (cooldownRef.current) clearInterval(cooldownRef.current)
    cooldownRef.current = setInterval(() => {
      GameAudio.playTick()
      setCooldownLeft(prev => {
        const nextVal = prev - 1
        if (nextVal <= 0) {
          if (cooldownRef.current) clearInterval(cooldownRef.current)
          setTimeout(() => {
            setRefillState("idle")
            setHasRevived(true)
            setIsSuperActive(true) // Activate 2x reward for next drops!
            
            coinsLeftRef.current = 3 // 3 extra coins
            setCoinsLeft(3)
            coinsRef.current = []
            
            setModalType(null)
            toast.success("Super Drop Aktif! Poin 3 koin tambahan akan DIKALI DUA!")
          }, 0)
          return 0
        }
        return nextVal
      })
    }, 1000)
  }

  // Click on top portion of canvas to customize drop X
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height

    if (clickY < 70) {
      handleDropCoin(clickX)
    } else {
      handleDropCoin()
    }
  }

  // Game Loop physics & rendering
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let lastTime = performance.now()
    let active = true

    const gravity = 420 // px/s^2
    const restitution = 0.55 // elasticity factor

    const draw = (nowTime: number) => {
      if (!active) return
      // Clamp dt to prevent negative values from browser timing mismatches
      const dt = Math.max(0, Math.min(0.03, (nowTime - lastTime) / 1000))
      lastTime = nowTime

      // Decelerate bin scales
      for (let i = 0; i < binScalesRef.current.length; i++) {
        if (binScalesRef.current[i] > 1.0) {
          binScalesRef.current[i] -= dt * 2.5
          if (binScalesRef.current[i] < 1.0) binScalesRef.current[i] = 1.0
        }
      }

      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // 1. Draw Space Dark Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#0b0f19") // very deep slate/black
      bgGrad.addColorStop(1, "#1e0b36") // very deep cosmic purple
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Update & Draw Cosmic Dust for deep space 3D feel
      cosmicDustRef.current.forEach(d => {
        d.y += d.speed * dt
        if (d.y > canvas.height) {
          d.y = 0
          d.x = Math.random() * canvas.width
        }
        ctx.save()
        ctx.globalAlpha = d.alpha
        ctx.fillStyle = d.color
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })

      // Grid decor (Cyber neon grid effect)
      ctx.strokeStyle = "rgba(139, 92, 246, 0.03)"
      ctx.lineWidth = 1
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, canvas.height)
        ctx.stroke()
      }

      // Draw beautiful glassmorphic pyramid background frame with neon borders
      ctx.save()
      
      // Neon glow outer border
      const outerGrad = ctx.createLinearGradient(320, 65, 320, 405)
      outerGrad.addColorStop(0, "rgba(99, 102, 241, 0.35)") // Indigo
      outerGrad.addColorStop(0.5, "rgba(139, 92, 246, 0.25)") // Violet
      outerGrad.addColorStop(1, "rgba(236, 72, 153, 0.35)") // Pink neon
      
      ctx.strokeStyle = outerGrad
      ctx.lineWidth = 4
      ctx.shadowColor = "rgba(139, 92, 246, 0.8)"
      ctx.shadowBlur = 16
      
      // Glass fill
      const glassGrad = ctx.createLinearGradient(320, 65, 320, 405)
      glassGrad.addColorStop(0, "rgba(30, 41, 59, 0.3)")
      glassGrad.addColorStop(1, "rgba(15, 23, 42, 0.5)")
      ctx.fillStyle = glassGrad
      
      ctx.beginPath()
      ctx.moveTo(320 - 60, 60)
      ctx.lineTo(320 + 60, 60)
      ctx.lineTo(590, 405)
      ctx.lineTo(50, 405)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Subtle interior grid guide lines for visual structure
      ctx.save()
      ctx.strokeStyle = "rgba(139, 92, 246, 0.05)"
      ctx.lineWidth = 1
      pegsRef.current.forEach(peg => {
        ctx.beginPath()
        ctx.moveTo(peg.x - 15, peg.y)
        ctx.lineTo(peg.x + 15, peg.y)
        ctx.stroke()
      })
      ctx.restore()

      // 2. Draw pegs with glowing halos and collision reactive animations
      pegsRef.current.forEach(peg => {
        // Update hitScale decay
        if (peg.hitScale && peg.hitScale > 1.0) {
          peg.hitScale -= dt * 4
          if (peg.hitScale < 1.0) peg.hitScale = 1.0
        }

        const currentScale = peg.hitScale || 1.0
        const activeRadius = peg.radius * currentScale

        ctx.save()
        // Neon Halo
        ctx.shadowColor = "rgba(99, 102, 241, 0.4)"
        ctx.shadowBlur = 4 + (currentScale - 1.0) * 12
        ctx.fillStyle = `rgba(99, 102, 241, ${0.15 + (currentScale - 1.0) * 0.4})`
        ctx.beginPath()
        ctx.arc(peg.x, peg.y, activeRadius + 4, 0, Math.PI * 2)
        ctx.fill()

        // Shockwave ring (jika paku baru saja ditabrak)
        if (peg.hitTime && nowTime - peg.hitTime < 400) {
          const elapsed = nowTime - peg.hitTime
          const progress = elapsed / 400
          const ringRadius = activeRadius + progress * 24
          const ringAlpha = 1.0 - progress
          
          ctx.strokeStyle = `rgba(139, 92, 246, ${ringAlpha * 0.7})`
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(peg.x, peg.y, ringRadius, 0, Math.PI * 2)
          ctx.stroke()
        }

        // Peg core with shiny chrome gradient
        const pegGrad = ctx.createRadialGradient(
          peg.x - activeRadius * 0.3, 
          peg.y - activeRadius * 0.3, 
          0, 
          peg.x, 
          peg.y, 
          activeRadius
        )
        pegGrad.addColorStop(0, "#ffffff")
        pegGrad.addColorStop(0.3, "#e2e8f0")
        pegGrad.addColorStop(0.7, "#64748b")
        pegGrad.addColorStop(1, "#1e293b")
        ctx.fillStyle = pegGrad
        ctx.beginPath()
        ctx.arc(peg.x, peg.y, activeRadius, 0, Math.PI * 2)
        ctx.fill()

        // Highlight specular
        ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
        ctx.beginPath()
        ctx.arc(peg.x - activeRadius * 0.3, peg.y - activeRadius * 0.3, activeRadius * 0.2, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      })

      // 3. Draw Bins at bottom with glossy style and neon glow
      const startBinX = 70
      const binWidth = 55
      const binY = 410
      const binHeight = 45

      for (let i = 0; i < BIN_MULTIPLIERS.length; i++) {
        const xPos = startBinX + i * binWidth
        const mult = BIN_MULTIPLIERS[i]
        const col = BIN_COLORS[i]
        const scale = binScalesRef.current[i]

        ctx.save()
        ctx.translate(xPos + binWidth / 2, binY + binHeight / 2)
        ctx.scale(scale, scale)

        // Glassmorphic rounded container with glowing drop shadow
        ctx.strokeStyle = col
        ctx.lineWidth = 2.5
        ctx.shadowColor = col
        ctx.shadowBlur = 12
        
        // Shiny semi-transparent black background
        const fillGrad = ctx.createLinearGradient(0, -binHeight/2, 0, binHeight/2)
        fillGrad.addColorStop(0, "rgba(30, 41, 59, 0.95)")
        fillGrad.addColorStop(1, "rgba(15, 23, 42, 0.98)")
        ctx.fillStyle = fillGrad
        
        const w = binWidth - 4
        const h = binHeight
        const r = 8
        ctx.beginPath()
        ctx.moveTo(-w/2 + r, -h/2)
        ctx.arcTo(w/2, -h/2, w/2, h/2, r)
        ctx.arcTo(w/2, h/2, -w/2, h/2, r)
        ctx.arcTo(-w/2, h/2, -w/2, -h/2, r)
        ctx.arcTo(-w/2, -h/2, w/2, -h/2, r)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Shiny glass light reflection sweep across the bin
        ctx.fillStyle = "rgba(255, 255, 255, 0.06)"
        ctx.beginPath()
        ctx.moveTo(-w/2 + 1, -h/2 + 1)
        ctx.lineTo(w/2 - 1, -h/2 + 1)
        ctx.lineTo(-w/2 + 1, h/2 - 1)
        ctx.closePath()
        ctx.fill()

        // Glowing bottom accent strip
        ctx.fillStyle = col
        ctx.fillRect(-w/2 + 3, h/2 - 6, w - 6, 4)

        // Label with text shadow glow
        ctx.shadowColor = "#ffffff"
        ctx.shadowBlur = 2
        ctx.fillStyle = "#ffffff"
        ctx.font = "black 11px sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(`${mult}x`, 0, -1)
        ctx.restore()
      }

      // 4. Update and Draw active coins
      coinsRef.current.forEach(coin => {
        if (!coin.active) return

        // Physics updates
        coin.vy += gravity * dt
        coin.x += coin.vx * dt
        coin.y += coin.vy * dt

        // Trail particles generation
        if (Math.random() < 0.6) {
          trailParticlesRef.current.push({
            x: coin.x + (Math.random() - 0.5) * 4,
            y: coin.y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 12,
            vy: (Math.random() - 0.5) * 12,
            size: 2 + Math.random() * 2,
            color: coin.isSuper ? "#34d399" : "#fbbf24",
            alpha: 0.8,
            life: 0.3 + Math.random() * 0.2,
            maxLife: 0.5
          })
        }

        // Side boundary wall collisions
        const leftLimit = 65
        const rightLimit = 575
        if (coin.x - coin.radius < leftLimit) {
          coin.x = leftLimit + coin.radius
          coin.vx = -coin.vx * restitution
          GameAudio.playClick()
        } else if (coin.x + coin.radius > rightLimit) {
          coin.x = rightLimit - coin.radius
          coin.vx = -coin.vx * restitution
          GameAudio.playClick()
        }

        // Peg collision detection
        pegsRef.current.forEach(peg => {
          const dx = coin.x - peg.x
          const dy = coin.y - peg.y
          const dist = Math.hypot(dx, dy)
          const minDist = coin.radius + peg.radius

          if (dist < minDist) {
            // Push out overlap
            const nx = dx / dist
            const ny = dy / dist

            coin.x = peg.x + nx * minDist
            coin.y = peg.y + ny * minDist

            // Rebound physics reflection
            const dot = coin.vx * nx + coin.vy * ny
            coin.vx = (coin.vx - 2 * dot * nx) * restitution
            coin.vy = (coin.vy - 2 * dot * ny) * restitution

            // Small lateral noise to prevent locking
            coin.vx += (Math.random() - 0.5) * 16
            
            // Limit vertical bounce speed
            if (coin.vy < -60) coin.vy = -60

            // Trigger peg bounce reaction animation
            peg.hitScale = 1.6
            peg.hitTime = performance.now()

            GameAudio.playJump()

            // Spawn sparks at peg collision
            for (let i = 0; i < 6; i++) {
              trailParticlesRef.current.push({
                x: peg.x + nx * peg.radius,
                y: peg.y + ny * peg.radius,
                vx: (Math.random() - 0.5) * 150 + nx * 40,
                vy: (Math.random() - 0.5) * 100 - 40,
                size: 1.5 + Math.random() * 2.5,
                color: coin.isSuper ? "#a7f3d0" : "#fef08a",
                alpha: 1.0,
                life: 0.25 + Math.random() * 0.25,
                maxLife: 0.5
              })
            }
          }
        })

        // Draw Premium Gold Coin with 3D details & specular reflection
        ctx.save()
        // Ambient glow
        ctx.shadowColor = coin.isSuper ? "rgba(52, 211, 153, 0.6)" : "rgba(251, 191, 36, 0.6)"
        ctx.shadowBlur = 14
        ctx.shadowOffsetY = 3

        // Outer shadow/glow
        ctx.fillStyle = coin.isSuper ? "rgba(16, 185, 129, 0.15)" : "rgba(234, 179, 8, 0.15)"
        ctx.beginPath()
        ctx.arc(coin.x, coin.y, coin.radius + 3, 0, Math.PI * 2)
        ctx.fill()

        // Gold / Emerald Radial Gradient for 3D sphere look
        const coinGrad = ctx.createRadialGradient(
          coin.x - coin.radius * 0.25, 
          coin.y - coin.radius * 0.25, 
          coin.radius * 0.05, 
          coin.x, 
          coin.y, 
          coin.radius
        )
        if (coin.isSuper) {
          coinGrad.addColorStop(0, "#ffffff")      // Hot specular center
          coinGrad.addColorStop(0.2, "#a7f3d0")    // Minty bright
          coinGrad.addColorStop(0.5, "#34d399")    // Emerald main
          coinGrad.addColorStop(0.85, "#059669")   // Deep emerald shadow
          coinGrad.addColorStop(1, "#064e3b")      // Dark rim
        } else {
          coinGrad.addColorStop(0, "#ffffff")      // Hot specular center
          coinGrad.addColorStop(0.2, "#fef08a")    // Light gold
          coinGrad.addColorStop(0.5, "#fbbf24")    // Gold main
          coinGrad.addColorStop(0.85, "#d97706")   // Amber shadow
          coinGrad.addColorStop(1, "#78350f")      // Dark rim
        }

        ctx.fillStyle = coinGrad
        ctx.beginPath()
        ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2)
        ctx.fill()

        // Glossy Specular Light Reflection Sweep (arc light reflection)
        ctx.strokeStyle = "rgba(255, 255, 255, 0.6)"
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(coin.x, coin.y, coin.radius - 2, Math.PI * 1.1, Math.PI * 1.6)
        ctx.stroke()

        // Inner gold border/ring
        ctx.strokeStyle = coin.isSuper ? "#10b981" : "#d97706"
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(coin.x, coin.y, coin.radius - 3, 0, Math.PI * 2)
        ctx.stroke()

        // Inner shiny coin face
        const innerGrad = ctx.createLinearGradient(
          coin.x - coin.radius * 0.5,
          coin.y - coin.radius * 0.5,
          coin.x + coin.radius * 0.5,
          coin.y + coin.radius * 0.5
        )
        if (coin.isSuper) {
          innerGrad.addColorStop(0, "#6ee7b7")
          innerGrad.addColorStop(1, "#047857")
        } else {
          innerGrad.addColorStop(0, "#fde047")
          innerGrad.addColorStop(1, "#b45309")
        }
        ctx.fillStyle = innerGrad
        ctx.beginPath()
        ctx.arc(coin.x, coin.y, coin.radius - 3.5, 0, Math.PI * 2)
        ctx.fill()

        // Bold letter "C" with shiny text shadow
        ctx.fillStyle = "#ffffff"
        ctx.font = "bold 9px sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("C", coin.x, coin.y + 0.5)

        ctx.restore()

        // Check if landed in bottom bins
        if (coin.y + coin.radius >= binY + 10) {
          coin.active = false

          // Calculate bin index based on coordinate X
          const localX = coin.x - startBinX
          let binIdx = Math.floor(localX / binWidth)
          binIdx = Math.max(0, Math.min(BIN_MULTIPLIERS.length - 1, binIdx))

          const mult = BIN_MULTIPLIERS[binIdx]
          
          // Trigger bin pulse animation!
          binScalesRef.current[binIdx] = 1.4

          // Trigger particle blast! (Spray upward)
          const binCenterX = startBinX + binIdx * binWidth + binWidth / 2
          const binTopY = binY
          
          for (let pIdx = 0; pIdx < 20; pIdx++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.2
            const speed = 120 + Math.random() * 140
            trailParticlesRef.current.push({
              x: binCenterX + (Math.random() - 0.5) * 20,
              y: binTopY,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              size: 2 + Math.random() * 4,
              color: coin.isSuper 
                ? (Math.random() < 0.5 ? "#34d399" : "#a7f3d0")
                : (Math.random() < 0.5 ? "#fbbf24" : "#fef08a"),
              alpha: 1.0,
              life: 0.5 + Math.random() * 0.4,
              maxLife: 0.9
            })
          }

          // Calculate score added
          let earnedPoints = Math.floor(100 * mult)
          if (coin.isSuper) {
            earnedPoints *= 2 // Double points for super drop
          }

          scoreRef.current += earnedPoints
          if (scoreRef.current < 0) {
            scoreRef.current = 0
          }
          setScore(scoreRef.current)

          if (mult < 0) {
            GameAudio.playClick()
            toast.error(`Waduh! Koin masuk lubang penalti ${mult}x (${earnedPoints} skor)`)
          } else if (mult >= 1.5) {
            GameAudio.playWin()
            toast.success(`Mantap! Koin masuk kantong ${mult}x (+${earnedPoints} skor)`)
          } else {
            GameAudio.playPowerUp()
            toast.success(`Koin masuk kantong ${mult}x (+${earnedPoints} skor)`)
          }

          // Check if no coins left & active list empty
          setTimeout(() => {
            const hasActiveCoins = coinsRef.current.some(c => c.active)
            if (coinsLeftRef.current <= 0 && !hasActiveCoins) {
              if (!hasRevived) {
                setModalType("revive")
              } else {
                toast.error("Semua koin habis! Permainan Selesai!")
                handleSubmitScore(scoreRef.current)
              }
            }
          }, 300)
        }
      })

      // Update and draw trail particles with slight gravity
      trailParticlesRef.current.forEach(p => {
        p.x += p.vx * dt
        // Apply slight gravity to particles for firework falling feel
        p.vy += 80 * dt
        p.y += p.vy * dt
        p.life -= dt
        p.alpha = Math.max(0, p.life / p.maxLife)

        ctx.save()
        // Blend mode screen/lighter for particles
        ctx.globalCompositeOperation = "lighter"
        ctx.shadowColor = p.color
        ctx.shadowBlur = p.size * 2
        ctx.globalAlpha = p.alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })
      trailParticlesRef.current = trailParticlesRef.current.filter(p => p.life > 0)

      // 5. Draw top drop zone arrow/indicator
      if (isPlaying && !modalType && !coinsRef.current.some(c => c.active) && coinsLeftRef.current > 0) {
        ctx.save()
        ctx.fillStyle = "rgba(255, 255, 255, 0.1)"
        ctx.fillRect(160, 15, 320, 24)
        ctx.strokeStyle = "rgba(255, 255, 255, 0.15)"
        ctx.lineWidth = 1
        ctx.strokeRect(160, 15, 320, 24)

        ctx.fillStyle = "rgba(255, 255, 255, 0.45)"
        ctx.font = "bold 9px sans-serif"
        ctx.textAlign = "center"
        ctx.fillText("TAP AREA INI UNTUK MENJATUHKAN KOIN SECARA SPESIFIK", 320, 30)
        ctx.restore()
      }

      if (isPlaying) {
        animationFrameRef.current = requestAnimationFrame(draw)
      }
    }

    if (isPlaying) {
      animationFrameRef.current = requestAnimationFrame(draw)
    }

    return () => {
      active = false
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
    }
  }, [isPlaying, modalType, hasRevived, isSuperActive])

  return (
    <div className="w-full max-w-4xl mx-auto pb-20">
      {/* Header Area */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100/50 rounded-3xl p-4 sm:p-5 text-slate-800 shadow-sm mb-6 flex items-center justify-between gap-2 sm:gap-4 relative overflow-hidden select-none">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button 
            onClick={() => { GameAudio.playClick(); router.push("/dashboard/game") }}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0 border-none"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-2 truncate text-slate-800 uppercase">
              <Coins className="text-yellow-555 fill-yellow-555 animate-bounce" size={18} />
              Cuan Plinko
            </h1>
            <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold mt-0.5">Jatuhkan koin emas ke kantong multiplier terbesar!</p>
          </div>
        </div>

        {/* Energy HUD & audio toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="bg-amber-100/40 border border-amber-200/30 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
            <BatteryCharging size={14} className="text-amber-600 shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-slate-800 leading-none">{localEnergy}</span>
            <span className="text-[9px] sm:text-[10px] text-slate-500 leading-none">/ {config?.energyMax}</span>
          </div>

          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-650 cursor-pointer shrink-0 border-none flex items-center justify-center"
          >
            {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </div>

      {/* Main Game Container */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-md flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden select-none">
        <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        {!isPlaying ? (
          /* Landing Screen */
          <div className="flex flex-col items-center justify-center py-6 text-center px-4 w-full max-w-md z-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-yellow-500/20 mb-5 border-2 border-yellow-300">
              <Coins size={32} className="animate-bounce" />
            </div>

            <h3 className="text-base font-black text-slate-800 uppercase tracking-widest">SIAP BERMAIN?</h3>
            <p className="text-xs text-slate-500 max-w-xs font-semibold mt-2 leading-relaxed">
              Jatuhkan koin emas, hindari lubang penalti minus di tengah, dan menangkan hadiah multiplier di barisan tepi!
            </p>

            <div className="grid grid-cols-2 gap-3 max-w-xs w-full mt-6 mb-6 text-xs">
              <div className="bg-slate-50 border border-slate-100 p-3 rounded-2xl text-center">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Biaya Energi</span>
                <p className="text-sm font-black text-slate-800 mt-0.5 flex items-center justify-center gap-1">
                  <Zap size={13} className="text-amber-500 fill-amber-500" />
                  {config?.plinkoEnergyCost ?? 10}
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-3 rounded-2xl text-center">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Rasio Reward</span>
                <p className="text-sm font-black text-emerald-600 mt-0.5 flex items-center justify-center gap-0.5">
                  {formatCurrency(config?.plinkoRatio ?? 1)}/100
                </p>
              </div>
            </div>

            <button
              onClick={handleStartGame}
              className="px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/40 hover:scale-105 active:scale-98 cursor-pointer border-none"
            >
              Mulai Bermain
            </button>
          </div>
        ) : (
          /* Active Gameplay Screen */
          <div className="flex flex-col items-center w-full z-10">
            {/* HUD Status Bar */}
            <div className="w-full flex justify-between items-center mb-6 px-1 max-w-2xl">
              <div className="flex items-center gap-2">
                <div className="bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl text-center">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Koin Tersisa</span>
                  <span className="text-sm font-black text-slate-800">{coinsLeft}</span>
                </div>
                {isSuperActive && (
                  <div className="bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-xl text-center border border-emerald-100/50">
                    <span className="text-[9px] font-black uppercase tracking-wider block leading-none">Super Drop</span>
                    <span className="text-[10px] font-extrabold animate-pulse">Skor 2x!</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end items-center gap-2">
                <div className="bg-emerald-50 border border-emerald-100 px-3.5 py-1.5 rounded-xl text-right">
                  <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider block">Skor</span>
                  <span className="text-sm font-black text-emerald-700">{score}</span>
                </div>
              </div>
            </div>

            {/* Canvas Container */}
            <div className="w-full max-w-2xl relative bg-slate-950 rounded-2xl overflow-hidden shadow-lg border-4 border-slate-200 aspect-[4/3] flex justify-center items-center">
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/2 to-white/8 z-20" />
              <canvas
                ref={canvasRef}
                width={640}
                height={480}
                onClick={handleCanvasClick}
                className="w-full h-full object-contain cursor-pointer block relative z-10"
              />
            </div>

            {/* Control Panel (Only 3D LAUNCH Button) */}
            <div className="w-full max-w-2xl mt-8 flex flex-col items-center justify-center">
              <button
                disabled={coinsLeft <= 0}
                onClick={() => handleDropCoin()}
                className="plinko-launch-btn-3d w-24 h-24 rounded-full text-white font-black text-sm tracking-widest uppercase cursor-pointer select-none flex items-center justify-center border-none"
              >
                LAUNCH
              </button>
              <span className="text-[9px] font-bold tracking-widest text-slate-400 uppercase mt-4 animate-pulse">
                TEKAN TOMBOL UNTUK LUNCURKAN KOIN
              </span>
            </div>

            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-8 leading-normal text-center max-w-xs">
              Petunjuk: Ketuk area monitor atas untuk menjatuhkan koin dari posisi spesifik, atau tekan tombol LAUNCH!
            </p>
          </div>
        )}
      </div>

      {/* Adsterra Revive Modal */}
      {modalType === "revive" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none">
          <div className="w-full max-w-sm bg-white border border-slate-250 rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center">
            
            <div className="w-14 h-14 rounded-full bg-yellow-500/10 flex items-center justify-center text-yellow-550 mb-4 animate-pulse">
              <Sparkles size={28} />
            </div>

            <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Koin Habis!</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">
              Buka sponsor untuk mendapatkan tambahan 3 koin baru dengan fitur Super Drop (Skor Koin Dikali Dua)!
            </p>

            <div className="my-5 w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400">Skor Saat Ini</span>
                <span className="font-black text-slate-700">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-2.5">
                <span className="font-bold text-slate-400">Koin Bonus Sponsor</span>
                <span className="font-black text-emerald-600">+3 Koin (Super Drop 2x Skor)</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              {refillState === "cooldown" ? (
                <button
                  disabled
                  className="w-full py-2.5 rounded-xl font-black text-[12px] uppercase tracking-wider bg-slate-100 text-slate-400 border-none cursor-not-allowed"
                >
                  Menghubungkan sponsor ({cooldownLeft}s)
                </button>
              ) : (
                <button
                  onClick={triggerRevive}
                  className="w-full py-2.5 rounded-xl font-black text-[12px] uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:shadow-lg cursor-pointer border-none flex items-center justify-center gap-1.5"
                >
                  <Sparkles size={14} />
                  Klaim Super Drop Sponsor
                </button>
              )}
              
              <button
                disabled={refillState === "cooldown"}
                onClick={() => { GameAudio.playClick(); setModalType(null); handleSubmitScore(score) }}
                className="w-full py-2.5 rounded-xl font-black text-[10.5px] uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Tidak, Simpan Skor
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {modalType === "gameover" && gameResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none">
          <div className="w-full max-w-sm bg-white border border-slate-250 rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center">
            
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-555 mb-4 animate-bounce">
              <Trophy size={28} />
            </div>

            <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Permainan Selesai</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">{gameResult.message}</p>

            <div className="my-5 w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400">Skor Akhir</span>
                <span className="font-black text-slate-700">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-2.5">
                <span className="font-bold text-slate-400">Dollar Diperoleh</span>
                <span className="font-black text-emerald-600">+{formatCurrency(gameResult.reward)}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-2.5">
                <span className="font-bold text-slate-400">XP Diperoleh</span>
                <span className="font-black text-violet-650">+{gameResult.xp} XP</span>
              </div>
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={() => { GameAudio.playClick(); router.push("/dashboard/game") }}
                className="flex-1 py-2.5 rounded-xl font-black text-[10.5px] uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer border-none"
              >
                Kembali
              </button>
              <button
                onClick={() => {
                  if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
                    if (config?.adUrl) { window.open(config.adUrl, "_blank") }
                    localStorage.removeItem("game_pending_ad")
                  }
                  handleStartGame()
                }}
                className="flex-1 py-2.5 rounded-xl font-black text-[10.5px] uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:shadow-lg cursor-pointer border-none"
              >
                Main Lagi
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  )
}
