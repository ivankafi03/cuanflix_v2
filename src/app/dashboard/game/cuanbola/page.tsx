"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy } from "lucide-react"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

export default function CuanBolaPage() {
  const router = useRouter()
  const { config, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, isMobileDevice, submitScore } = useGameContext()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameLoopRef = useRef<number | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const [finalScore, setFinalScore] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  // Scores & Difficulty
  const [playerScore, setPlayerScore] = useState(0)
  const [botScore, setBotScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(60)
  const [difficulty, setDifficulty] = useState<"easy" | "normal" | "hard">("normal")
  const [playsToday, setPlaysToday] = useState(0)

  // Input states for mobile and keyboard
  const keysPressed = useRef<{ [key: string]: boolean }>({})
  const mobileInput = useRef({ left: false, right: false, jump: false, kick: false })

  // Draggable Virtual Joystick state & ref
  const [joystickX, setJoystickX] = useState(0)
  const joystickRef = useRef<HTMLDivElement>(null)

  const handleJoystickTouch = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    const rect = joystickRef.current?.getBoundingClientRect()
    if (!rect) return
    const centerX = rect.left + rect.width / 2
    let diffX = touch.clientX - centerX
    const maxDeflection = 26
    if (diffX < -maxDeflection) diffX = -maxDeflection
    if (diffX > maxDeflection) diffX = maxDeflection
    setJoystickX(diffX)
    if (diffX < -8) {
      mobileInput.current.left = true
      mobileInput.current.right = false
    } else if (diffX > 8) {
      mobileInput.current.right = true
      mobileInput.current.left = false
    } else {
      mobileInput.current.left = false
      mobileInput.current.right = false
    }
  }

  const handleJoystickEnd = () => {
    setJoystickX(0)
    mobileInput.current.left = false
    mobileInput.current.right = false
  }

  useEffect(() => {
    GameAudio.enabled = audioEnabled
  }, [audioEnabled])

  useEffect(() => {
    const today = new Date().toDateString()
    const key = `cuanbola_plays_${today}`
    const currentPlays = parseInt(localStorage.getItem(key) || "0", 10)
    setPlaysToday(currentPlays)
  }, [])

  useEffect(() => {
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    }
  }, [])

  const handleScoreSubmit = useCallback(async (scoreVal: number) => {
    if (submitting) return
    setSubmitting(true)
    const result = await submitScore("soccer", scoreVal)
    setSubmitting(false)
    if (result) {
      setGameResult(result)
      setModalType("gameover")
      GameAudio.playWin()
      if (typeof window !== "undefined" && config?.replayAd) {
        localStorage.setItem("game_pending_ad", "true")
      }
    }
    setIsPlaying(false)
  }, [submitScore, submitting, config?.replayAd])

  const initGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      setTimeout(initGame, 50)
      return
    }
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Logical dimensions
    canvas.width = 600
    canvas.height = 400

    setPlayerScore(0)
    setBotScore(0)
    setTimeLeft(60)

    let matchTimer = 60 // seconds
    let lastTime = Date.now()
    let pScore = 0
    let bScore = 0

    // Boundaries
    const groundY = 350
    const crossbarY = 220
    const postWidth = 30

    // Entities
    const player = {
      x: 150,
      y: groundY - 20,
      vx: 0,
      vy: 0,
      radius: 18,
      headRadius: 22,
      isJumping: false,
      kickProgress: 0,
      kickActive: false
    }

    const bot = {
      x: 450,
      y: groundY - 20,
      vx: 0,
      vy: 0,
      radius: 18,
      headRadius: 22,
      isJumping: false,
      kickProgress: 0,
      kickActive: false
    }

    const ball = {
      x: 300,
      y: 150,
      vx: 0,
      vy: 0,
      radius: 12,
      angle: 0
    }

    let goalMessage = ""
    let goalMessageTimer = 0

    // Event listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = true
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault()
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    const resetAfterGoal = () => {
      player.x = 150
      player.y = groundY - 20
      player.vx = 0
      player.vy = 0
      player.kickProgress = 0
      player.kickActive = false

      bot.x = 450
      bot.y = groundY - 20
      bot.vx = 0
      bot.vy = 0
      bot.kickProgress = 0
      bot.kickActive = false

      ball.x = 300
      ball.y = 100
      ball.vx = 0
      ball.vy = 0
    }

    const gameLoop = () => {
      const now = Date.now()
      const delta = (now - lastTime) / 1000
      lastTime = now

      // 1. Timer update
      if (matchTimer > 0) {
        matchTimer -= delta
        setTimeLeft(Math.ceil(matchTimer))
      } else {
        // Game ends
        window.removeEventListener("keydown", handleKeyDown)
        window.removeEventListener("keyup", handleKeyUp)
        const finalPScore = pScore
        setFinalScore(finalPScore)
        handleScoreSubmit(finalPScore)
        return
      }

      // 2. Player Input / Physics
      let pxInput = 0
      if (keysPressed.current["ArrowLeft"] || mobileInput.current.left) pxInput = -1
      if (keysPressed.current["ArrowRight"] || mobileInput.current.right) pxInput = 1

      player.vx = pxInput * 160 // speed px/s
      if ((keysPressed.current["ArrowUp"] || mobileInput.current.jump) && !player.isJumping) {
        player.vy = -340
        player.isJumping = true
        GameAudio.playFlap()
      }

      // Kick trigger
      if ((keysPressed.current["Space"] || mobileInput.current.kick) && !player.kickActive) {
        player.kickActive = true
        player.kickProgress = 0.1
        GameAudio.playClick()
      }

      // Kick animation
      if (player.kickActive) {
        player.kickProgress += delta * 6
        if (player.kickProgress >= 1) {
          player.kickActive = false
          player.kickProgress = 0
        }
      }

      // Apply Gravity Player
      player.vy += 700 * delta // gravity px/s^2
      player.x += player.vx * delta
      player.y += player.vy * delta

      // Collide ground player
      if (player.y >= groundY - player.radius) {
        player.y = groundY - player.radius
        player.vy = 0
        player.isJumping = false
      }

      // Player limits
      if (player.x < player.radius) player.x = player.radius
      if (player.x > 300 - player.radius) player.x = 300 - player.radius // Restricted to left half

      // 3. Bot AI / Physics
      let bxInput = 0
      let botSpeed = 135
      let jumpChance = 0.05
      let kickChance = 0.25
      let ballBoundary = 280

      if (difficulty === "easy") {
        botSpeed = 95
        jumpChance = 0.02
        kickChance = 0.12
        ballBoundary = 320
      } else if (difficulty === "hard") {
        botSpeed = 175
        jumpChance = 0.09
        kickChance = 0.35
        ballBoundary = 240
      }

      // AI Logic: move to ball if it's on right half, otherwise hold position at x=450
      if (ball.x > ballBoundary) {
        if (ball.x < bot.x - 10) bxInput = -1
        else if (ball.x > bot.x + 10) bxInput = 1
        
        // Jump trigger
        if (ball.y < bot.y - 40 && Math.abs(ball.x - bot.x) < 55 && !bot.isJumping && Math.random() < jumpChance) {
          bot.vy = -330
          bot.isJumping = true
        }

        // Kick trigger
        if (Math.abs(ball.x - bot.x) < 40 && Math.abs(ball.y - bot.y) < 50 && !bot.kickActive && Math.random() < kickChance) {
          bot.kickActive = true
          bot.kickProgress = 0.1
        }
      } else {
        // Go to home base at x = 450
        if (bot.x > 460) bxInput = -1
        else if (bot.x < 440) bxInput = 1
      }

      bot.vx = bxInput * botSpeed
      
      if (bot.kickActive) {
        bot.kickProgress += delta * 6
        if (bot.kickProgress >= 1) {
          bot.kickActive = false
          bot.kickProgress = 0
        }
      }

      // Apply Gravity Bot
      bot.vy += 700 * delta
      bot.x += bot.vx * delta
      bot.y += bot.vy * delta

      if (bot.y >= groundY - bot.radius) {
        bot.y = groundY - bot.radius
        bot.vy = 0
        bot.isJumping = false
      }

      if (bot.x < 300 + bot.radius) bot.x = 300 + bot.radius // Restricted to right half
      if (bot.x > 600 - bot.radius) bot.x = 600 - bot.radius

      // 4. Ball Physics
      ball.vy += 450 * delta // gravity
      ball.x += ball.vx * delta
      ball.y += ball.vy * delta
      ball.angle += ball.vx * 0.05 * delta

      // Ball drag
      ball.vx *= (1 - 0.3 * delta)
      ball.vy *= (1 - 0.2 * delta)

      // Ball wall bounce
      if (ball.y < crossbarY) {
        // bounce left wall
        if (ball.x < ball.radius) {
          ball.x = ball.radius
          ball.vx = -ball.vx * 0.75
        }
        // bounce right wall
        if (ball.x > 600 - ball.radius) {
          ball.x = 600 - ball.radius
          ball.vx = -ball.vx * 0.75
        }
      }

      // Ball ceiling bounce
      if (ball.y < ball.radius) {
        ball.y = ball.radius
        ball.vy = -ball.vy * 0.75
      }

      // Ball ground bounce
      if (ball.y >= groundY - ball.radius) {
        ball.y = groundY - ball.radius
        ball.vy = -ball.vy * 0.7
        ball.vx *= 0.95 // friction
      }

      // Goalpost collision tips
      const checkPostCollision = (px: number, py: number) => {
        const dx = ball.x - px
        const dy = ball.y - py
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < ball.radius + 4) {
          // bounce angle
          const ax = dx / dist
          const ay = dy / dist
          // reflect velocity vector
          const dotProd = ball.vx * ax + ball.vy * ay
          ball.vx = (ball.vx - 2 * dotProd * ax) * 0.65
          ball.vy = (ball.vy - 2 * dotProd * ay) * 0.65
          ball.x = px + ax * (ball.radius + 5)
          GameAudio.playJump()
        }
      }
      checkPostCollision(postWidth, crossbarY) // left crossbar tip
      checkPostCollision(600 - postWidth, crossbarY) // right crossbar tip

      // Left crossbar line bounce
      if (ball.x < postWidth && Math.abs(ball.y - crossbarY) < ball.radius) {
        ball.vy = -ball.vy * 0.7
        ball.y = ball.y < crossbarY ? crossbarY - ball.radius - 1 : crossbarY + ball.radius + 1
      }
      // Right crossbar line bounce
      if (ball.x > 600 - postWidth && Math.abs(ball.y - crossbarY) < ball.radius) {
        ball.vy = -ball.vy * 0.7
        ball.y = ball.y < crossbarY ? crossbarY - ball.radius - 1 : crossbarY + ball.radius + 1
      }

      // 5. Kick collisions (Enlarged hitboxes for easier and more responsive kicking)
      // Player kick
      if (player.kickActive && player.kickProgress < 0.6) {
        const footX = player.x + 10 + (player.kickProgress * 30)
        const footY = player.y + 12
        const dx = ball.x - footX
        const dy = ball.y - footY
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < ball.radius + 25) {
          ball.vx = 320
          ball.vy = -195
          GameAudio.playJump()
        }
      }
      // Bot kick
      if (bot.kickActive && bot.kickProgress < 0.6) {
        const footX = bot.x - 10 - (bot.kickProgress * 30)
        const footY = bot.y + 12
        const dx = ball.x - footX
        const dy = ball.y - footY
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < ball.radius + 25) {
          ball.vx = -300
          ball.vy = -180
          GameAudio.playJump()
        }
      }

      // Header / Body collision
      const checkPlayerBallCollision = (p: any, isP: boolean) => {
        // Head collision (large circle at y - 25)
        const hx = p.x
        const hy = p.y - 25
        const hdx = ball.x - hx
        const hdy = ball.y - hy
        const hdist = Math.sqrt(hdx * hdx + hdy * hdy)
        if (hdist < ball.radius + p.headRadius) {
          const ax = hdx / hdist
          const ay = hdy / hdist
          ball.vx = ax * 160 + p.vx * 0.5
          ball.vy = ay * 160 + p.vy * 0.5
          ball.x = hx + ax * (ball.radius + p.headRadius + 1)
          GameAudio.playJump()
        }

        // Body collision
        const bdx = ball.x - p.x
        const bdy = ball.y - p.y
        const bdist = Math.sqrt(bdx * bdx + bdy * bdy)
        if (bdist < ball.radius + p.radius) {
          const ax = bdx / bdist
          const ay = bdy / bdist
          ball.vx = ax * 120 + p.vx * 0.4
          ball.vy = ay * 120 + p.vy * 0.4
          ball.x = p.x + ax * (ball.radius + p.radius + 1)
          GameAudio.playJump()
        }
      }
      checkPlayerBallCollision(player, true)
      checkPlayerBallCollision(bot, false)

      // 6. Check Goal
      // Left Goal (Bot scores)
      if (ball.x < postWidth - ball.radius && ball.y > crossbarY) {
        bScore++
        setBotScore(bScore)
        goalMessage = "GOL! Bot Mencetak Skor"
        goalMessageTimer = 1.5
        GameAudio.playExplode()
        resetAfterGoal()
      }
      // Right Goal (Player scores)
      if (ball.x > 600 - postWidth + ball.radius && ball.y > crossbarY) {
        pScore++
        setPlayerScore(pScore)
        goalMessage = "GOL! Anda Mencetak Skor"
        goalMessageTimer = 1.5
        GameAudio.playWin()
        resetAfterGoal()
      }

      // Decrement goal message timer
      if (goalMessageTimer > 0) {
        goalMessageTimer -= delta
        if (goalMessageTimer <= 0) {
          goalMessage = ""
        }
      }

      // 7. RENDER
      // Background gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height)
      skyGrad.addColorStop(0, "#020617") // Deep dark space blue
      skyGrad.addColorStop(0.5, "#0b1329")
      skyGrad.addColorStop(1, "#1e293b")
      ctx.fillStyle = skyGrad
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Twinkling stars in background
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)"
      for (let i = 1; i <= 25; i++) {
        const starX = (i * 37) % canvas.width
        const starY = (i * 13) % 150
        const starSize = 1 + ((i + Math.floor(Date.now() / 350)) % 3) * 0.4
        ctx.beginPath()
        ctx.arc(starX, starY, starSize, 0, Math.PI * 2)
        ctx.fill()
      }

      // Neon Stadium Panel
      const neonGrad = ctx.createLinearGradient(0, 195, 0, 203)
      neonGrad.addColorStop(0, "#047857")
      neonGrad.addColorStop(0.5, "#34d399")
      neonGrad.addColorStop(1, "#047857")
      ctx.strokeStyle = "rgba(52, 211, 153, 0.7)"
      ctx.lineWidth = 2.5
      ctx.strokeRect(0, 195, canvas.width, 8)

      // Rear crowd shadows
      ctx.fillStyle = "#090d16"
      ctx.beginPath()
      for (let i = -10; i < canvas.width + 10; i += 15) {
        ctx.arc(i, 191, 7, 0, Math.PI * 2)
        ctx.arc(i + 7, 196, 6, 0, Math.PI * 2)
      }
      ctx.fill()

      // Front crowd silhouettes
      ctx.fillStyle = "#1e293b"
      ctx.beginPath()
      for (let i = 0; i < canvas.width; i += 20) {
        ctx.arc(i, 200, 10, 0, Math.PI * 2)
        ctx.arc(i + 10, 210, 8, 0, Math.PI * 2)
      }
      ctx.fill()
      ctx.fillStyle = "#0f172a"
      ctx.fillRect(0, 205, canvas.width, 30)

      // Volumetric spotlight beams
      ctx.save()
      // Left spotlight beam
      const leftBeam = ctx.createRadialGradient(20, 20, 10, 180, 280, 220)
      leftBeam.addColorStop(0, "rgba(52, 211, 153, 0.22)")
      leftBeam.addColorStop(0.4, "rgba(255, 255, 255, 0.07)")
      leftBeam.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = leftBeam
      ctx.beginPath()
      ctx.moveTo(10, 15)
      ctx.lineTo(30, 15)
      ctx.lineTo(280, canvas.height)
      ctx.lineTo(100, canvas.height)
      ctx.closePath()
      ctx.fill()

      // Right spotlight beam
      const rightBeam = ctx.createRadialGradient(580, 20, 10, 420, 280, 220)
      rightBeam.addColorStop(0, "rgba(52, 211, 153, 0.22)")
      rightBeam.addColorStop(0.4, "rgba(255, 255, 255, 0.07)")
      rightBeam.addColorStop(1, "rgba(255, 255, 255, 0)")
      ctx.fillStyle = rightBeam
      ctx.beginPath()
      ctx.moveTo(590, 15)
      ctx.lineTo(570, 15)
      ctx.lineTo(500, canvas.height)
      ctx.lineTo(320, canvas.height)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      // Spotlight poles and boards
      const drawSpotlightTower = (x: number) => {
        ctx.save()
        // Pole lines
        ctx.strokeStyle = "#475569"
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(x, 120)
        ctx.lineTo(x, 25)
        ctx.stroke()

        // Truss diagonal struts
        ctx.strokeStyle = "#334155"
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let y = 110; y > 30; y -= 20) {
          ctx.moveTo(x - 5, y)
          ctx.lineTo(x + 5, y - 10)
          ctx.moveTo(x + 5, y)
          ctx.lineTo(x - 5, y - 10)
        }
        ctx.stroke()

        // Light board frame
        ctx.fillStyle = "#1e293b"
        ctx.strokeStyle = "#475569"
        ctx.lineWidth = 2
        ctx.fillRect(x - 18, 10, 36, 16)
        ctx.strokeRect(x - 18, 10, 36, 16)

        // 4 Glowing LEDs on panel
        ctx.fillStyle = "#ffffff"
        for (let dx = -12; dx <= 12; dx += 8) {
          ctx.beginPath()
          ctx.arc(x + dx, 18, 2.5, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      drawSpotlightTower(20)
      drawSpotlightTower(580)

      // Grass turf field with alternating stripes
      const stripeWidth = 40
      for (let x = 0; x < canvas.width; x += stripeWidth) {
        const isEven = Math.floor(x / stripeWidth) % 2 === 0
        ctx.fillStyle = isEven ? "#166534" : "#15803d"
        ctx.fillRect(x, groundY, Math.min(stripeWidth, canvas.width - x), canvas.height - groundY)
      }

      // Small grass blade details on ground line
      ctx.strokeStyle = "#16a34a"
      ctx.lineWidth = 1.2
      ctx.beginPath()
      for (let x = 0; x < canvas.width; x += 5) {
        ctx.moveTo(x, groundY)
        ctx.lineTo(x + 1, groundY - 2 - (x % 3))
      }
      ctx.stroke()

      // Pitch white lines
      ctx.strokeStyle = "rgba(255,255,255,0.4)"
      ctx.lineWidth = 3
      
      // Center Line (Separate path to avoid diagonal line)
      ctx.beginPath()
      ctx.moveTo(300, groundY)
      ctx.lineTo(300, canvas.height)
      ctx.stroke()
      
      // Center Circle (Separate path)
      ctx.beginPath()
      ctx.arc(300, groundY, 40, 0, Math.PI)
      ctx.stroke()

      // Goal box lines
      ctx.strokeStyle = "rgba(255,255,255,0.3)"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(postWidth, groundY, 60, 0, Math.PI * 0.5)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(600 - postWidth, groundY, 60, Math.PI * 0.5, Math.PI)
      ctx.stroke()

      // Goal boundary limits
      ctx.strokeRect(0, groundY, postWidth, canvas.height - groundY)
      ctx.strokeRect(600 - postWidth, groundY, postWidth, canvas.height - groundY)

      // Dynamic Shadows
      const drawDynamicShadow = (x: number, y: number, maxRadius: number) => {
        const distance = Math.max(0, groundY - y)
        const scale = Math.max(0.2, 1 - distance / 160)
        const opacity = Math.max(0.05, 0.25 * scale)
        ctx.save()
        ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`
        ctx.beginPath()
        ctx.ellipse(x, groundY, maxRadius * scale, 5 * scale, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      
      // Draw dynamic shadows under entities
      drawDynamicShadow(player.x, player.y + 15, 22)
      drawDynamicShadow(bot.x, bot.y + 15, 22)
      drawDynamicShadow(ball.x, ball.y, 12)

      // Separated Goal Netting & Goalpost functions for correct layering
      const drawGoalNet = (isLeft: boolean) => {
        ctx.save()
        const px = isLeft ? postWidth : 600 - postWidth
        const xStart = isLeft ? 0 : 600

        // Mesh Netting (behind players)
        ctx.strokeStyle = "rgba(255,255,255,0.15)"
        ctx.lineWidth = 1
        for (let y = crossbarY + 15; y < groundY; y += 15) {
          ctx.beginPath()
          ctx.moveTo(xStart, y)
          ctx.lineTo(px, y)
          ctx.stroke()
        }
        for (let x = (isLeft ? 10 : 600 - postWidth + 10); x < (isLeft ? postWidth : 600); x += 10) {
          ctx.beginPath()
          ctx.moveTo(x, crossbarY)
          ctx.lineTo(x, groundY)
          ctx.stroke()
        }
        ctx.restore()
      }

      const drawGoalPost = (isLeft: boolean) => {
        ctx.save()
        const px = isLeft ? postWidth : 600 - postWidth
        const xStart = isLeft ? 0 : 600

        // Glossy White Goalpost (in front of players)
        const postGrad = ctx.createLinearGradient(px - 3, crossbarY, px + 3, groundY)
        postGrad.addColorStop(0, "#ffffff")
        postGrad.addColorStop(0.5, "#e2e8f0")
        postGrad.addColorStop(1, "#94a3b8")
        
        ctx.lineWidth = 4.5
        ctx.strokeStyle = postGrad
        ctx.lineCap = "round"
        
        ctx.beginPath()
        ctx.moveTo(xStart, crossbarY)
        ctx.lineTo(px, crossbarY)
        ctx.lineTo(px, groundY)
        ctx.stroke()
        
        // Red base plate
        ctx.fillStyle = "#ef4444"
        ctx.fillRect(px - 3.5, groundY - 2, 7, 3)
        ctx.restore()
      }

      // Render netting first (behind players)
      drawGoalNet(true)
      drawGoalNet(false)

      // 8. Draw Players & Ball
      const drawPlayerJersey = (p: any, isP: boolean) => {
        ctx.save()
        const colGrad = ctx.createLinearGradient(p.x - p.radius, p.y - p.radius, p.x + p.radius, p.y + p.radius)
        if (isP) {
          colGrad.addColorStop(0, "#ef4444")
          colGrad.addColorStop(1, "#b91c1c")
        } else {
          colGrad.addColorStop(0, "#3b82f6")
          colGrad.addColorStop(1, "#1d4ed8")
        }
        ctx.fillStyle = colGrad
        ctx.beginPath()
        ctx.arc(p.x, p.y + 4, p.radius, 0, Math.PI, true)
        ctx.lineTo(p.x + p.radius, p.y + 20)
        ctx.lineTo(p.x - p.radius, p.y + 20)
        ctx.closePath()
        ctx.fill()

        // Jersey Sleeves
        ctx.fillStyle = isP ? "#b91c1c" : "#1d4ed8"
        ctx.beginPath()
        ctx.ellipse(p.x - p.radius - 1, p.y + 10, 3.5, 7, Math.PI / 6, 0, Math.PI * 2)
        ctx.ellipse(p.x + p.radius + 1, p.y + 10, 3.5, 7, -Math.PI / 6, 0, Math.PI * 2)
        ctx.fill()

        // V-neck collar detail
        ctx.strokeStyle = "#ffffff"
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(p.x - 5, p.y + 4)
        ctx.lineTo(p.x, p.y + 9)
        ctx.lineTo(p.x + 5, p.y + 4)
        ctx.stroke()

        // Team Emblem shield on chest
        ctx.fillStyle = isP ? "#facc15" : "#ffffff"
        ctx.beginPath()
        const embX = p.x + (isP ? -7 : 7)
        const embY = p.y + 9
        ctx.moveTo(embX, embY)
        ctx.lineTo(embX + 3, embY - 2)
        ctx.lineTo(embX + 6, embY)
        ctx.lineTo(embX + 6, embY + 4)
        ctx.lineTo(embX + 3, embY + 6)
        ctx.lineTo(embX, embY + 4)
        ctx.closePath()
        ctx.fill()

        // Jersey number
        ctx.fillStyle = "#ffffff"
        ctx.font = "800 11px sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(isP ? "7" : "10", p.x, p.y + 13)
        ctx.restore()
      }

      const drawCaricatureHead = (p: any, isP: boolean) => {
        ctx.save()
        const hx = p.x
        const hy = p.y - 18
        const r = p.headRadius

        // Ears (Symmetrical)
        ctx.fillStyle = isP ? "#fda4af" : "#fdba74"
        ctx.beginPath()
        ctx.arc(hx - r + 1.5, hy, 4.5, 0, Math.PI * 2)
        ctx.arc(hx + r - 1.5, hy, 4.5, 0, Math.PI * 2)
        ctx.fill()

        // Head shadow/skin (Centered forward-facing skin highlight)
        const skinGrad = ctx.createRadialGradient(hx, hy - r/4, r/12, hx, hy, r)
        if (isP) {
          skinGrad.addColorStop(0, "#ffe4e6")
          skinGrad.addColorStop(0.7, "#fecdd3")
          skinGrad.addColorStop(1, "#fda4af")
        } else {
          skinGrad.addColorStop(0, "#ffedd5")
          skinGrad.addColorStop(0.7, "#fed7aa")
          skinGrad.addColorStop(1, "#fdba74")
        }
        ctx.fillStyle = skinGrad
        ctx.beginPath()
        ctx.arc(hx, hy, r, 0, Math.PI * 2)
        ctx.fill()

        // Symmetrical rosy cheeks
        const drawCheek = (cx: number) => {
          const cheekGrad = ctx.createRadialGradient(cx, hy + 6, 1, cx, hy + 6, 7)
          cheekGrad.addColorStop(0, "rgba(244, 63, 94, 0.35)")
          cheekGrad.addColorStop(1, "rgba(244, 63, 94, 0)")
          ctx.fillStyle = cheekGrad
          ctx.beginPath()
          ctx.arc(cx, hy + 6, 7, 0, Math.PI * 2)
          ctx.fill()
        }
        drawCheek(hx - 8)
        drawCheek(hx + 8)

        // Comic Eyes facing forward (Symmetrical)
        const drawComicEye = (ex: number, ey: number, eyeRadius: number) => {
          ctx.fillStyle = "#ffffff"
          ctx.beginPath()
          ctx.arc(ex, ey, eyeRadius, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = "#1e293b"
          ctx.lineWidth = 1.2
          ctx.stroke()

          // Iris
          ctx.fillStyle = isP ? "#06b6d4" : "#eab308"
          ctx.beginPath()
          ctx.arc(ex, ey, eyeRadius * 0.6, 0, Math.PI * 2)
          ctx.fill()

          // Pupil
          ctx.fillStyle = "#0f172a"
          ctx.beginPath()
          ctx.arc(ex, ey, eyeRadius * 0.35, 0, Math.PI * 2)
          ctx.fill()

          // Specular light reflection point
          ctx.fillStyle = "#ffffff"
          ctx.beginPath()
          ctx.arc(ex - 1.2, ey - 1.2, eyeRadius * 0.15, 0, Math.PI * 2)
          ctx.fill()
        }

        const eyeY = hy - 4
        drawComicEye(hx - 6.5, eyeY, 6)
        drawComicEye(hx + 6.5, eyeY, 6)

        // Eyebrows (Symmetrical)
        ctx.strokeStyle = isP ? "#1e293b" : "#451a03"
        ctx.lineWidth = 2.5
        ctx.lineCap = "round"
        ctx.beginPath()
        ctx.moveTo(hx - 11, hy - 11)
        ctx.lineTo(hx - 3, hy - 10)
        ctx.moveTo(hx + 3, hy - 10)
        ctx.lineTo(hx + 11, hy - 11)
        ctx.stroke()

        // Nose (Centered)
        const noseY = hy + 2
        const noseGrad = ctx.createRadialGradient(hx, noseY, 0, hx, noseY, 4.5)
        noseGrad.addColorStop(0, isP ? "#fecdd3" : "#fed7aa")
        noseGrad.addColorStop(1, isP ? "#f43f5e" : "#f97316")
        ctx.fillStyle = noseGrad
        ctx.beginPath()
        ctx.arc(hx, noseY, 4, 0, Math.PI * 2)
        ctx.fill()

        // Smile mouth showing teeth and tongue (Centered)
        const mouthY = hy + 8
        ctx.strokeStyle = "#1e293b"
        ctx.lineWidth = 2
        ctx.fillStyle = "#881337"
        ctx.beginPath()
        ctx.arc(hx, mouthY, 5.5, 0, Math.PI)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Teeth white band
        ctx.fillStyle = "#ffffff"
        ctx.beginPath()
        ctx.fillRect(hx - 3.5, mouthY, 7, 1.8)
        ctx.fill()

        // Tongue pink shape
        ctx.fillStyle = "#fda4af"
        ctx.beginPath()
        ctx.arc(hx, mouthY + 4.5, 2, Math.PI, 0)
        ctx.fill()

        // Hair styling (Centered)
        if (isP) {
          // Mohawk style with red gradient spikes centered
          const hairGrad = ctx.createLinearGradient(hx - 15, hy - 25, hx + 15, hy - 5)
          hairGrad.addColorStop(0, "#ef4444")
          hairGrad.addColorStop(0.5, "#b91c1c")
          hairGrad.addColorStop(1, "#1e293b")
          ctx.fillStyle = hairGrad
          ctx.beginPath()
          ctx.moveTo(hx - 12, hy - r + 3)
          ctx.lineTo(hx - 16, hy - r - 5)
          ctx.lineTo(hx - 8, hy - r + 1)
          ctx.lineTo(hx - 6, hy - r - 10)
          ctx.lineTo(hx - 2, hy - r + 2)
          ctx.lineTo(hx, hy - r - 12)
          ctx.lineTo(hx + 2, hy - r + 2)
          ctx.lineTo(hx + 6, hy - r - 10)
          ctx.lineTo(hx + 8, hy - r + 1)
          ctx.lineTo(hx + 16, hy - r - 5)
          ctx.lineTo(hx + 12, hy - r + 3)
          ctx.closePath()
          ctx.fill()
        } else {
          // Curly bot hair centered
          ctx.fillStyle = "#2d1b06"
          ctx.beginPath()
          ctx.arc(hx - 12, hy - 14, 8, 0, Math.PI * 2)
          ctx.arc(hx - 6, hy - 19, 9, 0, Math.PI * 2)
          ctx.arc(hx, hy - 21, 10, 0, Math.PI * 2)
          ctx.arc(hx + 6, hy - 19, 9, 0, Math.PI * 2)
          ctx.arc(hx + 12, hy - 14, 8, 0, Math.PI * 2)
          ctx.fill()

          // Retro sweatband centered
          ctx.fillStyle = "#ffffff"
          ctx.beginPath()
          ctx.ellipse(hx, hy - 10, 18, 4.5, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = "#3b82f6"
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.ellipse(hx, hy - 10, 18, 4.5, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.restore()
      }

      const drawPlayerFoot = (p: any, isP: boolean) => {
        const kickDir = isP ? 30 : -30

        const drawSingleShoe = (fx: number, fy: number, isKickingLeg: boolean, faceRight: boolean) => {
          ctx.save()
          
          // Outer gradient
          const shoeGrad = ctx.createLinearGradient(fx - 13, fy - 8, fx + 13, fy + 6)
          if (isP) {
            if (isKickingLeg) {
              shoeGrad.addColorStop(0, "#facc15")
              shoeGrad.addColorStop(1, "#f97316")
            } else {
              shoeGrad.addColorStop(0, "#ca8a04")
              shoeGrad.addColorStop(1, "#b45309")
            }
          } else {
            if (isKickingLeg) {
              shoeGrad.addColorStop(0, "#10b981")
              shoeGrad.addColorStop(1, "#06b6d4")
            } else {
              shoeGrad.addColorStop(0, "#047857")
              shoeGrad.addColorStop(1, "#0891b2")
            }
          }

          ctx.fillStyle = shoeGrad
          ctx.beginPath()
          // Heel contour
          ctx.moveTo(fx - (faceRight ? 12 : -12), fy - 6)
          // Ankle opening
          ctx.lineTo(fx - (faceRight ? 6 : -6), fy - 10)
          ctx.lineTo(fx + (faceRight ? 3 : -3), fy - 7)
          // Toe
          ctx.lineTo(fx + (faceRight ? 13 : -13), fy - 1)
          ctx.lineTo(fx + (faceRight ? 14 : -14), fy + 4)
          ctx.lineTo(fx - (faceRight ? 13 : -13), fy + 5)
          ctx.closePath()
          ctx.fill()

          // Brand stripes (3 white lines)
          ctx.strokeStyle = "rgba(255,255,255,0.85)"
          ctx.lineWidth = 1.6
          ctx.beginPath()
          const stripeOffset = faceRight ? -2 : 2
          ctx.moveTo(fx + stripeOffset, fy - 4)
          ctx.lineTo(fx + stripeOffset - (faceRight ? 4 : -4), fy + 2)
          ctx.moveTo(fx + stripeOffset + (faceRight ? 3 : -3), fy - 2)
          ctx.lineTo(fx + stripeOffset - (faceRight ? 1 : -1), fy + 4)
          ctx.stroke()

          // Laces
          ctx.strokeStyle = "#ffffff"
          ctx.lineWidth = 1.2
          ctx.beginPath()
          const laceX = fx + (faceRight ? 6 : -6)
          ctx.moveTo(laceX - 3, fy - 5)
          ctx.lineTo(laceX + 3, fy - 2)
          ctx.moveTo(laceX - 2, fy - 7)
          ctx.lineTo(laceX + 4, fy - 4)
          ctx.stroke()

          // Outsole bottom
          ctx.fillStyle = "#1e293b"
          ctx.fillRect(fx - 13, fy + 4, 26, 3)

          // Pul/Studs (5 studs)
          ctx.fillStyle = "#ffffff"
          for (let sx = fx - 10; sx <= fx + 10; sx += 5) {
            ctx.beginPath()
            ctx.arc(sx, fy + 8, 1.5, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }

        if (isP) {
          // Player:
          // Left foot (Support): on the left, Y = ground, faces LEFT
          const fxSupport = p.x - 10
          const fySupport = p.y + 20
          drawSingleShoe(fxSupport, fySupport, false, false)

          // Right foot (Kicking): on the right, Y = kick offset, faces RIGHT
          const fxKicking = p.x + 12 + (p.kickProgress * kickDir)
          const fyKicking = p.y + 20 - (p.kickProgress * 8)
          drawSingleShoe(fxKicking, fyKicking, true, true)
        } else {
          // Bot:
          // Left foot (Kicking): on the left, Y = kick offset, faces LEFT
          const fxKicking = p.x - 12 + (p.kickProgress * kickDir)
          const fyKicking = p.y + 20 - (p.kickProgress * 8)
          drawSingleShoe(fxKicking, fyKicking, true, false)

          // Right foot (Support): on the right, Y = ground, faces RIGHT
          const fxSupport = p.x + 10
          const fySupport = p.y + 20
          drawSingleShoe(fxSupport, fySupport, false, true)
        }
      }

      // Draw Player 1
      drawPlayerJersey(player, true)
      drawCaricatureHead(player, true)
      drawPlayerFoot(player, true)

      // Draw Bot
      drawPlayerJersey(bot, false)
      drawCaricatureHead(bot, false)
      drawPlayerFoot(bot, false)

      // Draw Ball
      const drawBall = () => {
        ctx.save()
        ctx.translate(ball.x, ball.y)
        ctx.rotate(ball.angle)

        // Spherical shadow/shading gradient
        const ballGrad = ctx.createRadialGradient(-ball.radius * 0.35, -ball.radius * 0.35, ball.radius * 0.1, 0, 0, ball.radius)
        ballGrad.addColorStop(0, "#ffffff")
        ballGrad.addColorStop(0.2, "#f8fafc")
        ballGrad.addColorStop(0.75, "#e2e8f0")
        ballGrad.addColorStop(1, "#94a3b8")
        ctx.fillStyle = ballGrad

        ctx.beginPath()
        ctx.arc(0, 0, ball.radius, 0, Math.PI * 2)
        ctx.fill()

        // Soccer Ball pentagons
        ctx.fillStyle = "#0f172a"
        ctx.strokeStyle = "rgba(15, 23, 42, 0.75)"
        ctx.lineWidth = 1.2

        const pR = ball.radius * 0.45
        ctx.beginPath()
        for (let i = 0; i < 5; i++) {
          const a = (Math.PI * 2 * i) / 5 - Math.PI / 10
          const px = Math.cos(a) * pR
          const py = Math.sin(a) * pR
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Contoured panel lines
        for (let i = 0; i < 5; i++) {
          const a = (Math.PI * 2 * i) / 5 - Math.PI / 10
          const px = Math.cos(a) * pR
          const py = Math.sin(a) * pR
          ctx.beginPath()
          ctx.moveTo(px, py)
          const edgeX = Math.cos(a) * ball.radius
          const edgeY = Math.sin(a) * ball.radius
          ctx.quadraticCurveTo(px * 1.25, py * 1.25, edgeX, edgeY)
          ctx.stroke()
        }

        // Glossy shine overlay
        const glassGrad = ctx.createLinearGradient(0, -ball.radius, 0, ball.radius)
        glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.35)")
        glassGrad.addColorStop(0.4, "rgba(255, 255, 255, 0)")
        glassGrad.addColorStop(1, "rgba(0, 0, 0, 0.05)")
        ctx.fillStyle = glassGrad
        ctx.beginPath()
        ctx.arc(0, 0, ball.radius, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }
      drawBall()

      // Draw Goalposts ON TOP of players/ball
      drawGoalPost(true)
      drawGoalPost(false)

      // Goal celebration overlay
      if (goalMessage) {
        ctx.fillStyle = "rgba(0,0,0,0.45)"
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = "#facc15"
        ctx.font = "900 24px sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(goalMessage.toUpperCase(), canvas.width/2, canvas.height/2)
      }

      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop)
  }, [handleScoreSubmit, difficulty])

  const startGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.soccerEnergyCost ?? 10
    if (localEnergy < cost) {
      toast.error(`Butuh minimal ${cost} energi!`)
      return
    }

    // Limit check for Easy & Normal difficulties
    if (difficulty === "easy" || difficulty === "normal") {
      const today = new Date().toDateString()
      const key = `cuanbola_plays_${today}`
      const currentPlays = parseInt(localStorage.getItem(key) || "0", 10)
      if (currentPlays >= 5) {
        toast.error("Jatah harian bermain tingkat Easy & Normal sudah habis (maksimal 5x sehari)!")
        return
      }
      localStorage.setItem(key, (currentPlays + 1).toString())
      setPlaysToday(currentPlays + 1)
    }

    setLocalEnergy(prev => prev - cost)
    setIsPlaying(true)
    setModalType(null)
    setGameResult(null)
    GameAudio.playClick()
    setTimeout(initGame, 100)
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20">
      {/* Header */}
      <div className="bg-slate-900 border border-white/5 rounded-lg p-4 sm:p-4 text-slate-200 shadow-xl mb-6 flex items-center justify-between gap-2 sm:gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-slate-9000/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => {
              if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
              router.push("/dashboard/game")
            }}
            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer shrink-0 border border-white/5"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate text-slate-200">
              <Trophy size={18} className="text-emerald-400 shrink-0" /> Cuan Bola
            </h1>
            <p className="text-[9px] sm:text-[10px] text-slate-500 truncate">
              Gerakan karikaturmu, tendang bola dan cetak gol terbanyak!
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="bg-slate-900 border border-white/5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap text-slate-300">
            <BatteryCharging size={14} className="text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black leading-none">{localEnergy}</span>
            <span className="text-[9px] sm:text-[10px] text-slate-400 leading-none">/ {config?.energyMax}</span>
          </div>
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="p-2 rounded-lg bg-slate-700 hover:bg-slate-200 text-slate-650 cursor-pointer shrink-0 border border-white/5 transition-colors"
          >
            {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-white/5 rounded-lg p-2.5 sm:p-4 shadow-xl flex flex-col items-center min-h-[440px] relative overflow-hidden">
        {/* Lobby Start View */}
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-12 gap-4 w-full">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Trophy size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-slate-200 mb-2">Cuan Bola</h2>
              <p className="text-[12px] text-slate-500 max-w-sm px-4">
                Mainkan bola 1vs1 melawan Bot! Gunakan tombol arah kiri/kanan untuk bergerak, atas untuk lompat, dan spasi untuk menendang bola.
              </p>
            </div>

            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.soccerEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            
            {/* Pilihan Kesulitan */}
            <div className="flex flex-col items-center gap-2">
              <p className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Tingkat Kesulitan</p>
              <div className="flex bg-slate-700 p-1 rounded-lg border border-white/5">
                {(["easy", "normal", "hard"] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => {
                      setDifficulty(level)
                      GameAudio.playClick()
                    }}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                      difficulty === level
                        ? level === "easy"
                          ? "bg-emerald-600 text-white shadow-md"
                          : level === "normal"
                          ? "bg-amber-600 text-white shadow-md"
                          : "bg-rose-600 text-white shadow-md"
                        : "text-slate-500 hover:text-slate-850"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Informasi Kuota Bermain */}
            <div className="text-center">
              {difficulty === "hard" ? (
                <p className="text-[11px] text-amber-400 font-extrabold uppercase tracking-wider">
                  Jatah Harian: Tanpa Batas
                </p>
              ) : (
                <p className={`text-[11px] font-extrabold uppercase tracking-wider ${
                  playsToday >= 5 ? "text-rose-600 font-black" : "text-emerald-400"
                }`}>
                  Sisa Jatah Harian (Easy/Normal): {Math.max(0, 5 - playsToday)} / 5
                </p>
              )}
            </div>

            <button
              onClick={startGame}
              disabled={localEnergy < (config?.soccerEnergyCost ?? 10) || ((difficulty === "easy" || difficulty === "normal") && playsToday >= 5)}
              className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px] uppercase tracking-wider"
            >
              Mulai Main
            </button>
          </div>
        )}

        {/* Active Gameplay */}
        {isPlaying && (
          <div className="flex flex-col items-center gap-4 w-full">
            {/* HUD Status Bar */}
            <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-lg flex items-center justify-between text-white text-xs font-bold shadow-inner">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/100/100/100/100/100/100" />
                <span>ANDA: <span className="text-emerald-400 font-black">{playerScore}</span></span>
              </div>
              <div className="px-3 py-1 bg-slate-900 rounded-lg text-amber-400 font-black tracking-widest text-[11px]">
                {timeLeft} DETIK
              </div>
              <div className="flex items-center gap-2">
                <span>BOT: <span className="text-emerald-450 font-black">{botScore}</span></span>
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500/100/100/100/100/100/100" />
              </div>
            </div>

            {/* Logical canvas scaling aspect-ratio */}
            <canvas
              ref={canvasRef}
              className="rounded-lg border border-slate-800 bg-slate-950 w-full max-w-4xl aspect-[3/2]"
              style={{ touchAction: "none" }}
            />

            {/* Mobile Touch Gamepad Controller (Arcade Box Style) */}
            {isMobileDevice && (
              <div className="w-full max-w-md mx-auto mt-3 bg-slate-900 border-t-2 border-amber-500/50 rounded-lg p-4 shadow-[0_8px_20px_rgba(0,0,0,0.8)] flex items-center justify-between gap-4 select-none relative overflow-visible">
                {/* Neon Grid Accents / Cabinet Decals */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500 opacity-80 rounded-b-md" />
                
                {/* Lollipop Joystick (Left Side) */}
                <div className="flex flex-col items-center gap-1.5 pl-2">
                  <div className="text-[9px] text-slate-500 font-black tracking-widest uppercase">Joystick P1</div>
                  
                  {/* Joystick Outer Ring Base */}
                  <div 
                    ref={joystickRef}
                    onTouchStart={handleJoystickTouch}
                    onTouchMove={handleJoystickTouch}
                    onTouchEnd={handleJoystickEnd}
                    className="w-24 h-24 rounded-full bg-gradient-to-b from-slate-950 via-slate-800 to-slate-950 border-4 border-slate-700 shadow-[0_8px_16px_rgba(0,0,0,0.6),inset_0_4px_8px_rgba(0,0,0,0.9)] flex items-center justify-center relative touch-none select-none overflow-visible cursor-pointer"
                  >
                    {/* Inner Joystick Well */}
                    <div className="w-16 h-16 rounded-full bg-black shadow-[inset_0_4px_12px_rgba(0,0,0,0.95)] border border-slate-900 flex items-center justify-center overflow-visible">
                      {/* Black Dust Washer Disc */}
                      <div 
                        className="absolute w-11 h-11 rounded-full bg-slate-900 border border-slate-850 shadow-md transition-transform duration-75"
                        style={{ 
                          transform: `translateX(${joystickX * 0.4}px) translateY(${Math.abs(joystickX) * 0.1}px)` 
                        }}
                      />
                      
                      {/* Shaft & Ball pivot assembly */}
                      <div 
                        className="absolute bottom-8 origin-bottom flex flex-col items-center pointer-events-none"
                        style={{ 
                          transform: `translateX(${joystickX}px) rotate(${joystickX * 0.7}deg)`,
                          height: '40px',
                        }}
                      >
                        {/* Metal Chrome Shaft */}
                        <div className="w-2 h-8 bg-gradient-to-r from-slate-400 via-slate-100 to-slate-500 shadow-inner rounded-t-sm" />
                        
                        {/* Red Lollipop Top Ball */}
                        <div className="absolute -top-4 w-9 h-9 rounded-full bg-gradient-to-tr from-rose-900 via-rose-600 to-rose-400 shadow-[inset_-2px_-2px_6px_rgba(0,0,0,0.8),inset_2px_2px_4px_rgba(255,255,255,0.6),0_4px_6px_rgba(0,0,0,0.6)] flex items-center justify-center">
                          {/* Specular light highlight */}
                          <div className="absolute top-1.5 left-1.5 w-2.5 h-1.2 bg-white/60 rounded-full rotate-[-30deg]" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cabinet Brand / Center Accent */}
                <div className="hidden sm:flex flex-col items-center justify-center text-center opacity-40">
                  <div className="text-[10px] text-amber-500 font-extrabold tracking-widest leading-none mb-1">MESIN ARCADE</div>
                  <div className="text-[8px] text-slate-500 font-black tracking-wider leading-none">INSERT COIN P1</div>
                </div>

                {/* 3D Mechanical Push Buttons (Right Side) */}
                <div className="flex items-center gap-4 pr-2">
                  {/* Jump Action Button (Green Plunger) */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="text-[9px] text-emerald-500/70 font-black tracking-wider uppercase">Lompat</div>
                    {/* Bezel housing */}
                    <div className="w-14 h-14 rounded-full bg-slate-950 border-[4px] border-slate-800 shadow-[0_4px_6px_rgba(0,0,0,0.6)] flex items-center justify-center relative p-0.5 select-none overflow-visible">
                      <button
                        onTouchStart={() => { mobileInput.current.jump = true }}
                        onTouchEnd={() => { mobileInput.current.jump = false }}
                        className="w-full h-full rounded-full bg-gradient-to-tr from-emerald-800 via-emerald-500 to-emerald-400 border-b-[4px] border-emerald-950 active:border-b-0 active:translate-y-[3px] shadow-[inset_0_2px_3px_rgba(255,255,255,0.4),0_3px_6px_rgba(16,185,129,0.3)] flex items-center justify-center text-white font-black text-[9px] tracking-wider select-none cursor-pointer uppercase touch-none active:scale-[0.98] transition-transform"
                      >
                        A
                      </button>
                    </div>
                  </div>

                  {/* Kick Action Button (Red Plunger) */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="text-[9px] text-rose-500/70 font-black tracking-wider uppercase">Tendang</div>
                    {/* Bezel housing */}
                    <div className="w-14 h-14 rounded-full bg-slate-950 border-[4px] border-slate-800 shadow-[0_4px_6px_rgba(0,0,0,0.6)] flex items-center justify-center relative p-0.5 select-none overflow-visible">
                      <button
                        onTouchStart={() => { mobileInput.current.kick = true }}
                        onTouchEnd={() => { mobileInput.current.kick = false }}
                        className="w-full h-full rounded-full bg-gradient-to-tr from-rose-800 via-rose-500 to-rose-400 border-b-[4px] border-rose-950 active:border-b-0 active:translate-y-[3px] shadow-[inset_0_2px_3px_rgba(255,255,255,0.4),0_3px_6px_rgba(244,63,94,0.3)] flex items-center justify-center text-white font-black text-[9px] tracking-wider select-none cursor-pointer uppercase touch-none active:scale-[0.98] transition-transform"
                      >
                        B
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* GameOver View */}
        {modalType === "gameover" && gameResult && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4 z-30">
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 text-center max-w-xs w-full shadow-2xl">
              <Trophy size={40} className="text-amber-500 mx-auto mb-3" />
              <h3 className="text-lg font-black text-slate-200 mb-1">Hasil Tandingan!</h3>
              <p className="text-[12px] text-slate-500 mb-4">{gameResult.message}</p>
              
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-slate-900 border border-white/5 rounded-lg p-3">
                  <p className="text-[9px] text-slate-400 uppercase font-black">Gol Anda</p>
                  <p className="text-lg font-black text-slate-200">{playerScore}</p>
                </div>
                <div className="bg-slate-900 border border-white/5 rounded-lg p-3">
                  <p className="text-[9px] text-slate-400 uppercase font-black">Hadiah</p>
                  <p className="text-lg font-black text-amber-400 font-extrabold">{formatCurrency(gameResult.reward)}</p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
                    if (config?.adUrl) { window.open(config.adUrl, "_blank") }
                    localStorage.removeItem("game_pending_ad")
                  }
                  setModalType(null)
                  setIsPlaying(false)
                }}
                className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer uppercase tracking-wider"
              >
                Main Lagi
              </button>
              <button
                onClick={() => {
                  if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
                  router.push("/dashboard/game")
                }}
                className="w-full py-2 text-[12px] text-slate-500 font-bold hover:text-slate-200 cursor-pointer uppercase tracking-wider"
              >
                ← Hub Game
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
