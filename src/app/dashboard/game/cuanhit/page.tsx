"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Sparkles, Coins, Zap, Timer, Sword, RotateCcw } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface AttachedBolt {
  angle: number // relative to the wheel rotation
}

interface Spark {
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

interface FlyingBolt {
  y: number
  speed: number
  active: boolean
  isCollided?: boolean
  x?: number
  vx?: number
  vy?: number
  rotation?: number
  vRot?: number
}

export default function CuanHitPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  // Game states
  const [isPlaying, setIsPlaying] = useState(false)
  const [levelIndex, setLevelIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [boltsLeft, setBoltsLeft] = useState(8)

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

  // Game loop physics refs
  const wheelAngleRef = useRef(0)
  const spinSpeedRef = useRef(1.5) // rad/s
  const targetSpeedRef = useRef(1.5)
  const speedTimerRef = useRef(0)
  
  const attachedBoltsRef = useRef<AttachedBolt[]>([])
  const flyingBoltRef = useRef<FlyingBolt | null>(null)
  const totalLevelBoltsRef = useRef(8)
  const boltsLeftRef = useRef(8)
  const scoreRef = useRef(0)

  const sparksRef = useRef<Spark[]>([])
  const screenShakeRef = useRef(0)

  // Sync audio enabled setting
  useEffect(() => {
    GameAudio.enabled = audioEnabled
  }, [audioEnabled])

  // Cleanup
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      if (cooldownRef.current) clearInterval(cooldownRef.current)
    }
  }, [])

  // Calculate bolts per level
  const getLevelTarget = (lvl: number) => {
    return 8 + Math.min(lvl * 2, 8) // level 1: 8, level 2: 10, level 3: 12, etc. max 16
  }

  // Load / initialize a level
  const initLevel = (lvlNum: number) => {
    const targetCount = getLevelTarget(lvlNum)
    totalLevelBoltsRef.current = targetCount
    boltsLeftRef.current = targetCount
    setBoltsLeft(targetCount)

    attachedBoltsRef.current = []
    
    // Add some pre-attached bolts on higher levels to make it harder
    const preAttachedCount = Math.min(lvlNum, 4)
    for (let i = 0; i < preAttachedCount; i++) {
      attachedBoltsRef.current.push({
        angle: (i * (Math.PI * 2 / preAttachedCount)) + Math.random() * 0.2
      })
    }

    flyingBoltRef.current = null
    wheelAngleRef.current = 0
    spinSpeedRef.current = 1.5 + (lvlNum * 0.2) // increase speed by level
    targetSpeedRef.current = spinSpeedRef.current
    speedTimerRef.current = 0
  }

  // Submit score API
  const handleSubmitScore = useCallback(async (finalScore: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    try {
      const result = await submitScore("hit", finalScore)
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
    const cost = config?.hitEnergyCost ?? 10
    if (localEnergy < cost) {
      toast.error(`Butuh minimal ${cost} energi!`)
      return
    }

    setLocalEnergy(prev => prev - cost)
    setIsPlaying(true)
    setScore(0)
    setLevelIndex(0)
    setHasRevived(false)
    setRefillState("idle")
    setModalType(null)
    setGameResult(null)
    
    initLevel(0)
    scoreRef.current = 0
    GameAudio.playClick()
  }

  // Shoot bolt action
  const handleShoot = () => {
    if (!isPlaying || modalType || flyingBoltRef.current) return

    // Create flying bolt moving from bottom to wheel center
    flyingBoltRef.current = {
      y: 420,
      speed: 600, // pixels per second
      active: true
    }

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
            flyingBoltRef.current = null
            setModalType(null)
            toast.success("Dilanjutkan! Tancapkan pisau yang tersisa secara hati-hati!")
          }, 0)
          return 0
        }
        return nextVal
      })
    }, 1000)
  }

  // Canvas touch / click to shoot
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    handleShoot()
  }

  // Game Loop for rendering and updates
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let lastTime = performance.now()
    let active = true

    const draw = (nowTime: number) => {
      if (!active) return
      // Clamp dt to prevent negative values from browser timing mismatches
      const dt = Math.max(0, Math.min(0.03, (nowTime - lastTime) / 1000))
      lastTime = nowTime

      // Update screen shake decay
      if (screenShakeRef.current > 0) {
        screenShakeRef.current -= dt * 25
        if (screenShakeRef.current < 0) screenShakeRef.current = 0
      }

      // Clear Canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      ctx.save()
      // Apply screen shake
      if (screenShakeRef.current > 0) {
        const dx = (Math.random() - 0.5) * screenShakeRef.current
        const dy = (Math.random() - 0.5) * screenShakeRef.current
        ctx.translate(dx, dy)
      }

      // 1. Draw modern dark background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#111827") // gray 900
      bgGrad.addColorStop(1, "#1e1b4b") // indigo 950
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Background circles/decorations
      ctx.strokeStyle = "rgba(99, 102, 241, 0.03)"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(320, 200, 160, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(320, 200, 240, 0, Math.PI * 2)
      ctx.stroke()

      // 2. Physics & Speed variation of the Gear Wheel
      if (isPlaying && !modalType) {
        speedTimerRef.current += dt
        
        // Randomly fluctuate direction/speed every 1.5s
        if (speedTimerRef.current > 1.4) {
          speedTimerRef.current = 0
          
          // Random direction or speed boost
          const baseSpeed = 1.5 + (levelIndex * 0.2)
          const direction = Math.random() < 0.35 ? -1 : 1
          const speedMultiplier = 0.5 + Math.random() * 1.5
          
          targetSpeedRef.current = baseSpeed * direction * speedMultiplier
        }

        // Smoothly lerp towards target speed
        spinSpeedRef.current += (targetSpeedRef.current - spinSpeedRef.current) * dt * 4

        // Update wheel angle
        wheelAngleRef.current += spinSpeedRef.current * dt
      }

      // 3. Draw Circular Wooden Target in center (320, 200)
      const wheelX = 320
      const wheelY = 200
      const wheelRadius = 80

      ctx.save()
      ctx.translate(wheelX, wheelY)
      ctx.rotate(wheelAngleRef.current)

      // Draw wooden circular target block
      ctx.shadowColor = "rgba(0, 0, 0, 0.4)"
      ctx.shadowBlur = 10
      ctx.shadowOffsetY = 4

      // Outer bark ring (Dark brown)
      ctx.fillStyle = "#451a03"
      ctx.beginPath()
      ctx.arc(0, 0, wheelRadius + 4, 0, Math.PI * 2)
      ctx.fill()

      // Main wood face (Warm wood)
      ctx.fillStyle = "#78350f"
      ctx.beginPath()
      ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2)
      ctx.fill()

      // Target rings
      ctx.strokeStyle = "#a16207"
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(0, 0, wheelRadius - 15, 0, Math.PI * 2)
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(0, 0, wheelRadius - 32, 0, Math.PI * 2)
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(0, 0, wheelRadius - 50, 0, Math.PI * 2)
      ctx.stroke()

      // Red Bullseye
      ctx.fillStyle = "#ef4444"
      ctx.beginPath()
      ctx.arc(0, 0, 16, 0, Math.PI * 2)
      ctx.fill()

      // Bullseye center accent
      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(0, 0, 6, 0, Math.PI * 2)
      ctx.fill()

      // 4. Draw Attached Knives rotating with the target board
      attachedBoltsRef.current.forEach(bolt => {
        ctx.save()
        ctx.rotate(bolt.angle)

        // Blade pointing inwards (tip touching rim at -wheelRadius)
        const bladeGrad = ctx.createLinearGradient(-3, 0, 3, 0)
        bladeGrad.addColorStop(0, "#e2e8f0")
        bladeGrad.addColorStop(1, "#94a3b8")
        ctx.fillStyle = bladeGrad
        ctx.beginPath()
        ctx.moveTo(0, -wheelRadius)
        ctx.lineTo(3, -wheelRadius - 4)
        ctx.lineTo(3, -wheelRadius - 20)
        ctx.lineTo(-3, -wheelRadius - 20)
        ctx.lineTo(-3, -wheelRadius - 4)
        ctx.closePath()
        ctx.fill()

        // Shiny reflection on blade
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)"
        ctx.beginPath()
        ctx.moveTo(0, -wheelRadius)
        ctx.lineTo(1, -wheelRadius - 4)
        ctx.lineTo(1, -wheelRadius - 20)
        ctx.lineTo(0, -wheelRadius - 20)
        ctx.closePath()
        ctx.fill()

        // Guard (crossguard) at -wheelRadius - 20 (gold)
        ctx.fillStyle = "#fbbf24"
        ctx.strokeStyle = "#d97706"
        ctx.lineWidth = 1
        ctx.fillRect(-9, -wheelRadius - 22, 18, 3)
        ctx.strokeRect(-9, -wheelRadius - 22, 18, 3)

        // Handle (brown wood)
        ctx.fillStyle = "#78350f"
        ctx.fillRect(-2.5, -wheelRadius - 34, 5, 12)

        // Pommel (gold circle)
        ctx.fillStyle = "#fbbf24"
        ctx.beginPath()
        ctx.arc(0, -wheelRadius - 36, 3, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      })

      ctx.restore() // restore from target center coordinate space

      // 5. Update & Draw Flying/Collided Knife
      if (flyingBoltRef.current && flyingBoltRef.current.active) {
        if (flyingBoltRef.current.isCollided) {
          // Falling bounce-back physics
          flyingBoltRef.current.vy = (flyingBoltRef.current.vy || 0) + 700 * dt // gravity
          flyingBoltRef.current.y += (flyingBoltRef.current.vy || 0) * dt
          flyingBoltRef.current.x = (flyingBoltRef.current.x || 320) + (flyingBoltRef.current.vx || 0) * dt
          flyingBoltRef.current.rotation = (flyingBoltRef.current.rotation || 0) + (flyingBoltRef.current.vRot || 0) * dt
        } else {
          // Normal flight upwards
          flyingBoltRef.current.y -= flyingBoltRef.current.speed * dt
        }

        const boltY = flyingBoltRef.current.y
        const boltX = flyingBoltRef.current.isCollided ? (flyingBoltRef.current.x || 320) : 320
        const boltRot = flyingBoltRef.current.isCollided ? (flyingBoltRef.current.rotation || 0) : 0

        // Draw flying knife centered around crossguard
        ctx.save()
        ctx.translate(boltX, boltY)
        ctx.rotate(boltRot)

        // Blade
        const bladeGrad = ctx.createLinearGradient(-3, 0, 3, 0)
        bladeGrad.addColorStop(0, "#e2e8f0")
        bladeGrad.addColorStop(1, "#94a3b8")
        ctx.fillStyle = bladeGrad
        ctx.beginPath()
        ctx.moveTo(0, -20)
        ctx.lineTo(3, -16)
        ctx.lineTo(3, 0)
        ctx.lineTo(-3, 0)
        ctx.lineTo(-3, -16)
        ctx.closePath()
        ctx.fill()

        // Guard
        ctx.fillStyle = "#fbbf24"
        ctx.strokeStyle = "#d97706"
        ctx.lineWidth = 1
        ctx.fillRect(-9, 0, 18, 3)
        ctx.strokeRect(-9, 0, 18, 3)

        // Handle
        ctx.fillStyle = "#78350f"
        ctx.fillRect(-2.5, 3, 5, 12)

        // Pommel
        ctx.fillStyle = "#fbbf24"
        ctx.beginPath()
        ctx.arc(0, 17, 3, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

        // Check if flying knife tip hit the target rim at Y = 280 (center Y = 300)
        if (!flyingBoltRef.current.isCollided && boltY <= 300) {
          const currentWheelAngle = wheelAngleRef.current
          const relativeAngle = Math.PI - currentWheelAngle

          // Check for collision with already attached knives
          const collision = attachedBoltsRef.current.some(b => {
            let diff = (relativeAngle - b.angle) % (Math.PI * 2)
            if (diff > Math.PI) diff -= Math.PI * 2
            if (diff < -Math.PI) diff += Math.PI * 2
            return Math.abs(diff) < 0.22
          })

          if (collision) {
            // Collision animation state instead of instant reset
            flyingBoltRef.current.isCollided = true
            flyingBoltRef.current.x = 320
            flyingBoltRef.current.vx = (Math.random() - 0.5) * 200 - (Math.random() < 0.5 ? 80 : -80)
            flyingBoltRef.current.vy = -180
            flyingBoltRef.current.rotation = 0
            flyingBoltRef.current.vRot = (Math.random() - 0.5) * 16

            screenShakeRef.current = 12 // shake screen!
            GameAudio.playExplode()

            // Spawn bright collision spark particles
            const sparks: Spark[] = []
            for (let i = 0; i < 20; i++) {
              sparks.push({
                x: 320,
                y: 280,
                vx: (Math.random() - 0.5) * 250,
                vy: (Math.random() - 0.7) * 200,
                size: 2.5 + Math.random() * 3,
                color: Math.random() < 0.6 ? "#fbbf24" : "#f97316",
                alpha: 1.0,
                life: 0.4 + Math.random() * 0.4,
                maxLife: 0.8
              })
            }
            sparksRef.current = sparks

            setTimeout(() => {
              if (flyingBoltRef.current) flyingBoltRef.current = null
              if (!hasRevived) {
                setModalType("revive")
              } else {
                toast.error("BENTURAN PISAU! Permainan Selesai!")
                handleSubmitScore(scoreRef.current || score)
              }
            }, 1000)

          } else {
            attachedBoltsRef.current.push({ angle: relativeAngle })
            flyingBoltRef.current = null

            boltsLeftRef.current--
            setBoltsLeft(boltsLeftRef.current)

            const addedScore = 100
            scoreRef.current += addedScore
            setScore(scoreRef.current)
            GameAudio.playCardFlip()

            // Success hit particles (wood chips)
            const sparks: Spark[] = []
            for (let i = 0; i < 8; i++) {
              sparks.push({
                x: 320,
                y: 280,
                vx: (Math.random() - 0.5) * 120,
                vy: (Math.random() - 0.5) * 60 - 40,
                size: 1.5 + Math.random() * 2,
                color: "#fef08a",
                alpha: 1.0,
                life: 0.3 + Math.random() * 0.3,
                maxLife: 0.6
              })
            }
            sparksRef.current = sparks

            if (boltsLeftRef.current <= 0) {
              GameAudio.playWin()
              const nextLvl = levelIndex + 1
              toast.success(`Level ${levelIndex + 1} Selesai! Bonus +500 Skor!`)
              scoreRef.current += 500
              setScore(scoreRef.current)
              setLevelIndex(nextLvl)
              
              setTimeout(() => {
                initLevel(nextLvl)
              }, 600)
            }
          }
        }
      }

      // Update and draw sparks particles
      sparksRef.current.forEach(spark => {
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        spark.vy += 450 * dt // spark gravity
        spark.life -= dt
        spark.alpha = Math.max(0, spark.life / spark.maxLife)

        ctx.save()
        ctx.globalAlpha = spark.alpha
        ctx.fillStyle = spark.color
        ctx.beginPath()
        ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })
      sparksRef.current = sparksRef.current.filter(s => s.life > 0)

      // 6. Draw Knife Launcher base (at bottom center)
      ctx.save()
      ctx.fillStyle = "#374151" // launcher base
      ctx.beginPath()
      ctx.arc(320, 460, 24, 0, Math.PI, true)
      ctx.fill()
      ctx.strokeStyle = "#4b5563"
      ctx.lineWidth = 3
      ctx.stroke()

      // Draw next ready knife in launcher
      if (!flyingBoltRef.current) {
        const boltX = 320
        const boltY = 405 // Tip of ready knife

        // Blade
        const bladeGrad = ctx.createLinearGradient(boltX - 3, 0, boltX + 3, 0)
        bladeGrad.addColorStop(0, "#e2e8f0")
        bladeGrad.addColorStop(1, "#94a3b8")
        ctx.fillStyle = bladeGrad
        ctx.beginPath()
        ctx.moveTo(boltX, boltY)
        ctx.lineTo(boltX + 3, boltY + 4)
        ctx.lineTo(boltX + 3, boltY + 20)
        ctx.lineTo(boltX - 3, boltY + 20)
        ctx.lineTo(boltX - 3, boltY + 4)
        ctx.closePath()
        ctx.fill()

        // Guard
        ctx.fillStyle = "#fbbf24"
        ctx.strokeStyle = "#d97706"
        ctx.lineWidth = 1
        ctx.fillRect(boltX - 9, boltY + 20, 18, 3)
        ctx.strokeRect(boltX - 9, boltY + 20, 18, 3)

        // Handle
        ctx.fillStyle = "#78350f"
        ctx.fillRect(boltX - 2.5, boltY + 23, 5, 12)

        // Pommel
        ctx.fillStyle = "#fbbf24"
        ctx.beginPath()
        ctx.arc(boltX, boltY + 37, 3, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      ctx.restore() // restore screen shake translation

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
  }, [isPlaying, levelIndex, score, modalType, hasRevived])

  return (
    <div className="w-full pb-24 px-2 sm:px-4">
      {/* Header Area */}
      {!isPlaying && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 select-none bg-slate-900 border border-white/5 shadow-md rounded-lg p-4 sm:p-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => { GameAudio.playClick(); router.push("/dashboard/game") }}
              className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 flex items-center justify-center text-slate-300 transition-colors cursor-pointer border-none"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Sword className="text-violet-500 transform rotate-45" size={20} />
                Cuan Hit
              </h1>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-bold mt-0.5">Tancapkan semua pisau ke target papan kayu berputar!</p>
            </div>
          </div>

          {/* Energy HUD & Audio toggle */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex-1 sm:flex-initial flex items-center gap-2 bg-emerald-500/100/100/100/100/100/10 border border-white/5 rounded-lg px-3 py-1.5 min-w-[90px]">
              <BatteryCharging size={16} className="text-emerald-500 shrink-0" />
              <div>
                <p className="text-[7.5px] font-black text-emerald-400 uppercase tracking-wider">Energi</p>
                <p className="text-xs font-black text-slate-300 leading-none mt-0.5">{localEnergy}</p>
              </div>
            </div>

            <button
              onClick={() => setAudioEnabled(!audioEnabled)}
              className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 border-none text-slate-655 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </div>
      )}

      {/* Main Game Screen */}
      <div className={`w-full max-w-4xl mx-auto text-slate-200 transition-all duration-300 ${isPlaying ? 'bg-transparent border-none shadow-none p-0' : 'bg-slate-900 border border-white/5 shadow-xl rounded-lg p-4 md:p-4'}`}>
        {!isPlaying ? (
          /* Landing Screen */
          <div className="flex flex-col items-center justify-center py-12 text-center select-none">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-800 text-white flex items-center justify-center shadow-lg shadow-violet-500/20 mb-6">
              <Sword size={40} className="animate-pulse transform rotate-45" />
            </div>

            <h2 className="text-lg font-black text-slate-200 uppercase tracking-widest">Cuan Hit</h2>
            <p className="text-xs text-slate-500 max-w-sm font-semibold mt-2.5 leading-relaxed">
              Uji ketepatan membidik Anda! Tembakkan semua pisau yang tersedia ke papan kayu berputar. Hindari menabrak pisau-pisau yang sudah menancap di permukaan papan!
            </p>

            <div className="grid grid-cols-2 gap-4 max-w-xs w-full mt-8 mb-8">
              <div className="bg-slate-900 border border-white/5 p-3 rounded-lg text-center">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Biaya Energi</span>
                <p className="text-sm font-black text-slate-300 mt-1 flex items-center justify-center gap-1">
                  <Zap size={13} className="text-emerald-500 fill-emerald-500" />
                  {config?.hitEnergyCost ?? 10}
                </p>
              </div>
              <div className="bg-slate-900 border border-white/5 p-3 rounded-lg text-center">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Rasio Reward</span>
                <p className="text-sm font-black text-emerald-400 mt-1 flex items-center justify-center gap-0.5">
                  <Coins size={13} />
                  {formatCurrency(Math.floor(100 / (config?.hitRatio ?? 10)))}/100 skor
                </p>
              </div>
            </div>

            <button
              onClick={handleStartGame}
              className="px-8 py-3 rounded-lg font-black text-[12px] uppercase tracking-widest transition-all bg-gradient-to-r from-violet-500 to-indigo-600 text-white shadow-md shadow-violet-500/20 hover:shadow-lg hover:shadow-violet-500/30 active:scale-98 cursor-pointer border-none"
            >
              Mulai Membidik
            </button>
          </div>
        ) : (
          /* Active Gameplay Screen */
          <div className="flex flex-col items-center w-full max-w-4xl mx-auto">
            {/* HUD Status Bar */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-5 px-1 select-none">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => { GameAudio.playClick(); router.push("/dashboard/game") }}
                  className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 flex items-center justify-center text-slate-300 transition-colors border-none cursor-pointer"
                  title="Kembali ke Lobby"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="bg-slate-700 px-3 py-1.5 rounded-lg text-center">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Level</span>
                  <span className="text-sm font-black text-slate-300">{levelIndex + 1}</span>
                </div>
                <div className="bg-slate-700 px-3 py-1.5 rounded-lg text-center">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Sisa Pisau</span>
                  <span className="text-sm font-black text-slate-300">{boltsLeft}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="bg-emerald-500/100/100/100/100/100/10 border border-white/5 px-4 py-1.5 rounded-lg text-right">
                  <span className="text-[8.5px] font-bold text-emerald-400 uppercase tracking-wider block">Skor</span>
                  <span className="text-sm font-black text-emerald-400">{score}</span>
                </div>
                <button
                  onClick={() => setAudioEnabled(!audioEnabled)}
                  className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 border-none text-slate-650 flex items-center justify-center cursor-pointer shrink-0"
                >
                  {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
              </div>
            </div>

            {/* Canvas Area */}
            <div className="w-full border border-slate-250 bg-slate-900 rounded-lg overflow-hidden shadow-inner flex justify-center relative aspect-[4/3]">
              <canvas
                ref={canvasRef}
                width={640}
                height={480}
                onClick={handleCanvasClick}
                className="w-full h-full object-contain cursor-pointer block"
              />
            </div>

            {/* Bottom Controls */}
            <div className="w-full flex justify-center mt-6">
              <button
                onClick={handleShoot}
                className="px-12 py-4 rounded-lg font-black text-[14px] uppercase tracking-widest transition-all bg-gradient-to-r from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-500/20 hover:shadow-xl active:scale-95 cursor-pointer border-none"
              >
                TEMBAK PISAU
              </button>
            </div>

            <p className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest mt-4 leading-normal text-center max-w-md">
              Petunjuk: Ketuk canvas atau tekan tombol TEMBAK PISAU untuk meluncurkan pisau. Tancapkan semua pisau ke target papan kayu tanpa menyentuh pisau lainnya!
            </p>
          </div>
        )}
      </div>

      {/* Adsterra Revive Modal */}
      {modalType === "revive" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-250 rounded-lg p-4 shadow-2xl text-center flex flex-col items-center">
            
            <div className="w-14 h-14 rounded-full bg-violet-500/100/100/100/100/100/100/10 flex items-center justify-center text-violet-550 mb-4 animate-pulse">
              <RotateCcw size={28} />
            </div>

            <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">Pisau Berbenturan!</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">
              Buka sponsor untuk mendapatkan nyawa ekstra dan melanjutkan permainan dari level saat ini!
            </p>

            <div className="my-5 w-full bg-slate-900 border border-white/5 rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400">Skor Saat Ini</span>
                <span className="font-black text-slate-300">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-white/5 pt-2.5">
                <span className="font-bold text-slate-400">Keuntungan Sponsor</span>
                <span className="font-black text-emerald-400">Nyawa Ekstra & Lanjut Level</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              {refillState === "cooldown" ? (
                <button
                  disabled
                  className="w-full py-2.5 rounded-lg font-black text-[12px] uppercase tracking-wider bg-slate-700 text-slate-400 border-none cursor-not-allowed"
                >
                  Menghubungkan sponsor ({cooldownLeft}s)
                </button>
              ) : (
                <button
                  onClick={triggerRevive}
                  className="w-full py-2.5 rounded-lg font-black text-[12px] uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:shadow-lg cursor-pointer border-none"
                >
                  Buka Sponsor & Lanjut
                </button>
              )}
              
              <button
                disabled={refillState === "cooldown"}
                onClick={() => { GameAudio.playClick(); setModalType(null); handleSubmitScore(score) }}
                className="w-full py-2.5 rounded-lg font-black text-[10.5px] uppercase tracking-wider bg-slate-700 hover:bg-slate-200 text-slate-300 transition-all cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed"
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
          <div className="w-full max-w-sm bg-slate-900 border border-slate-250 rounded-lg p-4 shadow-2xl text-center flex flex-col items-center">
            
            <div className="w-14 h-14 rounded-full bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-550 mb-4 animate-bounce">
              <Trophy size={28} />
            </div>

            <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">Permainan Selesai</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">{gameResult.message}</p>

            <div className="my-5 w-full bg-slate-900 border border-white/5 rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400">Level Tercapai</span>
                <span className="font-black text-slate-300">Level {levelIndex + 1}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-white/5 pt-2.5">
                <span className="font-bold text-slate-400">Skor Akhir</span>
                <span className="font-black text-slate-300">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-white/5 pt-2.5">
                <span className="font-bold text-slate-400">Dollar Diperoleh</span>
                <span className="font-black text-emerald-400">+{formatCurrency(gameResult.reward)}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-white/5 pt-2.5">
                <span className="font-bold text-slate-400">XP Diperoleh</span>
                <span className="font-black text-violet-400">+{gameResult.xp} XP</span>
              </div>
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={() => { GameAudio.playClick(); router.push("/dashboard/game") }}
                className="flex-1 py-2.5 rounded-lg font-black text-[10.5px] uppercase tracking-wider bg-slate-700 hover:bg-slate-200 text-slate-300 transition-all cursor-pointer border-none"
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
                className="flex-1 py-2.5 rounded-lg font-black text-[10.5px] uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:shadow-lg cursor-pointer border-none"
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
