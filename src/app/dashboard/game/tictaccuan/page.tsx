"use client"
import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { GameAudio } from "../_shared/GameAudio"
import { Grid3X3, ArrowLeft, BatteryCharging, Volume2, VolumeX, Trophy } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

type Difficulty = "easy" | "medium" | "hard"
type CellValue = "X" | "O" | ""
type GameState = "idle" | "playing" | "gameover"

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6]             // diagonals
]

export default function TicTacCuanPage() {
  const router = useRouter()
  const { config, localEnergy, setLocalEnergy, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  const [difficulty, setDifficulty] = useState<Difficulty>("medium")
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(""))
  const [turn, setTurn] = useState<"player" | "bot">("player")
  const [winner, setWinner] = useState<"player" | "bot" | "draw" | null>(null)
  const [gameState, setGameState] = useState<GameState>("idle")
  const [gameResult, setGameResult] = useState<{ score: number; reward: number; xp: number; message: string; isLimitReached: boolean } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])

  const checkWinner = (currentBoard: CellValue[]): "player" | "bot" | "draw" | null => {
    for (const pattern of WIN_PATTERNS) {
      const [a, b, c] = pattern
      if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
        return currentBoard[a] === "X" ? "player" : "bot"
      }
    }
    if (currentBoard.every(cell => cell !== "")) return "draw"
    return null
  }

  const handleGameEnd = useCallback(async (result: "player" | "bot" | "draw") => {
    setWinner(result)
    setGameState("gameover")

    let score = 0
    if (result === "player") {
      score = 50
      GameAudio.playWin()
    } else if (result === "draw") {
      score = 20
      GameAudio.playTick()
    } else {
      score = 0
      GameAudio.playExplode()
    }

    setSubmitting(true)
    const res = await submitScore("tictactoe", score)
    setSubmitting(false)
    if (res) {
      setGameResult(res)
      if (typeof window !== "undefined" && config?.replayAd) {
        localStorage.setItem("game_pending_ad", "true")
      }
    }
  }, [submitScore, config?.replayAd])

  const minimax = (tempBoard: CellValue[], depth: number, isMaximizing: boolean): number => {
    const result = checkWinner(tempBoard)
    if (result === "bot") return 10 - depth
    if (result === "player") return depth - 10
    if (result === "draw") return 0

    if (isMaximizing) {
      let bestScore = -Infinity
      for (let i = 0; i < 9; i++) {
        if (tempBoard[i] === "") {
          tempBoard[i] = "O"
          const score = minimax(tempBoard, depth + 1, false)
          tempBoard[i] = ""
          bestScore = Math.max(score, bestScore)
        }
      }
      return bestScore
    } else {
      let bestScore = Infinity
      for (let i = 0; i < 9; i++) {
        if (tempBoard[i] === "") {
          tempBoard[i] = "X"
          const score = minimax(tempBoard, depth + 1, true)
          tempBoard[i] = ""
          bestScore = Math.min(score, bestScore)
        }
      }
      return bestScore
    }
  }

  const findWinningOrBlockingMove = (currentBoard: CellValue[], mark: CellValue): number => {
    for (const pattern of WIN_PATTERNS) {
      const [a, b, c] = pattern
      const vals = [currentBoard[a], currentBoard[b], currentBoard[c]]
      const markCount = vals.filter(v => v === mark).length
      const emptyCount = vals.filter(v => v === "").length
      if (markCount === 2 && emptyCount === 1) {
        if (currentBoard[a] === "") return a
        if (currentBoard[b] === "") return b
        if (currentBoard[c] === "") return c
      }
    }
    return -1
  }

  const findBestMinimaxMove = (currentBoard: CellValue[]): number => {
    let bestScore = -Infinity
    let move = -1
    for (let i = 0; i < 9; i++) {
      if (currentBoard[i] === "") {
        currentBoard[i] = "O"
        const score = minimax(currentBoard, 0, false)
        currentBoard[i] = ""
        if (score > bestScore) {
          bestScore = score
          move = i
        }
      }
    }
    return move
  }

  const triggerBotMove = (currentBoard: CellValue[]) => {
    let bestMove = -1
    if (difficulty === "easy") {
      const emptyIndices = currentBoard.map((c, i) => c === "" ? i : -1).filter(i => i !== -1)
      if (emptyIndices.length > 0) {
        bestMove = emptyIndices[Math.floor(Math.random() * emptyIndices.length)]
      }
    } else if (difficulty === "medium") {
      // Try to win first
      bestMove = findWinningOrBlockingMove(currentBoard, "O")
      // Then try to block player
      if (bestMove === -1) {
        bestMove = findWinningOrBlockingMove(currentBoard, "X")
      }
      // Otherwise move randomly
      if (bestMove === -1) {
        const emptyIndices = currentBoard.map((c, i) => c === "" ? i : -1).filter(i => i !== -1)
        if (emptyIndices.length > 0) {
          bestMove = emptyIndices[Math.floor(Math.random() * emptyIndices.length)]
        }
      }
    } else {
      // Minimax
      bestMove = findBestMinimaxMove(currentBoard)
    }

    if (bestMove !== -1) {
      const newBoard = [...currentBoard]
      newBoard[bestMove] = "O"
      setBoard(newBoard)

      const winResult = checkWinner(newBoard)
      if (winResult) {
        handleGameEnd(winResult)
      } else {
        setTurn("player")
      }
    }
  }

  const handleCellClick = (idx: number) => {
    if (gameState !== "playing" || board[idx] !== "" || turn !== "player" || winner) return
    GameAudio.playClick()

    const newBoard = [...board]
    newBoard[idx] = "X"
    setBoard(newBoard)

    const winResult = checkWinner(newBoard)
    if (winResult) {
      handleGameEnd(winResult)
    } else {
      setTurn("bot")
      setTimeout(() => triggerBotMove(newBoard), 600)
    }
  }

  const startGame = () => {
    if (typeof window !== "undefined" && config?.replayAd && localStorage.getItem("game_pending_ad") === "true") {
      if (config?.adUrl) { window.open(config.adUrl, "_blank") }
      localStorage.removeItem("game_pending_ad")
    }
    const cost = config?.tictactoeEnergyCost ?? 10
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)
    setBoard(Array(9).fill(""))
    setTurn("player")
    setWinner(null)
    setGameResult(null)
    setGameState("playing")
    GameAudio.playClick()
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20">
      <div className="bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-800/40 rounded-lg p-4 sm:p-4 text-white shadow-xl mb-6 flex items-center justify-between gap-2 sm:gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button onClick={() => router.push("/dashboard/game")} className="p-2 rounded-lg bg-emerald-800/50 hover:bg-emerald-700/50 text-emerald-300 transition-colors cursor-pointer shrink-0"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black flex items-center gap-2 truncate"><Grid3X3 size={18} className="text-emerald-400 shrink-0" /> Tic-Tac-Cuan</h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-300/70 truncate">Main Tic-Tac-Toe lawan Bot AI!</p>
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
        {gameState === "idle" && (
          <div className="flex flex-col items-center justify-center h-full py-12 gap-4 w-full max-w-xs">
            <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Grid3X3 size={40} className="text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-black text-white mb-2">Tic-Tac-Cuan</h2>
              <p className="text-[12px] text-slate-400">Pilih tingkat kesulitan bot dan kalahkan dia untuk mendapatkan reward! Menang = 50 skor, Seri = 20 skor, Kalah = 0 skor.</p>
            </div>
            
            <div className="w-full flex flex-col gap-2">
              <label className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Kesulitan Bot</label>
              <div className="grid grid-cols-3 gap-2 bg-slate-900 border border-emerald-900/20 p-1 rounded-lg">
                {(["easy", "medium", "hard"] as Difficulty[]).map(d => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                      difficulty === d ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {d === "easy" ? "Mudah" : d === "medium" ? "Sedang" : "Sulit"}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 flex items-center justify-between w-64 shadow-sm w-full">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
                  <BatteryCharging size={20} className="text-emerald-400" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest leading-none mb-1">Biaya Masuk</p>
                  <p className="text-sm font-black text-slate-200">{config?.tictactoeEnergyCost ?? 10} Energi</p>
                </div>
              </div>
              <div className="text-right border-l border-white/5 pl-4">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none mb-1">Sisa Energi</p>
                <p className="text-sm font-black text-slate-300">{localEnergy}</p>
              </div>
            </div>

            <button onClick={startGame} disabled={localEnergy < (config?.tictactoeEnergyCost ?? 10)} className="w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer text-[13px]">
              ▶ Mulai Bermain
            </button>
          </div>
        )}

        {gameState === "playing" && (
          <div className="flex flex-col items-center gap-4 w-full">
            <div className="flex justify-between items-center w-full max-w-[400px]">
              <span className="text-[11px] font-bold text-emerald-400 uppercase">Giliran: <span className="text-white capitalize">{turn === "player" ? "Pemain (X)" : "Bot AI (O)"}</span></span>
              <span className="text-[11px] font-bold text-slate-500 uppercase">Tingkat: {difficulty === "easy" ? "Mudah" : difficulty === "medium" ? "Sedang" : "Sulit"}</span>
            </div>

            <div className="grid grid-cols-3 gap-3 p-3 bg-slate-900 border border-emerald-950 rounded-lg max-w-[400px] w-full aspect-square">
              {board.map((cell, idx) => (
                <button
                  key={idx}
                  onClick={() => handleCellClick(idx)}
                  disabled={cell !== "" || turn !== "player"}
                  className="aspect-square bg-slate-900 border border-emerald-850/20 hover:bg-slate-900/50 hover:border-emerald-700/30 rounded-lg flex items-center justify-center text-5xl font-black transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  <span className={cell === "X" ? "text-emerald-400 drop-shadow-[0_0_10px_#10b981]" : "text-amber-400 drop-shadow-[0_0_10px_#f59e0b]"}>
                    {cell}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {gameState === "gameover" && (
          <div className="flex flex-col items-center justify-center py-12 gap-4 w-full max-w-sm">
            <Trophy size={48} className="text-amber-400 animate-pulse" />
            <div className="text-center">
              <h2 className="text-xl font-black text-white capitalize mb-1">
                {winner === "player" ? "Kamu Menang!" : winner === "draw" ? "Hasil Seri!" : "Kamu Kalah!"}
              </h2>
              <p className="text-[12px] text-slate-400">
                {winner === "player" ? "Luar biasa! Bot berhasil kamu taklukkan." : winner === "draw" ? "Kekuatan seimbang! Coba lagi." : "Jangan berkecil hati. Bot AI ini sangat tangguh."}
              </p>
            </div>

            {submitting ? (
              <p className="text-[11px] text-emerald-400 font-semibold animate-pulse mt-4">Menyimpan skor...</p>
            ) : gameResult && (
              <div className="w-full bg-slate-900/40 border border-emerald-850/20 rounded-lg p-4 text-center animate-fade-in">
                <p className="text-[11px] text-slate-400 font-medium mb-3">{gameResult.message}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-900/60 rounded-lg p-3">
                    <p className="text-[9px] text-slate-500 uppercase">Skor</p>
                    <p className="text-lg font-black text-white">{gameResult.score}</p>
                  </div>
                  <div className="bg-slate-900/60 rounded-lg p-3">
                    <p className="text-[9px] text-slate-500 uppercase">Hadiah</p>
                    <p className="text-lg font-black text-amber-400">{formatCurrency(gameResult.reward)}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="w-full flex flex-col gap-2 mt-4">
              <button onClick={startGame} disabled={localEnergy < (config?.tictactoeEnergyCost ?? 10)} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-lg text-[12px] shadow-md cursor-pointer hover:opacity-90 disabled:opacity-40">
                Main Lagi
              </button>
              <button onClick={() => setGameState("idle")} className="w-full py-2 bg-slate-900 text-slate-300 font-bold rounded-lg text-[12px] border border-emerald-950 cursor-pointer hover:bg-slate-700">
                Ganti Kesulitan
              </button>
              <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[11px] text-slate-400 font-semibold cursor-pointer">
                ← Kembali ke Hub
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
