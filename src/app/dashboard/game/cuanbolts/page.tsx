"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Sparkles, Coins, Zap, RotateCcw, Gamepad2, Settings, Timer } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface PegHole {
  id: string
  row: number
  col: number
  x: number
  y: number
}

interface Bolt {
  id: string
  holeId: string
}

interface Plate {
  id: string
  name: string
  holeIds: string[]
  color: string
  // Falling physics
  isFalling: boolean
  x: number
  y: number
  rotation: number
  vx: number
  vy: number
  vRot: number
}

const GRID_ROWS = 5
const GRID_COLS = 5
const HOLE_SPACING = 80
const START_X = 160
const START_Y = 120

export default function CuanBoltsPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  const [isPlaying, setIsPlaying] = useState(false)
  const [levelIndex, setLevelIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(45)
  const [selectedBoltId, setSelectedBoltId] = useState<string | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  
  // Revive and Adsterra states
  const [hasRevived, setHasRevived] = useState(false)
  const [cooldownLeft, setCooldownLeft] = useState(0)
  const [refillState, setRefillState] = useState<"idle" | "cooldown">("idle")
  const cooldownRef = useRef<NodeJS.Timeout | null>(null)
  
  // Game states in useRef to avoid high-frequency canvas loops calling React re-renders
  const boltsRef = useRef<Bolt[]>([])
  const platesRef = useRef<Plate[]>([])
  const blockedHolesRef = useRef<string[]>([])
  
  interface FloatingText {
    text: string
    x: number
    y: number
    color: string
    alpha: number
    vy: number
  }
  const floatingTextsRef = useRef<FloatingText[]>([])

  // Modals & results
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const submittingRef = useRef(false)

  // Sync audio enabled setting
  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])

  // Stop animations on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
    }
  }, [])

  // Create PegHoles mapping
  const pegHoles: PegHole[] = []
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      pegHoles.push({
        id: `${r}_${c}`,
        row: r,
        col: c,
        x: START_X + c * HOLE_SPACING,
        y: START_Y + r * HOLE_SPACING
      })
    }
  }

  const addFloatingText = (text: string, x: number, y: number, color: string) => {
    floatingTextsRef.current.push({
      text,
      x,
      y,
      color,
      alpha: 1.0,
      vy: -1.5
    })
  }

  // Generate completely randomized solvable level
  const generateRandomLevel = (lvlNum: number) => {
    // Level determines number of plates: starting from 2, increasing up to 5 max
    const plateCount = Math.min(2 + Math.floor(lvlNum / 2), 5)
    setSelectedBoltId(null)
    floatingTextsRef.current = []

    const newPlates: Plate[] = []
    const newBolts: Bolt[] = []
    let boltCounter = 1

    const colors = ["#e53e3e", "#3182ce", "#38a169", "#dd6b20", "#805ad5", "#319795", "#d69e2e"]

    // Generate randomized plates
    for (let i = 0; i < plateCount; i++) {
      const length = Math.random() < 0.6 ? 2 : 3
      const isHorizontal = Math.random() < 0.5
      
      let r = 0, c = 0
      if (isHorizontal) {
        r = Math.floor(Math.random() * GRID_ROWS)
        c = Math.floor(Math.random() * (GRID_COLS - length + 1))
      } else {
        r = Math.floor(Math.random() * (GRID_ROWS - length + 1))
        c = Math.floor(Math.random() * GRID_COLS)
      }

      const holeIds: string[] = []
      for (let k = 0; k < length; k++) {
        const hId = isHorizontal ? `${r}_${c + k}` : `${r + k}_${c}`
        holeIds.push(hId)
      }

      // Calculate anchor coordinates
      let sumX = 0, sumY = 0
      holeIds.forEach(hId => {
        const hole = pegHoles.find(h => h.id === hId)
        if (hole) {
          sumX += hole.x
          sumY += hole.y
        }
      })
      const anchorX = sumX / length
      const anchorY = sumY / length

      newPlates.push({
        id: `p_${i}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: `Plat ${i + 1}`,
        holeIds,
        color: colors[i % colors.length],
        isFalling: false,
        x: anchorX,
        y: anchorY,
        rotation: 0,
        vx: 0,
        vy: 0,
        vRot: 0
      })

      // Add a bolt for this plate
      const randomHoleForBolt = holeIds[Math.floor(Math.random() * length)]
      if (!newBolts.some(b => b.holeId === randomHoleForBolt)) {
        newBolts.push({
          id: `b_${boltCounter++}`,
          holeId: randomHoleForBolt
        })
      }
    }

    // Force plates to start attached: if any plate doesn't have any bolts, add one!
    newPlates.forEach(plate => {
      const hasBolt = plate.holeIds.some(hId => newBolts.some(b => b.holeId === hId))
      if (!hasBolt) {
        newBolts.push({
          id: `b_${boltCounter++}`,
          holeId: plate.holeIds[Math.floor(Math.random() * plate.holeIds.length)]
        })
      }
    })

    // Randomize blocked/broken holes (avoiding holes with bolts)
    const availableHoleIds = pegHoles
      .map(h => h.id)
      .filter(hId => !newBolts.some(b => b.holeId === hId))
    
    // Level determines number of blocked holes (0 on level 1, up to 3 max on level 4+)
    const blockedCount = Math.min(Math.floor(lvlNum / 2), 3)
    const newBlockedHoles: string[] = []
    
    for (let b = 0; b < blockedCount; b++) {
      if (availableHoleIds.length === 0) break
      const randIdx = Math.floor(Math.random() * availableHoleIds.length)
      const chosenId = availableHoleIds.splice(randIdx, 1)[0]
      newBlockedHoles.push(chosenId)
    }

    boltsRef.current = newBolts
    platesRef.current = newPlates
    blockedHolesRef.current = newBlockedHoles
  }

  // Load level
  const loadLevel = (idx: number) => {
    generateRandomLevel(idx)
  }

  // Submit score API call
  const handleSubmitScore = useCallback(async (finalScore: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    try {
      const result = await submitScore("bolts", finalScore)
      if (result) {
        setGameResult(result)
        setModalType("gameover")
        GameAudio.playWin()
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
    const cost = config?.boltsEnergyCost ?? 10
    if (localEnergy < cost) {
      toast.error(`Butuh minimal ${cost} energi!`)
      return
    }
    setLocalEnergy(prev => prev - cost)
    setIsPlaying(true)
    setScore(0)
    setLevelIndex(0)
    setTimeLeft(45)
    setHasRevived(false)
    setRefillState("idle")
    setModalType(null)
    setGameResult(null)
    loadLevel(0)
    GameAudio.playClick()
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
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current)
          setRefillState("idle")
          setHasRevived(true)
          setTimeLeft(15) // Give 15 seconds
          setModalType(null)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  // Live Timer Countdown Effect
  useEffect(() => {
    if (!isPlaying || modalType || isTransitioning) return

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          if (!hasRevived) {
            setModalType("revive")
          } else {
            toast.error("Waktu habis!")
            handleSubmitScore(score)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isPlaying, modalType, score, handleSubmitScore, isTransitioning, hasRevived])

  // Canvas Click/Touch logic
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isPlaying || modalType || timeLeft <= 0 || isTransitioning) return
    
    const canvas = canvasRef.current
    if (!canvas) return
    
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    
    const clickX = (e.clientX - rect.left) * scaleX
    const clickY = (e.clientY - rect.top) * scaleY

    // 1. Check if user clicked on any peg hole
    const clickedHole = pegHoles.find(hole => {
      const dist = Math.hypot(hole.x - clickX, hole.y - clickY)
      return dist <= 25
    })

    if (!clickedHole) return

    // Check if the hole is blocked
    if (blockedHolesRef.current.includes(clickedHole.id)) {
      toast.error("Lubang ini rusak/tersumbat!")
      return
    }

    // 2. Check if this hole has a bolt
    const boltInHole = boltsRef.current.find(b => b.holeId === clickedHole.id)

    if (boltInHole) {
      setSelectedBoltId(boltInHole.id)
      GameAudio.playClick()
    } else if (selectedBoltId) {
      const selectedBolt = boltsRef.current.find(b => b.id === selectedBoltId)
      if (!selectedBolt) return

      // Move bolt
      boltsRef.current = boltsRef.current.map(b => 
        b.id === selectedBoltId ? { ...b, holeId: clickedHole.id } : b
      )
      setSelectedBoltId(null)
      GameAudio.playCardFlip()

      // Check which plates fall off
      const updatedPlates = platesRef.current.map(plate => {
        if (plate.isFalling) return plate
        
        const isScrewed = plate.holeIds.some(hId => 
          boltsRef.current.some(b => b.holeId === hId)
        )

        if (!isScrewed) {
          return {
            ...plate,
            isFalling: true,
            vx: (Math.random() - 0.5) * 4,
            vy: -2,
            vRot: (Math.random() - 0.5) * 0.1
          }
        }
        return plate
      })

      // Calculate score for plates that just started falling
      let newlyFallenCount = 0
      updatedPlates.forEach((p, idx) => {
        if (p.isFalling && !platesRef.current[idx].isFalling) {
          newlyFallenCount++
          addFloatingText("+100", p.x, p.y, "#10b981")
        }
      })

      let nextScore = score
      if (newlyFallenCount > 0) {
        nextScore = score + (newlyFallenCount * 100)
        setScore(nextScore)
        GameAudio.playExplode()
      }

      platesRef.current = updatedPlates

      // Level Clear / Game Over checks
      const allPlatesFallen = updatedPlates.length > 0 && updatedPlates.every(p => p.isFalling)
      if (allPlatesFallen) {
        setIsTransitioning(true)
        GameAudio.playWin()
        
        // Add level clear floating text indicators
        const cx = canvas.width / 2
        addFloatingText("LEVEL CLEAR!", cx, 180, "#f59e0b")
        addFloatingText("+500 Skor", cx, 225, "#3b82f6")

        setTimeout(() => {
          toast.success("Level Selesai! Bonus +500 Skor!")
          const clearScore = nextScore + 500
          setScore(clearScore)
          const nextLvl = levelIndex + 1
          setLevelIndex(nextLvl)
          loadLevel(nextLvl)
          setIsTransitioning(false)
        }, 1200)
      }
    }
  }

  // Canvas Game loop for rendering & falling animations
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let active = true

    const drawGame = (time: number) => {
      if (!active) return

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // 1. Draw Board Background (metallic modern grid)
      ctx.save()
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      grad.addColorStop(0, "#2d3748")
      grad.addColorStop(1, "#1a202c")
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Tiny grid dot patterns for industrial feel
      ctx.fillStyle = "rgba(255, 255, 255, 0.03)"
      for (let x = 20; x < canvas.width; x += 40) {
        for (let y = 20; y < canvas.height; y += 40) {
          ctx.beginPath()
          ctx.arc(x, y, 1.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.restore()

      // 2. Draw Pegboard Holes
      pegHoles.forEach(hole => {
        const isBlocked = blockedHolesRef.current.includes(hole.id)

        ctx.save()
        if (isBlocked) {
          // Draw blocked peg hole
          ctx.beginPath()
          ctx.arc(hole.x, hole.y, 14, 0, Math.PI * 2)
          ctx.fillStyle = "#1a0f0f" // Dark red center
          ctx.fill()

          ctx.strokeStyle = "#ef4444"
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(hole.x, hole.y, 14, 0, Math.PI * 2)
          ctx.stroke()

          // Draw X symbol
          ctx.strokeStyle = "#ef4444"
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.moveTo(hole.x - 5, hole.y - 5)
          ctx.lineTo(hole.x + 5, hole.y + 5)
          ctx.moveTo(hole.x + 5, hole.y - 5)
          ctx.lineTo(hole.x - 5, hole.y + 5)
          ctx.stroke()
        } else {
          // Inner shadow circle
          ctx.beginPath()
          ctx.arc(hole.x, hole.y, 14, 0, Math.PI * 2)
          ctx.fillStyle = "#111"
          ctx.shadowColor = "rgba(255,255,255,0.08)"
          ctx.shadowBlur = 4
          ctx.shadowOffsetX = 1
          ctx.shadowOffsetY = 1
          ctx.fill()

          // Inner rim/border
          ctx.strokeStyle = "#4a5568"
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(hole.x, hole.y, 14, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.restore()
      })

      // 3. Physics update
      platesRef.current.forEach(plate => {
        if (plate.isFalling) {
          plate.vy += 0.35 // Gravity acceleration
          plate.y += plate.vy
          plate.x += plate.vx
          plate.rotation += plate.vRot
        }
      })

      // Draw plates in their position
      platesRef.current.forEach(plate => {
        if (plate.y > canvas.height + 150) return

        ctx.save()
        ctx.translate(plate.x, plate.y)
        ctx.rotate(plate.rotation)

        // Draw plate shapes relative to their anchor
        // Calculate hole positions relative to the plate anchor
        let sumX = 0, sumY = 0, count = 0
        plate.holeIds.forEach(hId => {
          const hole = pegHoles.find(h => h.id === hId)
          if (hole) {
            sumX += hole.x
            sumY += hole.y
            count++
          }
        })
        const originalAnchorX = count > 0 ? sumX / count : 0
        const originalAnchorY = count > 0 ? sumY / count : 0

        // Draw the metal plate polygon/bar
        ctx.beginPath()
        plate.holeIds.forEach((hId, i) => {
          const hole = pegHoles.find(h => h.id === hId)
          if (hole) {
            const relX = hole.x - originalAnchorX
            const relY = hole.y - originalAnchorY
            if (i === 0) {
              ctx.moveTo(relX, relY)
            } else {
              ctx.lineTo(relX, relY)
            }
          }
        })

        // Close polygon bar path cleanly if it is just a line (2 points) by thickening it
        if (plate.holeIds.length === 2) {
          // Draw a thick capsule bar
          ctx.closePath()
          const hole1 = pegHoles.find(h => h.id === plate.holeIds[0])
          const hole2 = pegHoles.find(h => h.id === plate.holeIds[1])
          if (hole1 && hole2) {
            const h1X = hole1.x - originalAnchorX
            const h1Y = hole1.y - originalAnchorY
            const h2X = hole2.x - originalAnchorX
            const h2Y = hole2.y - originalAnchorY

            ctx.beginPath()
            ctx.lineCap = "round"
            ctx.lineWidth = 36
            ctx.strokeStyle = plate.color
            ctx.moveTo(h1X, h1Y)
            ctx.lineTo(h2X, h2Y)
            ctx.shadowColor = "rgba(0,0,0,0.3)"
            ctx.shadowBlur = 10
            ctx.shadowOffsetY = 5
            ctx.stroke()

            // Draw metal inner stroke for premium detail
            ctx.beginPath()
            ctx.lineWidth = 28
            ctx.strokeStyle = "rgba(255, 255, 255, 0.15)"
            ctx.moveTo(h1X, h1Y)
            ctx.lineTo(h2X, h2Y)
            ctx.stroke()
          }
        } else {
          // Polygon plate
          ctx.closePath()
          ctx.fillStyle = plate.color
          ctx.shadowColor = "rgba(0,0,0,0.35)"
          ctx.shadowBlur = 12
          ctx.shadowOffsetY = 6
          ctx.fill()

          // Inner reflection border
          ctx.lineWidth = 4
          ctx.strokeStyle = "rgba(255, 255, 255, 0.2)"
          ctx.stroke()
        }
        ctx.restore()
      })

      // 4. Draw Bolts
      boltsRef.current.forEach(bolt => {
        const hole = pegHoles.find(h => h.id === bolt.holeId)
        if (!hole) return

        const isSelected = selectedBoltId === bolt.id
        
        ctx.save()
        // Draw steel bolt head
        ctx.beginPath()
        ctx.arc(hole.x, hole.y, 13, 0, Math.PI * 2)
        ctx.fillStyle = "#a0aec0"
        ctx.shadowColor = "rgba(0, 0, 0, 0.4)"
        ctx.shadowBlur = 6
        ctx.shadowOffsetY = 3
        ctx.fill()

        // Steel texture circles
        ctx.beginPath()
        ctx.arc(hole.x, hole.y, 9, 0, Math.PI * 2)
        ctx.fillStyle = "#cbd5e0"
        ctx.fill()

        // Hex slot lines
        ctx.strokeStyle = "#4a5568"
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(hole.x - 5, hole.y - 5)
        ctx.lineTo(hole.x + 5, hole.y + 5)
        ctx.moveTo(hole.x + 5, hole.y - 5)
        ctx.lineTo(hole.x - 5, hole.y + 5)
        ctx.stroke()

        // If selected, draw glowing outline
        if (isSelected) {
          ctx.strokeStyle = "#38a169"
          ctx.lineWidth = 3
          ctx.shadowColor = "#38a169"
          ctx.shadowBlur = 8
          ctx.beginPath()
          ctx.arc(hole.x, hole.y, 16 + Math.sin(time / 80) * 2, 0, Math.PI * 2)
          ctx.stroke()
        }

        ctx.restore()
      })

      // 5. Draw & Update Floating Texts
      floatingTextsRef.current.forEach(ft => {
        ft.y += ft.vy
        ft.alpha -= 0.015
        
        ctx.save()
        ctx.globalAlpha = Math.max(0, ft.alpha)
        ctx.fillStyle = ft.color
        if (ft.text.startsWith("LEVEL")) {
          ctx.font = "black 32px sans-serif"
        } else {
          ctx.font = "bold 20px sans-serif"
        }
        ctx.textAlign = "center"
        ctx.shadowColor = "rgba(0,0,0,0.6)"
        ctx.shadowBlur = 6
        ctx.fillText(ft.text, ft.x, ft.y)
        ctx.restore()
      })
      // Filter out dead floating texts
      floatingTextsRef.current = floatingTextsRef.current.filter(ft => ft.alpha > 0)

      if (isPlaying) {
        animationFrameRef.current = requestAnimationFrame(drawGame)
      }
    }

    if (isPlaying) {
      animationFrameRef.current = requestAnimationFrame(drawGame)
    }

    return () => {
      active = false
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
    }
  }, [selectedBoltId, isPlaying])

  return (
    <div className="w-full pb-24 px-2 sm:px-4">
      {/* Header Stat Area */}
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
                <Settings className="text-emerald-400 animate-spin" style={{ animationDuration: '4s' }} size={20} />
                Cuan Bolts
              </h1>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-bold mt-0.5">Lepaskan plat logam & kumpulkan dollar!</p>
            </div>
          </div>

          {/* HUD Stats */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Energy */}
            <div className="flex-1 sm:flex-initial flex items-center gap-2 bg-emerald-500/100/100/100/100/100/10 border border-white/5 rounded-lg px-3 py-1.5 min-w-[90px]">
              <BatteryCharging size={16} className="text-emerald-500 shrink-0" />
              <div>
                <p className="text-[7.5px] font-black text-emerald-400 uppercase tracking-wider">Energi</p>
                <p className="text-xs font-black text-slate-300 leading-none mt-0.5">{localEnergy}</p>
              </div>
            </div>

            {/* Audio toggle */}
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
      <div className={`w-full max-w-4xl mx-auto text-slate-200 transition-all duration-300 ${isPlaying ? 'bg-transparent border-none shadow-none p-0' : 'bg-slate-900 border border-white/5 shadow-xl rounded-lg p-4 md:p-4'}`}>
        
        {!isPlaying ? (
           /* Landing Screen */
          <div className="flex flex-col items-center justify-center py-12 text-center select-none">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-teal-500/20 mb-6">
              <Settings size={40} className="animate-spin" style={{ animationDuration: '6s' }} />
            </div>
            
            <h2 className="text-lg font-black text-slate-200 uppercase tracking-widest">Cuan Bolts</h2>
            <p className="text-xs text-slate-500 max-w-sm font-semibold mt-2.5 leading-relaxed">
              Teka-teki pelepasan baut berpacu dengan waktu! Pindahkan baut satu per satu to lubang kosong agar plat-plat logam jatuh bebas sebelum waktu habis!
            </p>

            <div className="grid grid-cols-2 gap-4 max-w-xs w-full mt-8 mb-8">
              <div className="bg-slate-900 border border-white/5 p-3 rounded-lg text-center">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Biaya Energi</span>
                <p className="text-sm font-black text-slate-300 mt-1 flex items-center justify-center gap-1">
                  <Zap size={13} className="text-emerald-500 fill-emerald-500" />
                  {config?.boltsEnergyCost ?? 10}
                </p>
              </div>
              <div className="bg-slate-900 border border-white/5 p-3 rounded-lg text-center">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">Rasio Reward</span>
                <p className="text-sm font-black text-emerald-400 mt-1 flex items-center justify-center gap-0.5">
                  <Coins size={13} />
                  {formatCurrency(Math.floor(100 / (config?.boltsRatio ?? 30)))}/plat
                </p>
              </div>
            </div>

            <button
              onClick={handleStartGame}
              className="px-8 py-3 rounded-lg font-black text-[12px] uppercase tracking-widest transition-all bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 active:scale-98 cursor-pointer border-none"
            >
              Mulai Bermain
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
                <div className="bg-slate-700 px-3 py-1.5 rounded-lg text-center flex items-center gap-1.5">
                  <Timer size={16} className={timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-slate-500'} />
                  <div>
                    <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Sisa Waktu</span>
                    <span className={`text-sm font-black ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-slate-300'}`}>{timeLeft}s</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="bg-emerald-500/100/100/100/100/100/10 border border-white/5 px-4 py-1.5 rounded-lg text-right">
                  <span className="text-[8.5px] font-bold text-emerald-400 uppercase tracking-wider block">Skor</span>
                  <span className="text-sm font-black text-emerald-400">{score}</span>
                </div>
                <button
                  onClick={() => setAudioEnabled(!audioEnabled)}
                  className="w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 border-none text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
                >
                  {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
                <button
                  onClick={() => { GameAudio.playClick(); loadLevel(levelIndex) }}
                  disabled={isTransitioning}
                  className={`w-10 h-10 rounded-lg bg-slate-700 hover:bg-slate-200 border-none text-slate-300 flex items-center justify-center cursor-pointer transition-colors shrink-0 ${isTransitioning ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title="Reset Posisi Level"
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>

            {/* Visual Timer Progress Bar */}
            <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden mb-5 relative border border-white/5 shadow-inner">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${
                  timeLeft <= 10 
                    ? 'bg-gradient-to-r from-red-500 to-rose-600 animate-pulse' 
                    : timeLeft <= 20 
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500' 
                    : 'bg-gradient-to-r from-emerald-400 to-teal-500'
                }`}
                style={{ width: `${Math.min(100, (timeLeft / 45) * 100)}%` }}
              />
            </div>

            {/* Canvas Container */}
            <div className="w-full border border-slate-250 bg-slate-900 rounded-lg overflow-hidden shadow-inner flex justify-center relative aspect-[4/3]">
              <canvas
                ref={canvasRef}
                width={640}
                height={480}
                onClick={handleCanvasClick}
                className={`w-full h-full object-contain cursor-pointer block ${isTransitioning ? 'pointer-events-none' : ''}`}
              />
            </div>
            
            <p className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest mt-4 leading-normal text-center max-w-md">
              Petunjuk: Ketuk baut penahan untuk mengambilnya, lalu ketuk lubang peg kosong untuk memindahkannya. Lepaskan plat secepatnya!
            </p>
          </div>
        )}
      </div>

      {/* Revive Modal */}
      {modalType === "revive" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-250 rounded-lg p-4 shadow-2xl text-center flex flex-col items-center">
            
            <div className="w-14 h-14 rounded-full bg-amber-500/100/100/100/100/100/100/10 flex items-center justify-center text-amber-500 mb-4 animate-pulse">
              <Timer size={28} />
            </div>

            <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">Sisa Waktu Habis!</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">
              Buka sponsor untuk mendapatkan tambahan waktu bermain!
            </p>

            <div className="my-5 w-full bg-slate-900 border border-white/5 rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-400">Skor Saat Ini</span>
                <span className="font-black text-slate-300">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-white/5 pt-2.5">
                <span className="font-bold text-slate-400">Bonus Waktu Sponsor</span>
                <span className="font-black text-emerald-400">+15 Detik</span>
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
                onClick={() => { GameAudio.playClick(); handleSubmitScore(score) }}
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
            
            <div className="w-14 h-14 rounded-full bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-500 mb-4 animate-bounce">
              <Trophy size={28} />
            </div>

            <h3 className="text-base font-black text-slate-200 uppercase tracking-wider">Permainan Selesai</h3>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">{gameResult.message}</p>

            <div className="my-5 w-full bg-slate-900 border border-white/5 rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs">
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
