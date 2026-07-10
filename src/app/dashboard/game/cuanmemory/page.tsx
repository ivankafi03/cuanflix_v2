"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { Brain, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy, Sparkles, Timer, Coins, Banknote, Gem, Crown, ShoppingBag, Gift, Flame, Zap, Leaf, Apple, CircleDot, Cookie, Pizza, Star } from "lucide-react"

type Difficulty = "easy" | "medium" | "hard"
type ModalType = "revive" | "gameover" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

interface CardItem {
  id: number
  value: string
  isFlipped: boolean
  isMatched: boolean
}

const MEMORY_ITEMS = ["coin", "cash", "diamond", "crown", "bag", "trophy", "gift", "fire", "bolt", "clover", "apple", "kiwi", "donut", "pizza", "star"]

const renderCardIcon = (type: string) => {
  switch (type) {
    case "coin":
      return <Coins className="text-amber-400 w-8 h-8" />
    case "cash":
      return <Banknote className="text-emerald-450 w-8 h-8" />
    case "diamond":
      return <Gem className="text-cyan-400 w-8 h-8" />
    case "crown":
      return <Crown className="text-yellow-400 w-8 h-8" />
    case "bag":
      return <ShoppingBag className="text-indigo-400 w-8 h-8" />
    case "trophy":
      return <Trophy className="text-amber-500 w-8 h-8" />
    case "gift":
      return <Gift className="text-pink-400 w-8 h-8" />
    case "fire":
      return <Flame className="text-orange-500 w-8 h-8" />
    case "bolt":
      return <Zap className="text-yellow-300 w-8 h-8 animate-pulse" fill="currentColor" />
    case "clover":
      return <Leaf className="text-emerald-500 w-8 h-8" />
    case "apple":
      return <Apple className="text-red-500 w-8 h-8" fill="currentColor" />
    case "kiwi":
      return <CircleDot className="text-lime-500 w-8 h-8" />
    case "donut":
      return <Cookie className="text-amber-400 w-8 h-8" />
    case "pizza":
      return <Pizza className="text-yellow-500 w-8 h-8" />
    case "star":
      return <Star className="text-fuchsia-400 w-8 h-8" fill="currentColor" />
    default:
      return null
  }
}


