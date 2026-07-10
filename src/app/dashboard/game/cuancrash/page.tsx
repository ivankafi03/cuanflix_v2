"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Sparkles, Coins, Zap, Timer, Flame, Shield, Play } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  alpha: number
  life: number
}

interface Star {
  x: number
  y: number
  speed: number
  size: number
}

export default function CuanCrashPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  // Game states
  const [gameState, setGameState] = useState<"idle" | "flying" | "crashed" | "cashed_out">("idle")
  const [multiplier, setMultiplier] = useState(1.00)
  const [score, setScore] = useState(0)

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

  // Game logic refs to avoid React delay in animation loop
  const multiplierRef = useRef(1.00)
  const crashPointRef = useRef(1.00)
  const shieldTimeRef = useRef(0) // seconds of shield left
  const particlesRef = useRef<Particle[]>([])
  const starsRef = useRef<Star[]>([])
  const flightTimeRef = useRef(0)

  // Sync audio enabled
  useEffect(() => {
    GameAudio.enabled = audioEnabled
  }, [audioEnabled])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      if (cooldownRef.current) clearInterval(cooldownRef.current)
    }
  }, [])

  // Initialize stars backdrop
  useEffect(() => {
    const stars: Star[] = []
    for (let i = 0; i < 40; i++) {
      stars.push({
        x: Math.random() * 640,
        y: Math.random() * 480,
        speed: 1 + Math.random() * 3,
        size: 1 + Math.random() * 2
      })
    }
    starsRef.current = stars
  }, [])

  // Generate random crash point capped safely at 25x (max score 2500)
  const generateCrashPoint = () => {
    const rand = Math.random()
    if (rand < 0.05) {
      return 1.01 + Math.random() * 0.1 // 5% instant low crash
    } else if (rand < 0.60) {
      return 1.10 + Math.random() * 1.9 // 55% crash below 3.00x
    } else {
      // Pareto distribution: 1.01 + 0.99 / (1 - random)
      return Math.min(25.00, 3.00 + 0.99 / (1.0 - Math.random() * 0.9))
    }
  }

  // Handle score submission
  const handleSubmitScore = useCallback(async (finalScore: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    try {
      const result = await submitScore("crash", finalScore)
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
    }
  }, [submitScore, config?.replayAd])

  // Start the Rocket flight
  const handleStartFlight = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.crashEnergyCost ?? 10
    if (localEnergy < cost) {
      toast.error(`Butuh minimal ${cost} energi!`)
      return
    }

    setLocalEnergy(prev => prev - cost)
    setGameState("flying")
    setMultiplier(1.00)
    setScore(0)
    setHasRevived(false)
    setRefillState("idle")
    setModalType(null)
    setGameResult(null)

    // Reset loop variables
    multiplierRef.current = 1.00
    crashPointRef.current = generateCrashPoint()
    shieldTimeRef.current = 0
    particlesRef.current = []
    flightTimeRef.current = 0

    GameAudio.playClick()
  }

  // Cash Out / Ambil Cuan
  const handleCashOut = () => {
    if (gameState !== "flying") return

    const currentMult = multiplierRef.current
    const finalScore = Math.floor(currentMult * 100)
    
    setScore(finalScore)
    setGameState("cashed_out")
    GameAudio.playPowerUp()

    // Trigger explosive confetti particles on canvas
    for (let i = 0; i < 40; i++) {
      particlesRef.current.push({
        x: 320,
        y: 240,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8 - 2,
        size: 3 + Math.random() * 4,
        color: `hsl(${45 + Math.random() * 30}, 100%, 60%)`,
        alpha: 1.0,
        life: 40 + Math.random() * 30
      })
    }

    toast.success(`CASH OUT BERHASIL! Mulitplier: ${currentMult.toFixed(2)}x`)
    handleSubmitScore(finalScore)
  }

  // Trigger revive with sponsor ad redirect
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
            setGameState("flying")
            
            // Restore game with a 3 seconds protection shield!
            shieldTimeRef.current = 3.0
            crashPointRef.current = Math.max(crashPointRef.current + 2.0, generateCrashPoint())
            
            setModalType(null)
            toast.success("Perisai Darurat Aktif 3 Detik! Amankan cuanmu secepatnya!")
          }, 0)
          return 0
        }
        return nextVal
      })
    }, 1000)
  }

  // Canvas Game loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let lastTime = performance.now()
    let frameId: number

    const draw = (nowTime: number) => {
      // Ensure dt is never negative to avoid negative time/pow calculations that produce NaN
      const dt = Math.max(0, Math.min(0.03, (nowTime - lastTime) / 1000)) // seconds passed
      lastTime = nowTime

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // 1. Draw Space Background (Deep premium gradient)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bgGrad.addColorStop(0, "#0f172a") // Slate 900
      bgGrad.addColorStop(0.5, "#1e1b4b") // Indigo 950
      bgGrad.addColorStop(1, "#311042") // Deep purple
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Draw grid lines
      ctx.strokeStyle = "rgba(99, 102, 241, 0.05)"
      ctx.lineWidth = 1
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, canvas.height)
        ctx.stroke()
      }
      for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(canvas.width, y)
        ctx.stroke()
      }

      // 2. Draw Stars (parallax scroll)
      starsRef.current.forEach(star => {
        // Star speed multiplies with flight speed
        // Ensure multiplierRef is valid to prevent NaN speed
        const multVal = isNaN(multiplierRef.current) ? 1.00 : multiplierRef.current
        star.y += star.speed * (multVal * 0.8)
        if (star.y > canvas.height) {
          star.y = 0
          star.x = Math.random() * canvas.width
        }

        ctx.fillStyle = "rgba(255, 255, 255, 0.7)"
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
        ctx.fill()
      })

      // 3. Update physics if flying
      if (gameState === "flying") {
        // Ensure flight time is always positive
        flightTimeRef.current = Math.max(0, flightTimeRef.current + dt)

        // Decrement emergency shield
        if (shieldTimeRef.current > 0) {
          shieldTimeRef.current = Math.max(0, shieldTimeRef.current - dt)
        }

        // Rocket multiplier rises exponentially over time
        // Formula: multiplier = 1.0 + (t^1.2)*0.15
        // Explicitly clamp base to prevent negative base in Math.pow
        const currentMult = 1.00 + Math.pow(Math.max(0, flightTimeRef.current), 1.25) * 0.15
        multiplierRef.current = currentMult
        setMultiplier(currentMult)

        // Generate rocket engine fire particles
        // Rocket is placed around (320, 240) in this simplified center focus simulation
        const rocketX = 320
        const rocketY = 240 + Math.sin(flightTimeRef.current * 10) * 8 // subtle hover

        if (Math.random() < 0.6) {
          particlesRef.current.push({
            x: rocketX - 10 + Math.random() * 20,
            y: rocketY + 28,
            vx: (Math.random() - 0.5) * 2,
            vy: 4 + Math.random() * 4,
            size: 4 + Math.random() * 6,
            color: Math.random() < 0.7 ? "#f97316" : "#ef4444", // orange / red fire
            alpha: 1.0,
            life: 20 + Math.random() * 15
          })
        }

        // Check crash criteria (only if shield is not active)
        if (shieldTimeRef.current <= 0 && currentMult >= crashPointRef.current) {
          // Explode rocket!
          setGameState("crashed")
          GameAudio.playExplode()

          // Launch explosion debris
          for (let i = 0; i < 50; i++) {
            particlesRef.current.push({
              x: rocketX,
              y: rocketY,
              vx: (Math.random() - 0.5) * 12,
              vy: (Math.random() - 0.5) * 12 - 3,
              size: 5 + Math.random() * 7,
              color: Math.random() < 0.5 ? "#f97316" : Math.random() < 0.8 ? "#ef4444" : "#eab308", // fire explosion colors
              alpha: 1.0,
              life: 30 + Math.random() * 25
            })
          }

          // Trigger revive modal (only if haven't revived yet)
          setTimeout(() => {
            if (!hasRevived) {
              setModalType("revive")
            } else {
              toast.error("ROKET MELEDAK! Poin hangus!")
              handleSubmitScore(0)
            }
          }, 1000)
        }
      }

      // 4. Update and Draw Particles
      particlesRef.current.forEach(p => {
        p.x += p.vx
        p.y += p.vy
        p.life--
        p.alpha = Math.max(0, p.life / 50)

        ctx.save()
        ctx.globalAlpha = p.alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })
      particlesRef.current = particlesRef.current.filter(p => p.life > 0)

      // 5. Draw Rocket (in center screen)
      const rocketX = 320
      const rocketY = gameState === "flying" 
        ? 240 + Math.sin(flightTimeRef.current * 10) * 8
        : gameState === "crashed" 
        ? 600 // gone below screen
        : 240 // idle center

      if (gameState !== "crashed") {
        ctx.save()
        ctx.translate(rocketX, rocketY)

        // Draw shield if active
        if (shieldTimeRef.current > 0) {
          ctx.strokeStyle = "#10b981"
          ctx.lineWidth = 3 + Math.sin(performance.now() / 100) * 1.5
          ctx.shadowColor = "#10b981"
          ctx.shadowBlur = 15
          ctx.beginPath()
          ctx.arc(0, 0, 48, 0, Math.PI * 2)
          ctx.stroke()
        }

        // Modern Luxury Gold Rocket Design
        // Rocket main body (ellipse)
        ctx.shadowColor = "rgba(0, 0, 0, 0.4)"
        ctx.shadowBlur = 10
        ctx.shadowOffsetY = 6

        // Fins
        ctx.fillStyle = "#ef4444" // red fins
        ctx.beginPath()
        ctx.moveTo(-18, 10)
        ctx.lineTo(-30, 28)
        ctx.lineTo(-12, 22)
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(18, 10)
        ctx.lineTo(30, 28)
        ctx.lineTo(12, 22)
        ctx.fill()

        // Gold Body
        const bodyGrad = ctx.createLinearGradient(-15, 0, 15, 0)
        bodyGrad.addColorStop(0, "#d97706") // amber 600
        bodyGrad.addColorStop(0.5, "#fbbf24") // amber 300
        bodyGrad.addColorStop(1, "#b45309") // amber 700
        ctx.fillStyle = bodyGrad
        ctx.beginPath()
        ctx.moveTo(0, -32) // Nose tip
        ctx.quadraticCurveTo(16, -15, 14, 18) // Right side
        ctx.lineTo(-14, 18) // Bottom edge
        ctx.quadraticCurveTo(-16, -15, 0, -32) // Left side
        ctx.fill()

        // Nose Cone Tip (accent red)
        ctx.fillStyle = "#ef4444"
        ctx.beginPath()
        ctx.moveTo(0, -32)
        ctx.quadraticCurveTo(7, -25, 8, -20)
        ctx.lineTo(-8, -20)
        ctx.quadraticCurveTo(-7, -25, 0, -32)
        ctx.fill()

        // Window (glass blue circle)
        ctx.fillStyle = "#38bdf8" // sky blue
        ctx.strokeStyle = "#ffffff"
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(0, -4, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        ctx.restore()
      }

      // 6. Draw Giant Multiplier Number on Canvas
      ctx.save()
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"

      if (gameState === "idle") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)"
        ctx.font = "bold 20px sans-serif"
        ctx.fillText("SIAP MELUNCUR", canvas.width / 2, 120)
      } else if (gameState === "flying") {
        // Pulse scale
        const scale = 1.0 + Math.sin(flightTimeRef.current * 4) * 0.03
        ctx.fillStyle = shieldTimeRef.current > 0 ? "#10b981" : "#fbbf24"
        ctx.font = `black ${Math.floor(64 * scale)}px sans-serif`
        ctx.shadowColor = shieldTimeRef.current > 0 ? "rgba(16, 185, 129, 0.5)" : "rgba(251, 191, 36, 0.5)"
        ctx.shadowBlur = 12
        ctx.fillText(`${multiplierRef.current.toFixed(2)}x`, canvas.width / 2, 100)

        // Show shield status
        if (shieldTimeRef.current > 0) {
          ctx.fillStyle = "#10b981"
          ctx.font = "bold 14px sans-serif"
          ctx.shadowBlur = 0
          ctx.fillText(`PERISAI DARURAT: ${shieldTimeRef.current.toFixed(1)}s`, canvas.width / 2, 150)
        }
      } else if (gameState === "crashed") {
        ctx.fillStyle = "#ef4444"
        ctx.font = "black 56px sans-serif"
        ctx.shadowColor = "rgba(239, 68, 68, 0.6)"
        ctx.shadowBlur = 15
        ctx.fillText("CRASHED!", canvas.width / 2, 100)
        ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
        ctx.font = "bold 16px sans-serif"
        ctx.shadowBlur = 0
        ctx.fillText(`Meledak pada: ${multiplierRef.current.toFixed(2)}x`, canvas.width / 2, 145)
      } else if (gameState === "cashed_out") {
        ctx.fillStyle = "#10b981"
        ctx.font = "black 56px sans-serif"
        ctx.shadowColor = "rgba(16, 185, 129, 0.6)"
        ctx.shadowBlur = 15
        ctx.fillText("CASHED OUT!", canvas.width / 2, 100)
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)"
        ctx.font = "bold 20px sans-serif"
        ctx.shadowBlur = 0
        ctx.fillText(`${multiplierRef.current.toFixed(2)}x`, canvas.width / 2, 145)
      }

      ctx.restore()

      frameId = requestAnimationFrame(draw)
    }

    frameId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frameId)
  }, [gameState, hasRevived])

  return (
    <div className="w-full pb-24 px-2 sm:px-4">
      {/* Header Area */}
      {gameState === "idle" && (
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
                <Zap className="text-amber-500 fill-amber-500 animate-pulse" size={20} />
                Cuan Crash
              </h1>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-bold mt-0.5">Luncurkan roket & lakukan Cash Out tepat waktu!</p>
            </div>
          </div>

          {/* Energy & Audio controls */}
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
              className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 border-none text-slate-650 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
        </div>
      )}

      {/* Main Game Screen */}
      <div className={`w-full max-w-4xl mx-auto text-slate-200 transition-all duration-300 ${gameState !== "idle" ? 'bg-transparent border-none shadow-none p-0' : 'bg-slate-900 border border-white/5 shadow-xl rounded-lg p-4 md:p-4'}`}>
        {gameState === "idle" ? (
          /* Landing Screen */
          <div className="flex flex-col items-center justify-center py-12 text-center select-none">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/20 mb-6">
              <Flame size={40} className="animate-bounce" />
            </div>

            <h2 className="text-lg font-black text-slate-200 uppercase tracking-widest">Cuan Crash</h2>
            <p className="text-xs text-slate-500 max-w-sm font-semibold mt-2.5 leading-relaxed">
              Tarik keuntungan dari kenaikan multiplier roket emas secepat mungkin! Semakin lama roket terbang, semakin besar keuntungan Anda, tetapi jika ia meledak sebelum Anda mengambil cuan, poin Anda hangus!
            </p>

            <div className="grid grid-cols-2 gap-4 max-w-xs w-full mt-8 mb-8">
              <div className="bg-slate-900 border border-white/5 p-3 rounded-lg text-center">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Biaya Energi</span>
                <p className="text-sm font-black text-slate-300 mt-1 flex items-center justify-center gap-1">
                  <Zap size={13} className="text-emerald-500 fill-emerald-500" />
                  {config?.crashEnergyCost ?? 10}
                </p>
              </div>
              <div className="bg-slate-900 border border-white/5 p-3 rounded-lg text-center">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Rasio Reward</span>
                <p className="text-sm font-black text-emerald-400 mt-1 flex items-center justify-center gap-0.5">
                  <Coins size={13} />
                  {formatCurrency(Math.floor(100 / (config?.crashRatio ?? 10)))}/100 skor
                </p>
              </div>
            </div>

            <button
              onClick={handleStartFlight}
              className="px-8 py-3 rounded-lg font-black text-[12px] uppercase tracking-widest transition-all bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/30 active:scale-98 cursor-pointer border-none"
            >
              Luncurkan Roket
            </button>
          </div>
        ) : (
          /* Active Gameplay Engine */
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
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Multiplier</span>
                  <span className={`text-sm font-black transition-colors ${gameState === 'flying' ? 'text-amber-400' : 'text-slate-300'}`}>
                    {(isNaN(multiplier) ? 1.00 : multiplier).toFixed(2)}x
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="bg-emerald-500/100/100/100/100/100/10 border border-white/5 px-4 py-1.5 rounded-lg text-right">
                  <span className="text-[8.5px] font-bold text-emerald-400 uppercase tracking-wider block">Estimasi Skor</span>
                  <span className="text-sm font-black text-emerald-400">
                    {Math.floor((isNaN(multiplier) ? 1.00 : multiplier) * 100)}
                  </span>
                </div>
                <button
                  onClick={() => setAudioEnabled(!audioEnabled)}
                  className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 border-none text-slate-650 flex items-center justify-center cursor-pointer shrink-0"
                >
                  {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
              </div>
            </div>

            {/* Canvas Screen */}
            <div className="w-full border border-slate-250 bg-slate-900 rounded-lg overflow-hidden shadow-inner flex justify-center relative aspect-[4/3]">
              <canvas
                ref={canvasRef}
                width={640}
                height={480}
                className="w-full h-full object-contain block"
              />
            </div>

            {/* Gameplay Control Panel */}
            <div className="w-full flex justify-center mt-6">
              {gameState === "flying" && (
                <button
                  onClick={handleCashOut}
                  className="px-12 py-4 rounded-lg font-black text-[14px] uppercase tracking-widest transition-all bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 hover:shadow-xl active:scale-95 cursor-pointer border-none flex items-center gap-2"
                >
                  <Coins size={18} />
                  AMBIL CUAN
                </button>
              )}

              {(gameState === "crashed" || gameState === "cashed_out") && (
                <button
                  disabled={submittingRef.current}
                  onClick={handleStartFlight}
                  className="px-12 py-4 rounded-lg font-black text-[12px] uppercase tracking-widest transition-all bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20 hover:shadow-lg active:scale-95 cursor-pointer border-none flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play size={16} />
                  Terbang Lagi
                </button>
              )}
            </div>

            <p className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest mt-4 leading-normal text-center max-w-md">
              Petunjuk: Tekan tombol AMBIL CUAN sebelum roket emas meledak secara acak untuk mengamankan poin reward multiplier!
            </p>
          </div>
        )}
      </div>

      {/* Adsterra Revive Modal */}
      {modalType === "revive" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-250 rounded-lg p-4 shadow-2xl text-center flex flex-col items-center">
            
            <div className="w-14 h-14 rounded-full bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-500 mb-4 animate-pulse">
              <Shield size={28} />
            </div>

            <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">Roket Meledak!</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">
              Gunakan Perisai Darurat untuk melanjutkan penerbangan dari multiplier terakhir secara aman selama 3 detik!
            </p>

            <div className="my-5 w-full bg-slate-900 border border-white/5 rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400">Multiplier Terakhir</span>
                <span className="font-black text-slate-300">{(isNaN(multiplier) ? 1.00 : multiplier).toFixed(2)}x</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-white/5 pt-2.5">
                <span className="font-bold text-slate-400">Proteksi Perisai</span>
                <span className="font-black text-emerald-400">3 Detik Aman</span>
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
                  className="w-full py-2.5 rounded-lg font-black text-[12px] uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:shadow-lg cursor-pointer border-none flex items-center justify-center gap-1.5"
                >
                  <Shield size={14} />
                  Aktifkan Perisai Sponsor
                </button>
              )}
              
              <button
                disabled={refillState === "cooldown"}
                onClick={() => { GameAudio.playClick(); setModalType(null); handleSubmitScore(0) }}
                className="w-full py-2.5 rounded-lg font-black text-[10.5px] uppercase tracking-wider bg-slate-700 hover:bg-slate-200 text-slate-300 transition-all cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Tidak, Simpan Poin 0
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {modalType === "gameover" && gameResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-250 rounded-lg p-4 shadow-2xl text-center flex flex-col items-center">
            
            <div className="w-14 h-14 rounded-full bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-500 mb-4 animate-bounce">
              <Trophy size={28} />
            </div>

            <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">Permainan Selesai</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">{gameResult.message}</p>

            <div className="my-5 w-full bg-slate-900 border border-white/5 rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400">Multiplier Cash Out</span>
                <span className="font-black text-slate-300">{(score / 100).toFixed(2)}x</span>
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
                  handleStartFlight()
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
