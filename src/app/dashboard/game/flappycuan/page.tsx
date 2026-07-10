"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { Sparkles, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

export default function FlappyCuanPage() {
  const router = useRouter()
  const { config, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, isMobileDevice, submitScore, startGameSession } = useGameContext()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameLoopRef = useRef<number | null>(null)
  const resumeGameCallback = useRef<(() => void) | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentScore, setCurrentScore] = useState(0)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const [pendingScore, setPendingScore] = useState(0)
  const [hasRevived, setHasRevived] = useState(false)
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
    const result = await submitScore("flappy", score)
    submittingRef.current = false
    if (result) {
      setGameResult(result); setModalType("gameover"); GameAudio.playWin()
      if (typeof window !== "undefined" && config?.replayAd) {
        localStorage.setItem("game_pending_ad", "true")
      }
    }
    setIsPlaying(false)
  }, [submitScore, config?.replayAd])

  const initGame = useCallback((startingScore = 0, isRevived = false) => {
    const canvas = canvasRef.current
    if (!canvas) { setTimeout(() => initGame(startingScore, isRevived), 50); return }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = Math.min(window.innerWidth - 32, 600)
    canvas.height = 500

    let score = startingScore
    let gameOver = false

    // Bird
    const bird = { x: 80, y: canvas.height / 2, vy: 0, r: 14, gravity: 0.45, flapForce: -8 }

    // Pipes
    let pipes: Array<{ x: number; gapY: number; gapH: number; passed: boolean }> = []
    const pipeW = 50
    const pipeSpeed = 2.5
    let frameCount = 0
    const pipeSpawnRate = 90 // frames

    // Stars background
    const stars = Array.from({ length: 15 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height * 0.7,
      size: Math.random() * 1.5 + 0.5, speed: Math.random() * 0.3 + 0.1
    }))

    const flap = () => { if (!gameOver) { bird.vy = bird.flapForce; GameAudio.playFlap() } }

    const onKeyDown = (e: KeyboardEvent) => { if (e.code === "Space" || e.key === "ArrowUp") { flap(); e.preventDefault() } }
    const onPointerDown = (e: PointerEvent) => { e.preventDefault(); flap() }
    window.addEventListener("keydown", onKeyDown)
    canvas.addEventListener("pointerdown", onPointerDown)
    ;(window as any).flappyFlap = flap

    const endGame = (crashed: boolean) => {
      gameOver = true
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
      window.removeEventListener("keydown", onKeyDown)
      canvas.removeEventListener("pointerdown", onPointerDown)
      delete (window as any).flappyFlap
      if (crashed && !isRevived && !hasRevived) {
        setPendingScore(score); setModalType("revive")
        resumeGameCallback.current = () => { setHasRevived(true); setModalType(null); setTimeout(() => initGame(score, true), 100) }
      } else { handleSubmitScore(score) }
    }

    const draw = () => {
      if (gameOver) return
      frameCount++

      // Physics
      bird.vy += bird.gravity
      bird.y += bird.vy

      // Spawn pipes
      if (frameCount % pipeSpawnRate === 0) {
        const gapH = 140
        const gapY = Math.random() * (canvas.height - gapH - 120) + 60
        pipes.push({ x: canvas.width, gapY, gapH, passed: false })
      }

      // Move pipes
      pipes.forEach(p => p.x -= pipeSpeed)
      pipes = pipes.filter(p => p.x > -pipeW - 10)

      // Score
      pipes.forEach(p => {
        if (!p.passed && p.x + pipeW < bird.x) { p.passed = true; score++; GameAudio.playTick() }
      })

      // Collision check
      const inBirdsCircle = (px: number, py: number, pw: number, ph: number) =>
        bird.x + bird.r > px && bird.x - bird.r < px + pw && bird.y + bird.r > py && bird.y - bird.r < py + ph

      for (const p of pipes) {
        if (inBirdsCircle(p.x, 0, pipeW, p.gapY) || inBirdsCircle(p.x, p.gapY + p.gapH, pipeW, canvas.height)) {
          GameAudio.playExplode(); endGame(true); return
        }
      }
      if (bird.y + bird.r >= canvas.height - 30 || bird.y - bird.r <= 0) { GameAudio.playExplode(); endGame(true); return }

      // Draw background
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height)
      bg.addColorStop(0, "#020617"); bg.addColorStop(0.7, "#0f172a"); bg.addColorStop(1, "#020617")
      ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Stars
      ctx.fillStyle = "rgba(16,185,129,0.4)"
      stars.forEach(s => { s.y += s.speed; if (s.y > canvas.height * 0.75) s.y = 0; ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI*2); ctx.fill() })

      // Ground
      ctx.fillStyle = "#064e3b"; ctx.fillRect(0, canvas.height - 30, canvas.width, 30)
      ctx.fillStyle = "rgba(16,185,129,0.3)"; ctx.fillRect(0, canvas.height - 32, canvas.width, 3)

      // Pipes
      pipes.forEach(p => {
        // Top pipe
        const topGrad = ctx.createLinearGradient(p.x, 0, p.x + pipeW, 0)
        topGrad.addColorStop(0, "#059669"); topGrad.addColorStop(1, "#047857")
        ctx.fillStyle = topGrad; ctx.shadowBlur = 4; ctx.shadowColor = "#10b981"
        ctx.fillRect(p.x, 0, pipeW, p.gapY)
        ctx.fillRect(p.x - 4, p.gapY - 20, pipeW + 8, 20) // cap
        // Bottom pipe
        ctx.fillRect(p.x, p.gapY + p.gapH, pipeW, canvas.height - p.gapY - p.gapH)
        ctx.fillRect(p.x - 4, p.gapY + p.gapH, pipeW + 8, 20) // cap
        ctx.shadowBlur = 0
      })

      // Bird body
      ctx.save(); ctx.translate(bird.x, bird.y)
      const angle = Math.min(Math.PI/4, Math.max(-Math.PI/4, bird.vy * 0.07))
      ctx.rotate(angle)
      const birdGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, bird.r)
      birdGrad.addColorStop(0, "#fde047"); birdGrad.addColorStop(1, "#f59e0b")
      ctx.fillStyle = birdGrad; ctx.shadowBlur = 10; ctx.shadowColor = "#fbbf24"
      ctx.beginPath(); ctx.arc(0, 0, bird.r, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 0
      // Eye
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(5, -4, 4, 0, Math.PI*2); ctx.fill()
      ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(6, -4, 2.5, 0, Math.PI*2); ctx.fill()
      // Beak
      ctx.fillStyle = "#ef4444"
      ctx.beginPath(); ctx.moveTo(bird.r - 2, 0); ctx.lineTo(bird.r + 7, -3); ctx.lineTo(bird.r + 7, 3); ctx.closePath(); ctx.fill()
      ctx.restore()

      // HUD
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px sans-serif"
      ctx.textAlign = "left"; ctx.fillText(`SKOR: ${score}`, 16, 26)
      ctx.textAlign = "center"; ctx.fillText("FLAPPY CUAN", canvas.width/2, 26)

      setCurrentScore(score)
      gameLoopRef.current = requestAnimationFrame(draw)
    }
    gameLoopRef.current = requestAnimationFrame(draw)
  }, [hasRevived, handleSubmitScore])

  const startGame = async () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.flappyEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    
    const token = await startGameSession("flappy")
    if (!token) return

    setLocalEnergy(prev => prev - cost)
    setCurrentScore(0); setHasRevived(false); setModalType(null); setGameResult(null)
    setIsPlaying(true); GameAudio.playClick()
    setTimeout(() => initGame(0, false), 100)
  }

  const triggerRevive = async () => {
    if (!config) return
    setCooldownLeft(10)
    window.open(config.adUrl, "_blank")
    toast.success("Sponsor dibuka. Tunggu hitung mundur!")
    if (cooldownRef.current) clearInterval(cooldownRef.current)
    cooldownRef.current = setInterval(() => {
      GameAudio.playTick()
      setCooldownLeft(prev => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current!)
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
          <button onClick={() => { if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current); router.push("/dashboard/game") }} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 transition-colors cursor-pointer shrink-0"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Sparkles size={18} className="text-emerald-400 shrink-0" /> Flappy Cuan</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Tap untuk terbang, hindari pipa!</p>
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

      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center min-h-[500px] relative overflow-hidden">
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-16 gap-4">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center shadow-lg shadow-sky-500/30">
              <Sparkles size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Flappy Cuan</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Tap layar atau tekan SPASI untuk mengepakkan sayap. Hindari pipa hijau!</p>
            </div>
            
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.flappyEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>

            <button onClick={startGame} disabled={localEnergy < (config?.flappyEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-sky-500 to-sky-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">Mulai Main</button>
          </div>
        )}
        {isPlaying && (
          <div className="flex flex-col items-center gap-3 w-full">
            <p className="text-[12px] text-emerald-400 font-bold">Skor: {currentScore}</p>
            <canvas ref={canvasRef} className="rounded-lg w-full max-w-2xl" style={{ touchAction: "none" }} />
            {isMobileDevice && (
              <button onClick={() => (window as any).flappyFlap?.()} className="w-full max-w-2xl py-4 bg-slate-900 text-white font-black rounded-lg border border-emerald-700/30 cursor-pointer text-xl active:bg-emerald-800">TAP untuk Flap</button>
            )}
          </div>
        )}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-lg font-black text-white mb-2">Jatuh!</h3>
              <p className="text-[12px] text-slate-400 mb-5">Skor: <span className="text-emerald-400 font-bold">{pendingScore}</span>. Tonton iklan untuk lanjut!</p>
              {cooldownLeft > 0 ? <p className="text-2xl font-black text-emerald-450">{cooldownLeft}s</p> : (
                <>
                  <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-sky-500 to-sky-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Tonton & Lanjut</button>
                  <button onClick={() => handleSubmitScore(pendingScore)} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">Selesai</button>
                </>
              )}
            </div>
          </div>
        )}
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
                }} className="w-full py-2.5 bg-gradient-to-r from-sky-500 to-sky-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Main Lagi</button>
              <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">← Hub</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
