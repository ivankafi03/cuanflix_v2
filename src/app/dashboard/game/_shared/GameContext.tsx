"use client"

import { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from "react"
import { useSession } from "next-auth/react"
import { usePathname, useRouter } from "next/navigation"
import toast from "react-hot-toast"
import type { GameConfig, GameStatus, GameResult } from "./types"

interface GameContextValue {
  session: any
  config: GameConfig | null
  status: GameStatus | null
  localEnergy: number
  setLocalEnergy: (val: number | ((prev: number) => number)) => void
  userBalance: number
  setUserBalance: (val: number) => void
  loading: boolean
  fetchData: () => Promise<void>
  submitScore: (gameType: string, score: number) => Promise<GameResult | null>
  startGameSession: (gameType: string) => Promise<string | null>
  activeGameToken: string | null
  submittingScore: boolean
  audioEnabled: boolean
  setAudioEnabled: (v: boolean) => void
  isMobileDevice: boolean
}

const GameContext = createContext<GameContextValue | null>(null)

export function useGameContext() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error("useGameContext must be used within GameProvider")
  return ctx
}

function getGameTypeFromPathname(pathname: string): string | null {
  if (!pathname) return null
  const parts = pathname.split("/")
  const lastPart = parts[parts.length - 1]
  
  if (lastPart === "cuantap") return "tap"
  if (lastPart === "cuancatch") return "catch"
  if (lastPart === "cuanrunner") return "runner"
  if (lastPart === "cuanmatch") return "match"
  if (lastPart === "flappycuan") return "flappy"
  if (lastPart === "ularcuan") return "snake"
  if (lastPart === "cuanspace") return "space"
  if (lastPart === "cuanjump") return "jump"
  if (lastPart === "cuantower") return "tower"
  if (lastPart === "tictaccuan") return "tictactoe"
  if (lastPart === "cuanmemory") return "memory"
  if (lastPart === "cuanbreaker") return "breaker"
  if (lastPart === "cuanarcher") return "archer"
  if (lastPart === "cuanbola") return "soccer"
  if (lastPart === "cuanbolts") return "bolts"
  if (lastPart === "cuancrash") return "crash"
  if (lastPart === "cuanhit") return "hit"
  if (lastPart === "cuanplinko") return "plinko"
  if (lastPart === "cuanpoker") return "poker"
  
  return null
}

export function GameProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const [config, setConfig] = useState<GameConfig | null>(null)
  const [status, setStatus] = useState<GameStatus | null>(null)
  const [localEnergy, setLocalEnergy] = useState(0)
  const [userBalance, setUserBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [isMobileDevice, setIsMobileDevice] = useState(false)
  const [submittingScore, setSubmittingScore] = useState(false)
  const [activeGameToken, setActiveGameToken] = useState<string | null>(null)

  const isGameActiveRef = useRef(false)
  const trustedInputCountRef = useRef(0)
  const activeGameTokenRef = useRef<string | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const checkMobile = () => {
        const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera
        const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i
        const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0
        setIsMobileDevice(mobileRegex.test(userAgent) || hasTouch)
      }
      checkMobile()
      window.addEventListener("resize", checkMobile)
      return () => window.removeEventListener("resize", checkMobile)
    }
  }, [])

  // Hook up global capturing-phase event listeners to track user input
  useEffect(() => {
    const handleInput = (e: Event) => {
      if (!isGameActiveRef.current) return
      if (e.isTrusted) {
        trustedInputCountRef.current += 1
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("keydown", handleInput, { capture: true })
      window.addEventListener("mousedown", handleInput, { capture: true })
      window.addEventListener("mousemove", handleInput, { capture: true })
      window.addEventListener("touchstart", handleInput, { capture: true })
      window.addEventListener("touchmove", handleInput, { capture: true })
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("keydown", handleInput, { capture: true })
        window.removeEventListener("mousedown", handleInput, { capture: true })
        window.removeEventListener("mousemove", handleInput, { capture: true })
        window.removeEventListener("touchstart", handleInput, { capture: true })
        window.removeEventListener("touchmove", handleInput, { capture: true })
      }
    }
  }, [])

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/user/game/status")
      if (!res.ok) throw new Error("Gagal memuat status game")
      const data = await res.json()
      setConfig(data.config)
      setStatus(data.status)
      setLocalEnergy(data.status.energy)
      setUserBalance(data.status.balance || 0)
    } catch (err) {
      console.error(err)
      toast.error("Gagal sinkronisasi data game")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const startGameSession = useCallback(async (gameType: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/user/game/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameType })
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.message || "Gagal memulai sesi game")
        if (res.status === 400 && data.message?.includes("Energi Anda tidak cukup")) {
          router.push("/dashboard/game/refill")
        }
        return null
      }
      
      setActiveGameToken(data.token)
      activeGameTokenRef.current = data.token
      isGameActiveRef.current = true
      trustedInputCountRef.current = 0
      return data.token
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Gagal memulai sesi game")
      return null
    }
  }, [])

  // Auto-trigger game session start on page load
  useEffect(() => {
    const gameType = getGameTypeFromPathname(pathname)
    if (gameType) {
      startGameSession(gameType).catch(console.error)
    }
  }, [pathname, startGameSession])

  const submitScore = useCallback(async (gameType: string, score: number): Promise<GameResult | null> => {
    setSubmittingScore(true)
    isGameActiveRef.current = false // Stop telemetry
    try {
      const currentToken = activeGameTokenRef.current
      const res = await fetch("/api/user/game/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType,
          score,
          token: currentToken,
          trustedInputCount: trustedInputCountRef.current
        })
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.message || "Gagal menyimpan skor")
        return null
      }

      const result: GameResult = {
        score,
        reward: data.reward,
        xp: data.xp,
        message: data.message,
        isLimitReached: data.isLimitReached
      }

      setUserBalance(data.newBalance)
      setStatus(prev => prev ? ({
        ...prev,
        energy: data.newEnergy,
        earnedToday: prev.earnedToday + data.reward
      }) : prev)
      setLocalEnergy(data.newEnergy)

      // Fetch a new token immediately for the next game round
      const nextGameType = getGameTypeFromPathname(window.location.pathname)
      if (nextGameType) {
        startGameSession(nextGameType).catch(console.error)
      }

      return result
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Gagal menyimpan skor permainan")
      await fetchData()
      return null
    } finally {
      setSubmittingScore(false)
      setActiveGameToken(null)
      activeGameTokenRef.current = null
      trustedInputCountRef.current = 0
    }
  }, [fetchData, startGameSession])

  return (
    <GameContext.Provider value={{
      session, config, status, localEnergy, setLocalEnergy,
      userBalance, setUserBalance, loading, fetchData,
      submitScore, startGameSession, activeGameToken, submittingScore,
      audioEnabled, setAudioEnabled, isMobileDevice
    }}>
      {children}
    </GameContext.Provider>
  )
}
