"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { Grid3X3, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Coins, Banknote, Gem, Crown, Star } from "lucide-react"

type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

const MATCH_ITEMS = ["coin", "cash", "diamond", "crown", "apple"]
const renderTileIcon = (type: string) => {
  switch (type) {
    case "coin":
      return <Coins className="text-amber-400 w-6 h-6 animate-pulse" />
    case "cash":
      return <Banknote className="text-emerald-400 w-6 h-6" />
    case "diamond":
      return <Gem className="text-cyan-400 w-6 h-6" />
    case "crown":
      return <Crown className="text-yellow-400 w-6 h-6" />
    case "apple":
      return <Star className="text-rose-400 w-6 h-6" fill="currentColor" />
    default:
      return null
  }
}

const GRID_SIZE = 36
const GRID_WIDTH = 6

export default function CuanMatchPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  const [isPlaying, setIsPlaying] = useState(false)
  const [matchGrid, setMatchGrid] = useState<string[]>([])
  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(null)
  const [movesLeft, setMovesLeft] = useState(15)
  const [matchScore, setMatchScore] = useState(0)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const scoreRef = useRef(0)
  const [hasRevived, setHasRevived] = useState(false)
  const [refillState, setRefillState] = useState<"idle"|"cooldown"|"claimable">("idle")
  const [cooldownLeft, setCooldownLeft] = useState(0)
  const cooldownRef = useRef<NodeJS.Timeout | null>(null)
  const submittingRef = useRef(false)
  const resumeGameCallback = useRef<(() => void) | null>(null)

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => () => {
    if (cooldownRef.current) clearInterval(cooldownRef.current)
  }, [])

  const handleSubmitScore = useCallback(async (score: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    const result = await submitScore("match", score)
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
    setIsPlaying(false)
    setModalType(null)
  }, [])

  const checkMatches = (grid: string[]): number[] => {
    const matches = new Set<number>()
    // Horizontal check
    for (let i = 0; i < GRID_SIZE; i++) {
      if (i % GRID_WIDTH < GRID_WIDTH - 2) {
        if (grid[i] && grid[i] === grid[i + 1] && grid[i] === grid[i + 2]) {
          matches.add(i)
          matches.add(i + 1)
          matches.add(i + 2)
        }
      }
    }
    // Vertical check
    for (let i = 0; i < GRID_SIZE - 2 * GRID_WIDTH; i++) {
      if (grid[i] && grid[i] === grid[i + GRID_WIDTH] && grid[i] === grid[i + 2 * GRID_WIDTH]) {
        matches.add(i)
        matches.add(i + GRID_WIDTH)
        matches.add(i + 2 * GRID_WIDTH)
      }
    }
    return Array.from(matches)
  }

  const processMatches = (currentGrid: string[], matchIndices: number[], currentScoreVal: number) => {
    const gridCopy = [...currentGrid]
    GameAudio.playWin()
    const scoreGain = Math.floor(matchIndices.length * (10 / 3))
    const newScoreVal = currentScoreVal + scoreGain
    setMatchScore(newScoreVal)
    scoreRef.current = newScoreVal

    // Clear matched items
    matchIndices.forEach(idx => { gridCopy[idx] = "" })

    // Drop items above
    for (let col = 0; col < GRID_WIDTH; col++) {
      let emptySlots = 0
      for (let row = GRID_WIDTH - 1; row >= 0; row--) {
        const idx = row * GRID_WIDTH + col
        if (gridCopy[idx] === "") {
          emptySlots++
        } else if (emptySlots > 0) {
          gridCopy[idx + emptySlots * GRID_WIDTH] = gridCopy[idx]
          gridCopy[idx] = ""
        }
      }
      // Fill empty top rows
      for (let row = 0; row < emptySlots; row++) {
        const idx = row * GRID_WIDTH + col
        gridCopy[idx] = MATCH_ITEMS[Math.floor(Math.random() * MATCH_ITEMS.length)]
      }
    }

    setMatchGrid(gridCopy)

    // Check again for cascade matches
    setTimeout(() => {
      const nextMatches = checkMatches(gridCopy)
      if (nextMatches.length > 0) {
        processMatches(gridCopy, nextMatches, newScoreVal)
      }
    }, 400)
  }

  const handleTileClick = (index: number) => {
    if (movesLeft <= 0 || submittingRef.current) return
    GameAudio.playClick()

    if (selectedTileIndex === null) {
      setSelectedTileIndex(index)
    } else {
      const prevIdx = selectedTileIndex
      const isAdjacent =
        (index === prevIdx - 1 && index % GRID_WIDTH !== GRID_WIDTH - 1) ||
        (index === prevIdx + 1 && index % GRID_WIDTH !== 0) ||
        index === prevIdx - GRID_WIDTH ||
        index === prevIdx + GRID_WIDTH

      if (isAdjacent) {
        const gridCopy = [...matchGrid]
        const temp = gridCopy[prevIdx]
        gridCopy[prevIdx] = gridCopy[index]
        gridCopy[index] = temp

        const matches = checkMatches(gridCopy)
        if (matches.length > 0) {
          // Valid move
          const nextMoves = movesLeft - 1
          setMovesLeft(nextMoves)

          let potentialNewScore = matchScore
          processMatches(gridCopy, matches, potentialNewScore)

          if (nextMoves <= 0) {
            // Wait for cascades, then end game
            setTimeout(() => {
              const finalScore = scoreRef.current
              if (!hasRevived) {
                setModalType("revive")
                resumeGameCallback.current = () => {
                  setHasRevived(true)
                  setMovesLeft(5)
                  setModalType(null)
                }
              } else {
                handleSubmitScore(finalScore)
              }
            }, 1000)
          }
        } else {
          toast.error("Gerakan tidak menghasilkan kecocokan!")
          const nextMoves = movesLeft - 1
          setMovesLeft(nextMoves)
          if (nextMoves <= 0) {
            setTimeout(() => {
              const finalScore = scoreRef.current
              if (!hasRevived) {
                setModalType("revive")
                resumeGameCallback.current = () => {
                  setHasRevived(true)
                  setMovesLeft(5)
                  setModalType(null)
                }
              } else {
                handleSubmitScore(finalScore)
              }
            }, 1000)
          }
        }
      }
      setSelectedTileIndex(null)
    }
  }

  const startGame = () => {
    const cost = config?.matchEnergyCost ?? 15
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }

    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) {
        window.open(config.adUrl, "_blank")
      }
      localStorage.removeItem("game_pending_ad")
    }

    setLocalEnergy(prev => prev - cost)
    setMatchScore(0)
    scoreRef.current = 0
    setMovesLeft(15)
    setHasRevived(false)
    setModalType(null)
    setGameResult(null)
    setIsPlaying(true)
    GameAudio.playClick()

    // Generate grid
    let newGrid: string[] = []
    const fillRandom = () => {
      const arr: string[] = []
      for (let i = 0; i < GRID_SIZE; i++) {
        arr.push(MATCH_ITEMS[Math.floor(Math.random() * MATCH_ITEMS.length)])
      }
      return arr
    }
    newGrid = fillRandom()

    // Clear pre-existing matches
    let matchesFound = true
    while (matchesFound) {
      matchesFound = false
      for (let i = 0; i < GRID_SIZE; i++) {
        if (i % GRID_WIDTH < GRID_WIDTH - 2) {
          if (newGrid[i] === newGrid[i + 1] && newGrid[i] === newGrid[i + 2]) {
            newGrid[i] = MATCH_ITEMS[(MATCH_ITEMS.indexOf(newGrid[i]) + 1) % MATCH_ITEMS.length]
            matchesFound = true
          }
        }
        if (i < GRID_SIZE - 2 * GRID_WIDTH) {
          if (newGrid[i] === newGrid[i + GRID_WIDTH] && newGrid[i] === newGrid[i + 2 * GRID_WIDTH]) {
            newGrid[i] = MATCH_ITEMS[(MATCH_ITEMS.indexOf(newGrid[i]) + 2) % MATCH_ITEMS.length]
            matchesFound = true
          }
        }
      }
    }
    setMatchGrid(newGrid)
    setSelectedTileIndex(null)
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
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Grid3X3 size={18} className="text-emerald-400 shrink-0" /> Cuan Match</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Susun 3 koin atau simbol sama!</p>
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

      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center min-h-[450px] relative overflow-hidden">
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-16 gap-4">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <Grid3X3 size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Cuan Match</h2>
              <p className="text-[12px] text-slate-400 max-w-xs">Tukar ubin yang berdekatan untuk mencocokkan 3 atau lebih simbol yang sama dalam 15 langkah. Kumpulkan poin maksimal!</p>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.matchEnergyCost ?? 15} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>
            <button onClick={startGame} disabled={localEnergy < (config?.matchEnergyCost ?? 15)} className="px-8 py-3 bg-gradient-to-r from-violet-500 to-violet-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">
              Mulai Main
            </button>
          </div>
        )}

        {isPlaying && (
          <div className="flex flex-col items-center gap-4 w-full">
            <div className="flex items-center justify-between w-full max-w-2xl px-2">
              <span className="text-sm text-emerald-400 font-bold">Skor: {matchScore}</span>
              <span className="text-sm text-amber-400 font-bold">Langkah: {movesLeft}</span>
            </div>
            <div className="grid grid-cols-6 gap-2 p-2 bg-slate-950/80 border border-emerald-800/30 rounded-lg w-full max-w-2xl select-none justify-items-center">
              {matchGrid.map((tile, idx) => {
                const isSelected = selectedTileIndex === idx
                return (
                  <button
                    key={idx}
                    onClick={() => handleTileClick(idx)}
                    className={`h-12 w-12 sm:h-16 sm:w-16 rounded-lg flex items-center justify-center text-2xl sm:text-3xl transition-all border active:scale-90 cursor-pointer ${
                      isSelected
                        ? "bg-emerald-500/100/100/100/100/100/100/30 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                        : "bg-slate-900 border-emerald-950/30 hover:bg-slate-900 hover:border-emerald-800/20"
                    }`}
                  >
                    {renderTileIcon(tile)}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Revive Modal (Moves) */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-lg p-4">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-lg font-black text-white mb-1">Langkah Habis!</h3>
              <p className="text-[12px] text-slate-400 mb-2">Skor kamu saat ini: <span className="text-emerald-400 font-bold">{matchScore}</span></p>
              <p className="text-[11px] text-slate-500 mb-5">Tonton 1 iklan untuk mendapatkan <span className="text-emerald-400 font-bold">+5 langkah tambahan</span>!</p>
              {refillState === "idle" && (
                <>
                  <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Tonton & Klaim +5 Langkah</button>
                  <button onClick={() => handleSubmitScore(matchScore)} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">Selesai & Kirim Skor</button>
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
              <button
                onClick={() => {
                  if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
                    if (config?.adUrl) {
                      window.open(config.adUrl, "_blank")
                    }
                    localStorage.removeItem("game_pending_ad")
                  }
                  setModalType(null)
                  setIsPlaying(false)
                }}
                className="w-full py-2.5 bg-gradient-to-r from-violet-500 to-violet-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer"
              >
                Main Lagi
              </button>
              <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">← Kembali ke Hub</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
