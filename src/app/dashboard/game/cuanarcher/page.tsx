"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { Target, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Navigation, Zap, Wind } from "lucide-react"

type ModalType = "revive" | "gameover" | "no_energy" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface FlyingArrow {
  x: number; y: number; vx: number; vy: number; angle: number
  active: boolean; trail: Array<{ x: number; y: number }>
}
interface TargetObj {
  id: number; x: number; y: number; vx: number; vy: number; radius: number
  type: "main" | "small"; basePoints: number; active: boolean
}
// Stored relative to the target center so arrows follow moving target
interface StuckArrow { dx: number; dy: number; angle: number; targetId: number }
interface BonusZone {
  x: number; y: number; radius: number
  expiresAt: number; points: number; pulsePhase: number
}
interface WindParticle { x: number; y: number; alpha: number; size: number }

const BX = 60
const BY = 240
const CW = 480
const CH = 480

export default function CuanArcherPage() {
  const router = useRouter()
  const { config, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  // ── UI State ──
  const [isPlaying, setIsPlaying] = useState(false)
  const [scoreUI, setScoreUI] = useState(0)
  const [arrowsLeftUI, setArrowsLeftUI] = useState(10)
  const [streakUI, setStreakUI] = useState(0)
  const [windUI, setWindUI] = useState({ x: 0, y: 0 })
  const [chargeLevelUI, setChargeLevelUI] = useState(0)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const [pendingScore, setPendingScore] = useState(0)
  const [hasRevived, setHasRevived] = useState(false)
  const [refillState, setRefillState] = useState<"idle" | "cooldown">("idle")
  const [cooldownLeft, setCooldownLeft] = useState(0)

  // ── Game Loop Refs ──
  const isPlayingRef = useRef(false)
  const scoreRef = useRef(0)
  const arrowsLeftRef = useRef(10)
  const streakRef = useRef(0)
  const windRef = useRef({ x: 0, y: 0 })
  const hasRevivedRef = useRef(false)
  const arrowsUsedRef = useRef(0)
  const bonusCounterRef = useRef(0)

  // ── Aiming Refs ──
  const mousePosRef = useRef({ x: CW * 0.75, y: CH / 2 })
  const isChargingRef = useRef(false)
  const chargeStartRef = useRef(0)
  const chargeLevelRef = useRef(0)

  // ── Game Object Refs ──
  const flyingArrow = useRef<FlyingArrow>({ x: BX, y: BY, vx: 0, vy: 0, angle: 0, active: false, trail: [] })
  const targetsRef = useRef<TargetObj[]>([])
  const stuckArrows = useRef<StuckArrow[]>([])
  const bonusZone = useRef<BonusZone | null>(null)
  const windParticles = useRef<WindParticle[]>([])

  // ── Canvas & Timers ──
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const cooldownRef = useRef<NodeJS.Timeout | null>(null)
  const submittingRef = useRef(false)
  const resumeGameCallback = useRef<(() => void) | null>(null)

  const gravity = 0.11

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => {
    return () => {
      isPlayingRef.current = false
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      if (cooldownRef.current) clearInterval(cooldownRef.current)
    }
  }, [])

  const generateWind = () => {
    const wx = (Math.random() - 0.5) * 2.8
    const wy = (Math.random() - 0.5) * 1.4
    windRef.current = { x: wx, y: wy }
    setWindUI({ x: wx, y: wy })
  }

  const initParticles = () => {
    windParticles.current = Array.from({ length: 40 }, () => ({
      x: Math.random() * CW, y: Math.random() * CH,
      alpha: Math.random() * 0.35 + 0.08,
      size: Math.random() * 1.8 + 0.4
    }))
  }

  const trySpawnBonus = () => {
    bonusCounterRef.current++
    if (bonusCounterRef.current >= 4 && !bonusZone.current) {
      bonusCounterRef.current = 0
      bonusZone.current = {
        x: 200 + Math.random() * 220,
        y: 50 + Math.random() * 380,
        radius: 22, expiresAt: Date.now() + 3200,
        points: 80, pulsePhase: 0
      }
    }
  }

  const handleSubmitScore = useCallback(async (finalScore: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    isPlayingRef.current = false
    setIsPlaying(false)
    const result = await submitScore("archer", finalScore)
    submittingRef.current = false
    if (result) {
      setGameResult(result); setModalType("gameover"); GameAudio.playWin()
      if (typeof window !== "undefined" && config?.replayAd) {
        localStorage.setItem("game_pending_ad", "true")
      }
    }
  }, [submitScore, config?.replayAd])

  const handleGameOver = useCallback(() => {
    isPlayingRef.current = false
    const fs = scoreRef.current
    setPendingScore(fs)
    if (!hasRevivedRef.current) {
      setModalType("revive")
      resumeGameCallback.current = () => {
        hasRevivedRef.current = true
        setHasRevived(true)
        arrowsLeftRef.current = 5
        setArrowsLeftUI(5)
        setModalType(null)
        isPlayingRef.current = true
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
        requestAnimationFrame(tick)
      }
    } else {
      handleSubmitScore(fs)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleSubmitScore])

  const onArrowDone = useCallback(() => {
    generateWind()
    flyingArrow.current = { x: BX, y: BY, vx: 0, vy: 0, angle: 0, active: false, trail: [] }
    isChargingRef.current = false
    chargeLevelRef.current = 0
    setChargeLevelUI(0)

    const rem = arrowsLeftRef.current - 1
    arrowsLeftRef.current = rem
    setArrowsLeftUI(rem)

    arrowsUsedRef.current++

    // Spawn secondary small target after 3 arrows
    if (arrowsUsedRef.current === 3 && !targetsRef.current.find(t => t.type === "small")) {
      targetsRef.current.push({
        id: 2, x: 370, y: 90, vx: -1.4, vy: 2.1,
        radius: 25, type: "small", basePoints: 40, active: true
      })
    }

    trySpawnBonus()
    if (rem <= 0) handleGameOver()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleGameOver])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tick = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      if (isPlayingRef.current) {
        setTimeout(tick, 50)
      }
      return
    }
    if (!isPlayingRef.current) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Update charge
    if (isChargingRef.current) {
      const c = Math.min(1, (Date.now() - chargeStartRef.current) / 1800)
      chargeLevelRef.current = c
      if (Math.random() < 0.12) setChargeLevelUI(c)
    }

    update()
    draw(ctx)
    animationFrameRef.current = requestAnimationFrame(tick)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = () => {
    const speedMult = 1 + Math.min(2, scoreRef.current / 250)

    // Move targets
    targetsRef.current.forEach(t => {
      if (!t.active) return
      t.y += t.vy * speedMult
      t.x += t.vx * speedMult
      if (t.y - t.radius < 10) { t.y = t.radius + 10; t.vy = Math.abs(t.vy) }
      if (t.y + t.radius > CH - 10) { t.y = CH - t.radius - 10; t.vy = -Math.abs(t.vy) }
      if (t.x - t.radius < 140) { t.x = t.radius + 140; t.vx = Math.abs(t.vx) }
      if (t.x + t.radius > CW - 10) { t.x = CW - t.radius - 10; t.vx = -Math.abs(t.vx) }
    })

    // Bonus zone pulse + expire
    if (bonusZone.current) {
      bonusZone.current.pulsePhase += 0.09
      if (Date.now() > bonusZone.current.expiresAt) bonusZone.current = null
    }

    // Wind particles
    const w = windRef.current
    windParticles.current.forEach(p => {
      p.x += w.x * 0.55
      p.y += w.y * 0.55
      if (p.x < 0) p.x = CW
      if (p.x > CW) p.x = 0
      if (p.y < 0) p.y = CH
      if (p.y > CH) p.y = 0
    })

    // Flying arrow physics
    const a = flyingArrow.current
    if (a.active) {
      a.trail.push({ x: a.x, y: a.y })
      if (a.trail.length > 22) a.trail.shift()
      a.vy += gravity + w.y * 0.04
      a.vx += w.x * 0.04
      a.x += a.vx
      a.y += a.vy
      a.angle = Math.atan2(a.vy, a.vx)

      if (a.x > CW + 30 || a.y > CH + 30 || a.y < -30 || a.x < -30) {
        a.active = false
        streakRef.current = 0
        setStreakUI(0)
        onArrowDone()
        return
      }

      // Hit target check
      for (const t of targetsRef.current) {
        if (!t.active) continue
        const prevX = a.x - a.vx
        // Check if the arrow crossed the vertical line at t.x in this frame (moving left to right)
        if (prevX <= t.x && a.x >= t.x) {
          const dx = a.x - prevX
          const ratio = dx > 0 ? (t.x - prevX) / dx : 0
          const crossedY = (a.y - a.vy) + ratio * a.vy
          const dist = Math.abs(crossedY - t.y)

          if (dist <= t.radius) {
            a.active = false
            GameAudio.playWin()
            // Stick the arrow at the exact centerline crossing point (dx: 0)
            stuckArrows.current.push({ dx: 0, dy: crossedY - t.y, angle: a.angle, targetId: t.id })
            if (stuckArrows.current.length > 6) stuckArrows.current.shift()

            const r = t.radius
            let pts = 0; let label = ""
            if (dist <= r * 0.18) { pts = t.basePoints + 20; label = "BULLSEYE!" }
            else if (dist <= r * 0.40) { pts = t.basePoints; label = "Lingkaran Merah" }
            else if (dist <= r * 0.70) { pts = Math.round(t.basePoints * 0.55); label = "Lingkaran Biru" }
            else { pts = Math.round(t.basePoints * 0.25); label = "Lingkaran Hitam" }

            const newStreak = dist <= r * 0.18 ? streakRef.current + 1 : 0
            streakRef.current = newStreak; setStreakUI(newStreak)
            const multi = newStreak >= 2 ? 2 : 1
            const earned = pts * multi
            scoreRef.current += earned; setScoreUI(scoreRef.current)

            if (t.type === "small") toast.success(`Sasaran Kecil! ${label} +${earned}`)
            else if (multi > 1) toast.success(`${label} + Combo ${newStreak}x! +${earned}`)
            else toast.success(`${label}! +${earned}`)
            onArrowDone()
            return
          }
        }
      }

      // Hit bonus zone
      if (bonusZone.current) {
        const bz = bonusZone.current
        if (Math.hypot(a.x - bz.x, a.y - bz.y) <= bz.radius) {
          a.active = false; GameAudio.playWin()
          scoreRef.current += bz.points; setScoreUI(scoreRef.current)
          bonusZone.current = null
          toast.success(`Zona Bonus! +${bz.points}`)
          onArrowDone(); return
        }
      }
    }
  }

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, CW, CH)

    // ── Background ──
    const bg = ctx.createRadialGradient(CW / 2, CH / 2, 0, CW / 2, CH / 2, CW * 0.75)
    bg.addColorStop(0, "#0d1b2a"); bg.addColorStop(0.55, "#071020"); bg.addColorStop(1, "#030810")
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH)

    // Stars
    ctx.fillStyle = "rgba(255,255,255,0.5)"
    for (let i = 0; i < 60; i++) {
      ctx.beginPath()
      ctx.arc((i * 97 + 13) % CW, (i * 61 + 37) % CH, i % 5 === 0 ? 1.5 : 0.7, 0, Math.PI * 2)
      ctx.fill()
    }

    // ── Wind Particles ──
    windParticles.current.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(147,197,253,${p.alpha})`; ctx.fill()
    })

    // ── Targets ──
    targetsRef.current.forEach(t => {
      if (!t.active) return
      const isMain = t.type === "main"
      const ringDefs = isMain
        ? [
            { r: t.radius, color: "#1a2a3a", shadow: "#0ea5e9" },
            { r: t.radius * 0.76, color: "#1d4ed8", shadow: "#3b82f6" },
            { r: t.radius * 0.52, color: "#dc2626", shadow: "#ef4444" },
            { r: t.radius * 0.28, color: "#fbbf24", shadow: "#f59e0b" },
          ]
        : [
            { r: t.radius, color: "#2d1b4e", shadow: "#a855f7" },
            { r: t.radius * 0.65, color: "#7c3aed", shadow: "#8b5cf6" },
            { r: t.radius * 0.35, color: "#fbbf24", shadow: "#fbbf24" },
          ]

      ctx.save()
      ctx.shadowColor = ringDefs[0].shadow; ctx.shadowBlur = 26
      ctx.beginPath(); ctx.arc(t.x, t.y, t.radius + 5, 0, Math.PI * 2)
      ctx.strokeStyle = `${ringDefs[0].shadow}40`; ctx.lineWidth = 3; ctx.stroke()
      ctx.restore()

      ringDefs.forEach(rd => {
        ctx.save()
        ctx.shadowColor = rd.shadow; ctx.shadowBlur = 10
        ctx.beginPath(); ctx.arc(t.x, t.y, rd.r, 0, Math.PI * 2)
        ctx.fillStyle = rd.color; ctx.fill(); ctx.restore()
      })

      ctx.save()
      ctx.strokeStyle = "rgba(255,255,255,0.07)"; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(t.x - t.radius, t.y); ctx.lineTo(t.x + t.radius, t.y); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(t.x, t.y - t.radius); ctx.lineTo(t.x, t.y + t.radius); ctx.stroke()
      ctx.restore()
    })

    // ── Stuck Arrows (drawn relative to their target so they follow it) ──
    stuckArrows.current.forEach(sa => {
      const tgt = targetsRef.current.find(t => t.id === sa.targetId)
      if (!tgt || !tgt.active) return
      const ax = tgt.x + sa.dx
      const ay = tgt.y + sa.dy
      ctx.save()
      ctx.translate(ax, ay); ctx.rotate(sa.angle); ctx.globalAlpha = 0.75
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2; ctx.lineCap = "round"
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(2, 0); ctx.stroke()
      ctx.fillStyle = "#ef4444"
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-7, -3.5); ctx.lineTo(-7, 3.5); ctx.closePath(); ctx.fill()
      ctx.restore()
    })

    // ── Bonus Zone ──
    if (bonusZone.current) {
      const bz = bonusZone.current
      const remaining = Math.max(0, bz.expiresAt - Date.now()) / 3200
      const pulse = Math.sin(bz.pulsePhase) * 0.3 + 0.7
      ctx.save()
      ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 24 * pulse
      ctx.strokeStyle = `rgba(251,191,36,${remaining * pulse})`; ctx.lineWidth = 2.5
      ctx.beginPath(); ctx.arc(bz.x, bz.y, bz.radius, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = `rgba(251,191,36,${remaining * 0.14 * pulse})`
      ctx.beginPath(); ctx.arc(bz.x, bz.y, bz.radius, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = `rgba(251,191,36,${remaining})`
      ctx.font = "bold 9px monospace"; ctx.textAlign = "center"
      ctx.fillText(`+${bz.points}`, bz.x, bz.y + 3)
      ctx.restore()
    }

    // ── Bow (rotates toward mouse) ──
    const mx = mousePosRef.current.x
    const my = mousePosRef.current.y
    const aimAngle = Math.atan2(my - BY, mx - BX)
    const charge = chargeLevelRef.current
    const pullBack = charge * 28

    ctx.save()
    ctx.translate(BX, BY); ctx.rotate(aimAngle)
    // Bow arc
    ctx.shadowColor = "#10b981"; ctx.shadowBlur = 22
    ctx.strokeStyle = "#10b981"; ctx.lineWidth = 4; ctx.lineCap = "round"
    ctx.beginPath(); ctx.arc(0, 0, 38, -Math.PI / 2.2, Math.PI / 2.2); ctx.stroke()
    // String
    ctx.strokeStyle = `rgba(255,255,255,${0.4 + charge * 0.45})`; ctx.lineWidth = 1.5; ctx.shadowBlur = 0
    ctx.beginPath(); ctx.moveTo(-12, -32); ctx.lineTo(-12 - pullBack, 0); ctx.lineTo(-12, 32); ctx.stroke()
    // Idle arrow in bow
    if (!flyingArrow.current.active) {
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2.5; ctx.lineCap = "round"
      ctx.beginPath(); ctx.moveTo(-12 - pullBack - 18, 0); ctx.lineTo(-12 - pullBack + 6, 0); ctx.stroke()
      ctx.fillStyle = "#ef4444"
      ctx.beginPath(); ctx.moveTo(-12 - pullBack + 6, 0); ctx.lineTo(-12 - pullBack - 4, -4); ctx.lineTo(-12 - pullBack - 4, 4); ctx.closePath(); ctx.fill()
      ctx.fillStyle = "#10b981"
      ctx.fillRect(-12 - pullBack - 20, -3.5, 6, 2.5); ctx.fillRect(-12 - pullBack - 20, 1, 6, 2.5)
    }
    ctx.restore()

    // ── Aim Guide (parabolic dots) ──
    if (isChargingRef.current && !flyingArrow.current.active && charge > 0.05) {
      const power = charge * 13
      const vx0 = Math.cos(aimAngle) * power
      const vy0 = Math.sin(aimAngle) * power
      const w = windRef.current
      ctx.save()
      for (let t = 1; t <= 24; t++) {
        const px = BX + vx0 * t + w.x * 0.04 * t * t * 0.5
        const py = BY + vy0 * t + 0.5 * gravity * t * t + w.y * 0.04 * t * t * 0.5
        const alpha = (1 - t / 24) * 0.7
        const r = Math.max(0.5, 2.8 - t * 0.1)
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(16,185,129,${alpha})`; ctx.fill()
      }
      ctx.restore()
    }

    // ── Power Ring ──
    if (isChargingRef.current) {
      const col = charge > 0.8 ? "#ef4444" : charge > 0.5 ? "#f59e0b" : "#10b981"
      ctx.save()
      ctx.translate(BX, BY)
      ctx.beginPath(); ctx.arc(0, 0, 55, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2, false)
      ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 5; ctx.stroke()
      ctx.beginPath(); ctx.arc(0, 0, 55, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2, false)
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.stroke()
      ctx.fillStyle = col; ctx.font = "bold 10px monospace"; ctx.textAlign = "center"; ctx.shadowBlur = 0
      ctx.fillText(`${Math.round(charge * 100)}%`, 0, 4)
      ctx.restore()
    }

    // ── Flying Arrow ──
    const a = flyingArrow.current
    if (a.active) {
      ctx.save()
      for (let i = 0; i < a.trail.length; i++) {
        const tr = a.trail[i]
        ctx.beginPath(); ctx.arc(tr.x, tr.y, 2, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(16,185,129,${(i / a.trail.length) * 0.5})`; ctx.fill()
      }
      ctx.restore()
      ctx.save()
      ctx.translate(a.x, a.y); ctx.rotate(a.angle)
      ctx.shadowColor = "#ffffff"; ctx.shadowBlur = 7
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2.5; ctx.lineCap = "round"
      ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(2, 0); ctx.stroke()
      ctx.fillStyle = "#ef4444"; ctx.shadowColor = "#ef4444"; ctx.shadowBlur = 12
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-7, -4); ctx.lineTo(-7, 4); ctx.closePath(); ctx.fill()
      ctx.fillStyle = "#10b981"; ctx.shadowBlur = 0
      ctx.fillRect(-26, -3.5, 7, 2.5); ctx.fillRect(-26, 1, 7, 2.5)
      ctx.restore()
    }
  }

  // ── Input ──
  const getPos = (clientX: number, clientY: number, el: HTMLCanvasElement) => {
    const rect = el.getBoundingClientRect()
    return { x: (clientX - rect.left) * (CW / rect.width), y: (clientY - rect.top) * (CH / rect.height) }
  }

  const startCharge = (x: number, y: number) => {
    if (!isPlayingRef.current || flyingArrow.current.active) return
    mousePosRef.current = { x, y }
    isChargingRef.current = true
    chargeStartRef.current = Date.now()
    chargeLevelRef.current = 0
    setChargeLevelUI(0)
  }

  const updateAim = (x: number, y: number) => {
    mousePosRef.current = { x, y }
  }

  const releaseShot = () => {
    if (!isChargingRef.current) return
    const charge = chargeLevelRef.current
    isChargingRef.current = false
    if (charge < 0.06) { chargeLevelRef.current = 0; setChargeLevelUI(0); return }
    const angle = Math.atan2(mousePosRef.current.y - BY, mousePosRef.current.x - BX)
    const power = charge * 13
    flyingArrow.current = { x: BX, y: BY, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power, angle, active: true, trail: [] }
    chargeLevelRef.current = 0; setChargeLevelUI(0)
    GameAudio.playClick()
  }

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const p = getPos(e.clientX, e.clientY, e.currentTarget); startCharge(p.x, p.y)
  }
  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const p = getPos(e.clientX, e.clientY, e.currentTarget); updateAim(p.x, p.y)
  }
  const onMouseUp = () => releaseShot()

  const onTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const p = getPos(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget); startCharge(p.x, p.y)
  }
  const onTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const p = getPos(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget); updateAim(p.x, p.y)
  }
  const onTouchEnd = () => releaseShot()

  const initGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.archerEnergyCost ?? 10
    if (localEnergy < cost) {
      setModalType("no_energy")
      return
    }
    setLocalEnergy(prev => prev - cost)

    scoreRef.current = 0; arrowsLeftRef.current = 10; streakRef.current = 0
    hasRevivedRef.current = false; arrowsUsedRef.current = 0; bonusCounterRef.current = 0
    isChargingRef.current = false; chargeLevelRef.current = 0
    stuckArrows.current = []; bonusZone.current = null
    flyingArrow.current = { x: BX, y: BY, vx: 0, vy: 0, angle: 0, active: false, trail: [] }
    mousePosRef.current = { x: CW * 0.75, y: CH / 2 }
    targetsRef.current = [{ id: 1, x: 400, y: 240, vx: 0, vy: 1.6, radius: 45, type: "main", basePoints: 50, active: true }]

    setScoreUI(0); setArrowsLeftUI(10); setStreakUI(0); setChargeLevelUI(0)
    setHasRevived(false); setModalType(null); setGameResult(null)
    generateWind(); initParticles(); GameAudio.playClick()

    isPlayingRef.current = true; setIsPlaying(true)
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
    setTimeout(() => requestAnimationFrame(tick), 80)
  }

  const stopGame = useCallback(() => {
    isPlayingRef.current = false; setIsPlaying(false); setModalType(null)
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
  }, [])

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
          clearInterval(cooldownRef.current!); setRefillState("idle")
          if (resumeGameCallback.current) resumeGameCallback.current()
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const windSpeed = Math.hypot(windUI.x, windUI.y).toFixed(1)
  const windAngle = Math.atan2(windUI.y, windUI.x)
  const chargeColor = chargeLevelUI > 0.8 ? "text-red-400" : chargeLevelUI > 0.5 ? "text-amber-400" : "text-emerald-400"

  return (
    <div className="w-full max-w-4xl mx-auto pb-8 select-none">
      {/* ── Header ── */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-950 via-emerald-950/50 to-slate-950 border border-emerald-500/20 rounded-lg px-4 py-3 sm:px-5 sm:py-3.5 text-white shadow-2xl mb-5 flex items-center justify-between gap-2 sm:gap-4">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.1),transparent_60%)] pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button onClick={() => { stopGame(); router.push("/dashboard/game") }}
            className="p-2 rounded-lg bg-slate-900/80 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer border border-slate-700/40 shrink-0">
            <ArrowLeft size={15} />
          </button>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-black flex items-center gap-2 uppercase tracking-wider truncate">
              <Target size={15} className="text-emerald-400 shrink-0" /> Cuan Archer
            </h1>
            <p className="text-[8px] sm:text-[9px] text-emerald-400/60 font-medium truncate">Arahkan cursor · Tahan untuk charge · Lepas untuk tembak</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="bg-slate-900/80 border border-slate-700/40 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg flex items-center gap-1 sm:gap-1.5 shrink-0 whitespace-nowrap">
            <BatteryCharging size={12} className="text-emerald-400 shrink-0" />
            <span className="text-xs font-bold tabular-nums leading-none">{localEnergy}</span>
            <span className="text-[9px] sm:text-[10px] text-emerald-400 leading-none">/ {config?.energyMax}</span>
          </div>
          <button onClick={() => setAudioEnabled(!audioEnabled)}
            className="p-2 rounded-lg bg-slate-900/80 text-emerald-400 hover:bg-slate-700 transition-colors cursor-pointer shrink-0">
            {audioEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>
        </div>
      </div>

      {/* ── Game Area ── */}
      <div className="relative bg-slate-950 border border-slate-800/60 rounded-lg overflow-hidden shadow-2xl min-h-[520px] flex flex-col">

        {/* ── Lobby ── */}
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center py-16 px-6 gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-xl shadow-emerald-500/30">
                <Target size={42} className="text-slate-200" />
              </div>
              <div className="absolute -inset-2 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 blur-xl pointer-events-none" />
            </div>
            <div className="text-center max-w-sm">
              <h2 className="text-xl font-black text-white mb-2">Cuan Archer</h2>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Arahkan cursor ke target, tahan klik untuk mengisi daya, lepas untuk menembak. Perhatikan angin! Target makin cepat seiring skor naik.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
              {[
                { label: "Biaya Energi", val: `${config?.archerEnergyCost ?? 10} energi` },
                { label: "Total Panah", val: "10 panah" },
                { label: "Maks Skor", val: "70/panah" },
                { label: "Bonus Zona", val: "Setiap 4 panah" },
              ].map(item => (
                <div key={item.label} className="bg-slate-900 border border-white/5 rounded-lg p-3 text-center">
                  <p className="text-[8px] text-emerald-650 font-extrabold uppercase tracking-wider">{item.label}</p>
                  <p className="text-xs font-black text-slate-200 mt-1">{item.val}</p>
                </div>
              ))}
            </div>
            <button onClick={initGame}
              className="px-10 py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 shadow-lg shadow-emerald-500/20 cursor-pointer text-sm uppercase tracking-wider">
              Mulai Main
            </button>
          </div>
        )}

        {/* ── Gameplay ── */}
        {isPlaying && (
          <div className="flex flex-col items-center gap-3 p-4">
            {/* HUD */}
            <div className="flex items-center justify-between w-full max-w-2xl gap-2">
              <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-1.5">
                <Target size={12} className="text-emerald-400" />
                <span className="text-sm font-black text-white tabular-nums">{arrowsLeftUI}</span>
                <span className="text-[9px] text-slate-500">panah</span>
              </div>

              <div className="flex items-center gap-1.5 bg-sky-950/60 border border-sky-500/20 rounded-lg px-3 py-1.5">
                <Wind size={11} className="text-sky-400" />
                <Navigation size={10} className="text-sky-300" style={{ transform: `rotate(${windAngle}rad)` }} />
                <span className="text-[11px] font-bold text-sky-300">{windSpeed} m/s</span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-1.5">
                <Trophy size={12} className="text-amber-400" />
                <span className="text-sm font-black text-white tabular-nums">{scoreUI}</span>
              </div>
            </div>

            {/* Charge + Streak bar */}
            <div className="flex items-center gap-3 w-full max-w-2xl">
              {chargeLevelUI > 0 && (
                <div className="flex-1 flex items-center gap-2">
                  <span className={`text-[9px] font-black uppercase tracking-wider ${chargeColor}`}>Daya</span>
                  <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${chargeLevelUI > 0.8 ? "bg-red-500/100/100/100/100/100/100" : chargeLevelUI > 0.5 ? "bg-amber-400" : "bg-emerald-400"}`}
                      style={{ width: `${chargeLevelUI * 100}%` }}
                    />
                  </div>
                  <span className={`text-[9px] font-black tabular-nums w-8 text-right ${chargeColor}`}>{Math.round(chargeLevelUI * 100)}%</span>
                </div>
              )}
              {streakUI >= 2 && (
                <div className="flex items-center gap-1 bg-gradient-to-r from-orange-600/30 to-red-600/30 border border-orange-500/30 rounded-full px-3 py-0.5 animate-pulse">
                  <Zap size={10} className="text-orange-400" />
                  <span className="text-[9px] font-black text-orange-300">COMBO {streakUI}x</span>
                </div>
              )}
            </div>

            {/* Canvas */}
            <canvas
              ref={canvasRef}
              width={CW} height={CH}
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              onMouseLeave={onMouseUp}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              className="rounded-lg w-full max-w-2xl aspect-square cursor-crosshair touch-none border border-emerald-800/20 shadow-2xl shadow-black/60"
            />
            <p className="text-[9px] text-slate-600 font-medium">Arahkan ke target · Tahan klik untuk charge · Lepas untuk tembak</p>
          </div>
        )}

        {/* ── Modal: Panah Habis ── */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-10 backdrop-blur-sm">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-7 text-center max-w-xs w-full shadow-2xl">
              <div className="w-14 h-14 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <Target size={28} className="text-emerald-400" />
              </div>
              <h3 className="text-base font-black text-white mb-1">Panah Habis!</h3>
              <p className="text-[11px] text-slate-400 mb-1">Skor kamu: <span className="text-emerald-400 font-bold text-sm">{pendingScore}</span></p>
              <p className="text-[10px] text-slate-500 mb-5">Tonton 1 iklan untuk mendapat <span className="text-emerald-400 font-bold">+5 Panah</span> gratis!</p>
              {refillState === "idle" && (
                <>
                  <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-sm mb-2.5 cursor-pointer hover:opacity-90">Lanjut +5 Panah</button>
                  <button onClick={() => handleSubmitScore(pendingScore)} className="w-full py-2 text-[11px] text-slate-400 cursor-pointer hover:text-slate-300">Selesai dan Simpan Skor</button>
                </>
              )}
              {refillState === "cooldown" && <div className="text-3xl font-black text-emerald-400 my-2">{cooldownLeft}s</div>}
            </div>
          </div>
        )}

        {/* ── Modal: Hasil ── */}
        {modalType === "gameover" && gameResult && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-10 backdrop-blur-sm">
            <div className="bg-slate-900 border border-amber-500/25 rounded-lg p-7 text-center max-w-xs w-full shadow-2xl">
              <Trophy size={44} className="text-amber-400 mx-auto mb-3" />
              <h3 className="text-base font-black text-white mb-1">Hasil Permainan</h3>
              <p className="text-[10px] text-slate-400 mb-5 leading-relaxed">{gameResult.message}</p>
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-slate-900/80 rounded-lg p-3">
                  <p className="text-[8px] text-slate-500 uppercase tracking-wider mb-1">Skor Akhir</p>
                  <p className="text-xl font-black text-white">{gameResult.score}</p>
                </div>
                <div className="bg-slate-900/80 rounded-lg p-3">
                  <p className="text-[8px] text-slate-500 uppercase tracking-wider mb-1">Hadiah</p>
                  <p className="text-sm font-black text-amber-400">{formatCurrency(gameResult.reward)}</p>
                </div>
              </div>
              <button onClick={() => {
                  if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
                    if (config?.adUrl) { window.open(config.adUrl, "_blank") }
                    localStorage.removeItem("game_pending_ad")
                  }
                  setModalType(null); setIsPlaying(false)
                }}
                className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-sm mb-2 cursor-pointer hover:opacity-90">
                Main Lagi
              </button>
              <button onClick={() => router.push("/dashboard/game")}
                className="w-full py-2 text-[11px] text-slate-400 cursor-pointer hover:text-slate-300">
                Kembali ke Hub
              </button>
            </div>
          </div>
        )}

        {/* ── Modal: Energi Habis ── */}
        {modalType === "no_energy" && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-10 backdrop-blur-sm">
            <div className="bg-slate-900 border border-emerald-500/30 rounded-lg p-7 text-center max-w-xs w-full shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="absolute -top-10 -left-10 w-24 h-24 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-2xl pointer-events-none" />
              <div className="w-14 h-14 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <Zap size={28} className="text-emerald-400" />
              </div>
              <h3 className="text-base font-black text-white mb-2 uppercase tracking-wide">Energi Habis!</h3>
              <p className="text-[11px] text-slate-400 mb-6 leading-relaxed">
                Kamu membutuhkan minimal <span className="text-emerald-400 font-extrabold">{config?.archerEnergyCost ?? 10} energi</span> untuk bermain Cuan Archer.
              </p>
              <button
                onClick={() => router.push("/dashboard/game/refill")}
                className="w-full py-3 bg-gradient-to-r from-emerald-400 to-emerald-600 text-white font-black rounded-lg text-xs uppercase tracking-wider mb-2.5 cursor-pointer hover:opacity-95 shadow-md shadow-emerald-500/20"
              >
                Isi Energi Sekarang
              </button>
              <button
                onClick={() => setModalType(null)}
                className="w-full py-2 text-[10px] text-slate-500 cursor-pointer hover:text-slate-400"
              >
                Kembali
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