export default function CuanMemoryPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  const [isPlaying, setIsPlaying] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty>("easy")
  const [cards, setCards] = useState<CardItem[]>([])
  const [selectedIndices, setSelectedIndices] = useState<number[]>([])
  const [timeLeft, setTimeLeft] = useState(60)
  const [score, setScore] = useState(0)
  const [shuffleTimer, setShuffleTimer] = useState(20)
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const [pendingScore, setPendingScore] = useState(0)
  const [hasRevived, setHasRevived] = useState(false)
  const [refillState, setRefillState] = useState<"idle"|"cooldown"|"claimable">("idle")
  const [cooldownLeft, setCooldownLeft] = useState(0)

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const cooldownRef = useRef<NodeJS.Timeout | null>(null)
  const submittingRef = useRef(false)
  const resumeGameCallback = useRef<(() => void) | null>(null)

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (cooldownRef.current) clearInterval(cooldownRef.current)
  }, [])

  const handleSubmitScore = useCallback(async (finalScore: number) => {
    if (submittingRef.current) return
    submittingRef.current = true
    const result = await submitScore("memory", finalScore)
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
    if (timerRef.current) clearInterval(timerRef.current)
  }, [])

  const generateCards = (diff: Difficulty) => {
    let pairCount = 6
    if (diff === "medium") pairCount = 10
    if (diff === "hard") pairCount = 15

    const items = MEMORY_ITEMS.slice(0, pairCount)
    const cardPool = [...items, ...items]

    // Shuffle pool
    const shuffledPool = cardPool
      .map((val, idx) => ({ val, rand: Math.random(), originalIdx: idx }))
      .sort((a, b) => a.rand - b.rand)
      .map((item, index) => ({
        id: index,
        value: item.val,
        isFlipped: false,
        isMatched: false
      }))

    setCards(shuffledPool)
    setSelectedIndices([])
  }

  const startGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.memoryEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)

    let duration = 60
    if (difficulty === "medium") duration = 90
    if (difficulty === "hard") duration = 120

    setTimeLeft(duration)
    setShuffleTimer(20)
    setScore(0)
    setHasRevived(false)
    setModalType(null)
    setGameResult(null)
    generateCards(difficulty)
    setIsPlaying(true)
    GameAudio.playClick()

    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!)
          setTimeout(() => {
            handleTimeOut()
          }, 0)
          return 0
        }
        return prev - 1
      })

      // Hard difficulty shuffle every 20 seconds
      if (difficulty === "hard") {
        setShuffleTimer(st => {
          if (st <= 1) {
            setTimeout(() => {
              shuffleRemainingCards()
              toast.success("Kartu diacak kembali!")
            }, 0)
            return 20
          }
          return st - 1
        })
      }
    }, 1000)
  }

  const handleTimeOut = () => {
    setPendingScore(score)
    if (!hasRevived) {
      setModalType("revive")
      resumeGameCallback.current = () => {
        setHasRevived(true)
        setTimeLeft(30)
        setModalType(null)
        // Resume timer
        timerRef.current = setInterval(() => {
          setTimeLeft(prev => {
            if (prev <= 1) {
              clearInterval(timerRef.current!)
              setTimeout(() => {
                handleSubmitScore(score)
              }, 0)
              return 0
            }
            return prev - 1
          })
        }, 1000)
      }
    } else {
      handleSubmitScore(score)
    }
  }

  const shuffleRemainingCards = () => {
    setCards(prevCards => {
      // Find indices of unmatched cards
      const unmatched = prevCards.filter(c => !c.isMatched)
      const matched = prevCards.filter(c => c.isMatched)

      // Shuffle unmatched values
      const shuffledUnmatched = unmatched
        .map(c => ({ value: c.value, rand: Math.random() }))
        .sort((a, b) => a.rand - b.rand)

      let unmatchedIdx = 0
      const newCards = prevCards.map(c => {
        if (c.isMatched) return c
        const randVal = shuffledUnmatched[unmatchedIdx++]
        return {
          ...c,
          value: randVal.value,
          isFlipped: false
        }
      })
      return newCards
    })
    setSelectedIndices([])
  }

  const handleCardClick = (index: number) => {
    if (selectedIndices.length >= 2) return
    const card = cards[index]
    if (card.isFlipped || card.isMatched) return

    GameAudio.playClick()

    // Flip card
    setCards(prev => prev.map((c, i) => i === index ? { ...c, isFlipped: true } : c))
    const nextSelected = [...selectedIndices, index]
    setSelectedIndices(nextSelected)

    if (nextSelected.length === 2) {
      const [firstIdx, secondIdx] = nextSelected
      const firstCard = cards[firstIdx]
      const secondCard = cards[secondIdx]

      if (firstCard.value === secondCard.value) {
        // Match found
        setTimeout(() => {
          setCards(prev => prev.map((c, i) => (i === firstIdx || i === secondIdx) ? { ...c, isMatched: true, isFlipped: true } : c))
          const scoreGain = 10
          setScore(prev => prev + scoreGain)
          setSelectedIndices([])
          GameAudio.playWin()

          // Check if all matched
          setCards(latestCards => {
            const allMatched = latestCards.every(c => c.isMatched || c.id === firstCard.id || c.id === secondCard.id)
            if (allMatched) {
              clearInterval(timerRef.current!)
              const finalScore = score + scoreGain + timeLeft * 1 + 50 // +50 perfect bonus
              setScore(finalScore)
              setTimeout(() => handleSubmitScore(finalScore), 800)
            }
            return latestCards
          })
        }, 600)
      } else {
        // No match
        setTimeout(() => {
          setCards(prev => prev.map((c, i) => (i === firstIdx || i === secondIdx) ? { ...c, isFlipped: false } : c))
          setSelectedIndices([])
        }, 1000)
      }
    }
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
          setTimeout(() => {
            setRefillState("idle")
            if (resumeGameCallback.current) resumeGameCallback.current()
          }, 0)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  // Set card size styling based on difficulty grid
  const getGridCols = () => {
    if (difficulty === "easy") return "grid-cols-4"
    if (difficulty === "medium") return "grid-cols-5"
    return "grid-cols-6"
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20 select-none">
      {/* Header HUD */}
      <div className="bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-800/40 rounded-lg p-4 sm:p-4 text-white shadow-xl mb-6 flex items-center justify-between gap-2 sm:gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button onClick={() => { stopGame(); router.push("/dashboard/game") }} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 transition-colors cursor-pointer shrink-0"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Brain size={18} className="text-emerald-400 shrink-0" /> Cuan Memory</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 font-medium truncate">Temukan gambar pasangan kartu yang sama!</p>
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

      {/* Main Game Screen */}
      <div className="bg-gradient-to-b from-slate-900 to-emerald-950/80 border border-emerald-800/40 rounded-lg p-4 shadow-xl flex flex-col items-center min-h-[460px] relative overflow-hidden">
        {!isPlaying && !modalType && (
          <div className="flex flex-col items-center justify-center h-full py-10 gap-4 w-full">
            <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-fuchsia-500 to-fuchsia-700 flex items-center justify-center shadow-lg shadow-fuchsia-500/30">
              <Brain size={32} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Cuan Memory</h2>
              <p className="text-[12px] text-slate-400 max-w-sm px-4">Buka kartu dua-dua dan cari pasangan gambar yang serupa. Semakin cepat selesai, semakin banyak bonus skor!</p>
            </div>

            {/* Difficulty Selector */}
            <div className="flex bg-slate-950/80 p-1.5 border border-emerald-800/20 rounded-lg gap-1.5">
              {(["easy", "medium", "hard"] as Difficulty[]).map(d => (
                <button
                  key={d}
                  onClick={() => { setDifficulty(d); GameAudio.playClick() }}
                  className={`px-4 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                    difficulty === d
                      ? "bg-gradient-to-r from-fuchsia-500 to-fuchsia-600 text-white shadow-md"
                      : "text-slate-400 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  {d === "easy" ? "Mudah (3x4)" : d === "medium" ? "Sedang (4x5)" : "Sulit (5x6)"}
                </button>
              ))}
            </div>

            {difficulty === "hard" && (
              <div className="bg-amber-500/100/100/100/100/100/100/10 border border-amber-500/20 rounded-lg p-3 text-center max-w-xs">
                <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider flex items-center justify-center gap-1">Mode Sulit</p>
                <p className="text-[9px] text-slate-400 mt-1">Kartu yang belum cocok akan diacak (shuffle) ulang secara otomatis setiap 20 detik!</p>
              </div>
            )}

            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-500" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.memoryEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>

            <button onClick={startGame} disabled={localEnergy < (config?.memoryEnergyCost ?? 10)} className="px-8 py-3 bg-gradient-to-r from-fuchsia-500 to-fuchsia-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">
              Mulai Main
            </button>
          </div>
        )}

        {isPlaying && (
          <div className="flex flex-col items-center gap-4 w-full">
            {/* Top HUD */}
            <div className="flex items-center justify-between w-full max-w-2xl px-2">
              <span className="text-[12px] text-slate-400 font-bold">Skor: <span className="text-emerald-400">{score}</span></span>
              {difficulty === "hard" && (
                <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1 animate-pulse">
                  Acak ulang: {shuffleTimer}s
                </span>
              )}
              <span className="text-[12px] text-slate-400 font-bold flex items-center gap-1">
                <Timer size={12} className="text-fuchsia-400" /> Waktu: <span className="text-white">{timeLeft}s</span>
              </span>
            </div>

            {/* Cards Grid */}
            <div className={`grid ${getGridCols()} gap-2.5 p-3 bg-slate-950/80 border border-emerald-800/20 rounded-lg w-full max-w-2xl`}>
              {cards.map((card, idx) => {
                const showItem = card.isFlipped || card.isMatched
                return (
                  <div
                    key={card.id}
                    onClick={() => handleCardClick(idx)}
                    className="aspect-[4/5] relative cursor-pointer [perspective:1000px] select-none"
                  >
                    <div
                      className={`relative w-full h-full text-center transition-transform duration-500 [transform-style:preserve-3d] ${
                        showItem ? "[transform:rotateY(180deg)]" : ""
                      }`}
                    >
                      {/* Card Back */}
                      <div className="absolute inset-0 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center text-[10px] text-slate-600 [backface-visibility:hidden] hover:border-fuchsia-500/50 shadow-inner">
                        <div className="w-8 h-8 rounded-lg bg-slate-950 flex items-center justify-center font-bold text-fuchsia-500 border border-fuchsia-500/10">CF</div>
                      </div>

                      {/* Card Front */}
                      <div className="absolute inset-0 bg-gradient-to-b from-slate-800 to-slate-900 border border-fuchsia-500/30 rounded-lg flex items-center justify-center text-2xl [backface-visibility:hidden] [transform:rotateY(180deg)] shadow-lg">
                        {renderCardIcon(card.value)}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Revive Modal */}
        {modalType === "revive" && (
          <div className="absolute inset-0 bg-black/75 flex items-center justify-center rounded-lg p-4 z-10">
            <div className="bg-slate-900 border border-emerald-700/40 rounded-lg p-4 text-center max-w-xs w-full">
              <h3 className="text-base font-black text-white mb-1">Waktu Habis!</h3>
              <p className="text-[12px] text-slate-400 mb-2">Skor kamu saat ini: <span className="text-emerald-400 font-bold">{pendingScore}</span></p>
              <p className="text-[11px] text-slate-500 mb-4">Tonton 1 iklan sponsor untuk mendapatkan <span className="text-emerald-400 font-bold">+30 detik tambahan</span>!</p>
              {refillState === "idle" && (
                <>
                  <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[13px] mb-2 cursor-pointer">Tonton & Klaim +30s</button>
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
              <h3 className="text-base font-black text-white mb-1">Hasil Permainan!</h3>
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
                }} className="w-full py-2.5 bg-gradient-to-r from-fuchsia-500 to-fuchsia-600 text-white font-black rounded-lg text-[12px] mb-2 cursor-pointer">Main Lagi</button>
              <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[12px] text-slate-400 cursor-pointer">← Kembali ke Hub</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
