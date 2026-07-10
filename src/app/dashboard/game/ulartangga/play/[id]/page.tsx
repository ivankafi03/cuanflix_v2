"use client"

import { use, useState, useEffect, useMemo, useRef } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { Smartphone, RefreshCw, Trophy, ArrowLeft, Shuffle } from "lucide-react"
import Link from "next/link"

// Seeded pseudo-random number generator (mulberry32) for deterministic board layout per match
function seededRng(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Convert match ID string into a numeric seed
function idToSeed(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) {
    h = (Math.imul(31, h) + id.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

// Generate a randomized board layout (snakes + ladders) given a seed.
// Uses visual row logic: row 0 = bottom (squares 1-10), row 9 = top (squares 91-100).
// Constraint: every snake/ladder must span at least MIN_SPAN rows vertically,
// so no horizontal or nearly-horizontal snakes/ladders are ever placed.
function generateBoardEffects(seed: number): Record<number, number> {
  const rng = seededRng(seed)
  const effects: Record<number, number> = {}
  const usedSquares = new Set<number>([1, 100]) // start and finish are never used
  const MIN_SPAN = 3  // minimum vertical row span for any snake or ladder

  // Row of a square: 0 = bottom (sq 1-10), 9 = top (sq 91-100)
  const rowOf = (sq: number) => Math.floor((sq - 1) / 10)

  // Visual display column of a square (accounts for zigzag layout)
  const visualColOf = (sq: number) => {
    const zb = sq - 1
    const row = Math.floor(zb / 10)
    const offset = zb % 10
    return row % 2 === 0 ? offset : 9 - offset
  }

  const tryAdd = (from: number, to: number): boolean => {
    if (from < 2 || from > 99 || to < 2 || to > 99) return false
    if (usedSquares.has(from) || usedSquares.has(to)) return false
    // Enforce minimum vertical span (row difference)
    if (Math.abs(rowOf(from) - rowOf(to)) < MIN_SPAN) return false
    // Avoid extreme horizontal angle: limit horizontal visual distance
    if (Math.abs(visualColOf(from) - visualColOf(to)) > 7) return false
    usedSquares.add(from)
    usedSquares.add(to)
    effects[from] = to
    return true
  }

  // ── Ladders: bottom row → top row (at least MIN_SPAN rows apart) ──────────
  // fromRow drawn from 0..5, toRow from fromRow+MIN_SPAN..min(8, fromRow+6)
  let cnt = 0, att = 0
  while (cnt < 7 && att < 600) {
    att++
    const fromRow = Math.floor(rng() * 6)                        // 0..5
    const maxSpan = Math.min(6, 8 - fromRow)
    if (maxSpan < MIN_SPAN) continue
    const span    = MIN_SPAN + Math.floor(rng() * (maxSpan - MIN_SPAN + 1))
    const toRow   = fromRow + span                               // always > fromRow
    const from    = fromRow * 10 + Math.floor(rng() * 10) + 1
    const to      = toRow   * 10 + Math.floor(rng() * 10) + 1
    // from < to is guaranteed since toRow > fromRow (all squares in a higher row
    // are strictly greater in number than all squares in a lower row)
    if (tryAdd(from, to)) cnt++
  }

  // ── Snakes: top row → bottom row (at least MIN_SPAN rows apart) ───────────
  // fromRow drawn from MIN_SPAN..8, toRow from 0..fromRow-MIN_SPAN
  cnt = 0; att = 0
  while (cnt < 7 && att < 600) {
    att++
    const fromRow = MIN_SPAN + Math.floor(rng() * (9 - MIN_SPAN)) // 3..8
    const maxToRow = fromRow - MIN_SPAN                           // at most fromRow-3
    const toRow   = Math.floor(rng() * (maxToRow + 1))           // 0..maxToRow
    const from    = fromRow * 10 + Math.floor(rng() * 10) + 1
    const to      = toRow   * 10 + Math.floor(rng() * 10) + 1
    // from > to is guaranteed since fromRow > toRow
    if (tryAdd(from, to)) cnt++
  }

  return effects
}

const getCoords = (square: number) => {
  const zeroBased = square - 1
  const row = Math.floor(zeroBased / 10)
  const isRowOdd = row % 2 !== 0
  const col = isRowOdd ? 9 - (zeroBased % 10) : zeroBased % 10
  return { x: col, y: 9 - row }
}

interface MatchState {
  id: string
  creatorId: string
  joinerId: string | null
  wagerAmount: string
  status: "WAITING" | "PLAYING" | "FINISHED" | "CANCELLED"
  creatorPos: number
  joinerPos: number
  currentTurnId: string
  diceHistory: string
  winnerId: string | null
  creator: { id: string; name: string; avatar: string | null }
  joiner: { id: string; name: string; avatar: string | null; email: string } | null
  winner: { id: string; name: string } | null
  chatHistory?: string
}
export default function UlarTanggaPlay({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data: session } = useSession()
  const currentUserId = session?.user?.id

  const [match, setMatch] = useState<MatchState | null>(null)
  const [loading, setLoading] = useState(true)
  const [rolling, setRolling] = useState(false)
  const [botRolling, setBotRolling] = useState(false)
  const [fakeDice, setFakeDice] = useState(1)
  const [showDiceOverlay, setShowDiceOverlay] = useState(false)
  
  // Chat States
  const [chatMessage, setChatMessage] = useState("")
  const [sendingChat, setSendingChat] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)

  const loadMatchRef = useRef<((force?: boolean) => Promise<void>) | null>(null)
  useEffect(() => {
    loadMatchRef.current = loadMatch
  })

  const [diceAnimationCoords, setDiceAnimationCoords] = useState({
    startX: "50%",
    startY: "-100px",
    bounce1X: "40%",
    bounce1Y: "40%",
    midX: "45%",
    midY: "30%",
    bounce2X: "55%",
    bounce2Y: "50%",
    slideX: "58%",
    slideY: "48%",
    endX: "60%",
    endY: "55%"
  })

  const randomizeDiceCoords = () => {
    const endX = 30 + Math.random() * 40
    const endY = 30 + Math.random() * 40
    
    const startX = Math.random() < 0.5 ? -20 : 120
    const startY = -40

    const bounce1X = startX + (endX - startX) * 0.4 + (Math.random() - 0.5) * 15
    const bounce1Y = startY + (endY - startY) * 0.4 + (Math.random() - 0.5) * 15

    const midX = startX + (endX - startX) * 0.6 + (Math.random() - 0.5) * 10
    const midY = startY + (endY - startY) * 0.6 - (10 + Math.random() * 15)

    const bounce2X = startX + (endX - startX) * 0.8 + (Math.random() - 0.5) * 10
    const bounce2Y = startY + (endY - startY) * 0.8 + (Math.random() - 0.5) * 10

    const slideX = endX - 5 + Math.random() * 10
    const slideY = endY - 5 + Math.random() * 10

    setDiceAnimationCoords({
      startX: `${startX}%`,
      startY: `${startY}%`,
      bounce1X: `${bounce1X}%`,
      bounce1Y: `${bounce1Y}%`,
      midX: `${midX}%`,
      midY: `${midY}%`,
      bounce2X: `${bounce2X}%`,
      bounce2Y: `${bounce2Y}%`,
      slideX: `${slideX}%`,
      slideY: `${slideY}%`,
      endX: `${endX}%`,
      endY: `${endY}%`
    })
  }

  // Generate board layout once from match ID (deterministic for both players)
  const boardEffects = useMemo(() => generateBoardEffects(idToSeed(id)), [id])

  const loadMatch = async (force: boolean = false) => {
    if (!force && (rolling || botRolling)) return
    try {
      const res = await fetch(`/api/game/ulartangga/match/${id}`)
      const data = await res.json()
      if (res.ok) {
        // If initial load or match state doesn't exist yet, update directly
        if (!match) {
          setMatch(data.match)
          setLoading(false)
          return
        }

        // Compare dice history to see if there is a new roll
        const oldHistory = JSON.parse(match.diceHistory || "[]")
        const newHistory = JSON.parse(data.match.diceHistory || "[]")

        if (!force && newHistory.length > oldHistory.length) {
          const newLogs = newHistory.slice(oldHistory.length)
          const latestLog = newLogs[0]

          // Check if this new roll belongs to the opponent
          const isOpponentRoll = latestLog.userId !== currentUserId

          if (isOpponentRoll) {
            // Yes! The opponent rolled remotely. Trigger local shuffle animation first!
            setRolling(true)

            const animInterval = setInterval(() => {
              setFakeDice(Math.floor(Math.random() * 6) + 1)
            }, 70)

            setTimeout(() => {
              clearInterval(animInterval)
              setFakeDice(latestLog.roll)

              const opponentName = match.creatorId === currentUserId
                ? (match.joiner?.name || "Lawan")
                : match.creator.name

              toast.success(`${opponentName} melempar dadu: ${latestLog.roll}`)
              if (latestLog.effect === "ladder") {
                toast.success(`${opponentName} naik tangga!`)
              } else if (latestLog.effect === "snake") {
                toast.error(`${opponentName} kena ular!`)
              }
              if (latestLog.deported) {
                toast.error(`${opponentName} menabrak Anda! Anda kembali ke petak 1!`)
              }

              // Update state and positions after the animation completes
              setMatch(data.match)
              setRolling(false)
            }, 1200)

            return
          }
        }

        setMatch(data.match)
      } else {
        toast.error(data.message || "Gagal memuat game")
        router.push("/dashboard/game/ulartangga")
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMatch(true)
    const interval = setInterval(() => {
      loadMatchRef.current?.(false)
    }, 1500)
    return () => clearInterval(interval)
  }, [id])

  const chatList = useMemo(() => {
    try {
      return JSON.parse(match?.chatHistory || "[]")
    } catch (e) {
      return []
    }
  }, [match?.chatHistory])

  // Scroll to bottom when message arrives
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: "smooth"
      })
    }
  }, [chatList.length])

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatMessage.trim() || sendingChat) return
    setSendingChat(true)
    try {
      const res = await fetch(`/api/game/ulartangga/match/${id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: chatMessage })
      })
      const data = await res.json()
      if (res.ok) {
        setChatMessage("")
        // Refresh match details immediately
        await loadMatch(true)
      } else {
        toast.error(data.message || "Gagal mengirim pesan")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    } finally {
      setSendingChat(false)
    }
  }

  const isOpponentBot = match?.joiner?.email === "bot@cuanflix.com"
  const showChat = !!(match?.joinerId && !isOpponentBot)

  const renderChatBox = () => {
    if (!showChat) return null

    return (
      <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm flex flex-col h-[320px]">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 shrink-0 flex items-center justify-between">
          <span>Chat Pemain</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/100/100/100/100/100/100 animate-ping" />
        </h3>

        {/* Messages list */}
        <div ref={chatScrollRef} className="flex-1 overflow-y-auto space-y-2 pr-1 mb-3 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
          {chatList.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-[10px] text-slate-400 italic">Belum ada pesan. Mulai obrolan!</p>
            </div>
          ) : (
            chatList.map((chat: any) => {
              const isSelf = chat.senderId === currentUserId
              return (
                <div
                  key={chat.id}
                  className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
                >
                  <span className="text-[8px] text-slate-400 font-semibold mb-0.5 px-1">
                    {chat.senderName}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-1.5 text-[11px] shadow-sm leading-relaxed break-words ${
                      isSelf
                        ? "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-tr-none"
                        : "bg-slate-700 text-slate-300 rounded-tl-none"
                    }`}
                  >
                    {chat.message}
                  </div>
                  <span className="text-[7px] text-slate-300 mt-0.5 px-1">
                    {new Date(chat.createdAt).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              )
            })
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSendChat} className="flex gap-1.5 shrink-0">
          <input
            type="text"
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            placeholder="Ketik pesan..."
            disabled={sendingChat}
            maxLength={200}
            className="flex-1 px-3 py-1.5 text-[11px] bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:border-emerald-500 disabled:opacity-60 transition-colors"
          />
          <button
            type="submit"
            disabled={sendingChat || !chatMessage.trim()}
            className="px-3 py-1.5 bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold text-[11px] rounded-lg shadow-sm transition-all cursor-pointer border-none flex items-center justify-center"
          >
            Kirim
          </button>
        </form>
      </div>
    )
  }

  const handleCancel = async () => {
    if (!match) return
    setLoading(true)
    try {
      const res = await fetch(`/api/game/ulartangga/match/${match.id}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok) {
        toast.success("Room berhasil dibatalkan dan taruhan dikembalikan!")
        router.push("/dashboard/game/ulartangga")
      } else {
        toast.error(data.message || "Gagal membatalkan room")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    } finally {
      setLoading(false)
    }
  }

  const handleForfeit = async () => {
    if (!match) return
    const confirmForfeit = window.confirm(
      "Apakah Anda yakin ingin menyerah? Anda akan dinyatakan kalah dan kehilangan taruhan Anda."
    )
    if (!confirmForfeit) return

    setLoading(true)
    try {
      const res = await fetch(`/api/game/ulartangga/match/${match.id}/forfeit`, { method: "POST" })
      const data = await res.json()
      if (res.ok) {
        toast.success("Anda telah menyerah dari pertandingan.")
        await loadMatch(true)
      } else {
        toast.error(data.message || "Gagal memproses menyerah")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    } finally {
      setLoading(false)
    }
  }

  const handleRollDice = async () => {
    if (!match || rolling || botRolling) return
    setRolling(true)
    randomizeDiceCoords()
    setShowDiceOverlay(true)

    const interval = setInterval(() => {
      setFakeDice(Math.floor(Math.random() * 6) + 1)
    }, 70)

    const startTime = Date.now()
    try {
      const res = await fetch(`/api/game/ulartangga/match/${id}/roll`, { method: "POST" })
      const data = await res.json()

      const elapsed = Date.now() - startTime
      const remaining = Math.max(0, 1200 - elapsed)

      setTimeout(() => {
        clearInterval(interval)
        if (res.ok) {
          setFakeDice(data.roll)
          if (data.effect === "ladder") toast.success("Naik Tangga!")
          else if (data.effect === "snake") toast.error("Kena Ular!")
          if (data.deported) toast.success("Menabrak lawan! Lawan kembali ke petak 1!")
          if (data.isWin) toast.success("Selamat! Anda Menang!")
          loadMatch(true)
        } else {
          toast.error(data.message || "Gagal melempar dadu")
        }
        setRolling(false)
        setTimeout(() => {
          setShowDiceOverlay(false)
        }, 1500)
      }, remaining)

    } catch (err) {
      clearInterval(interval)
      console.error(err)
      toast.error("Kesalahan jaringan")
      setRolling(false)
      setShowDiceOverlay(false)
    }
  }

  // ─── Auto-trigger bot turn ────────────────────────────────────────────────
  // Detect bot turn by email (reliable, not by display name which can change).
  // Fire after a 3-second delay so the player sees their own pawn move first.
  useEffect(() => {
    if (!match || match.status !== "PLAYING") return

    const joiner = match.joiner
    const isBotJoiner = joiner?.email === "bot@cuanflix.com"
    const isBotTurn   = isBotJoiner && match.currentTurnId === joiner?.id
    if (!isBotTurn) return

    // Guard: do not start a second animation while one is already running
    if (botRolling) return

    let animInterval: any = null
    let finishTimeout: any = null

    // Wait 3 seconds to let the player digest their turn before Bot starts
    const delayTimer = setTimeout(() => {
      setBotRolling(true)
      randomizeDiceCoords()
      setShowDiceOverlay(true)

      const startTime = Date.now()
      animInterval = setInterval(() => {
        setFakeDice(Math.floor(Math.random() * 6) + 1)
      }, 70)

      fetch(`/api/game/ulartangga/match/${id}/roll`, { method: "POST" })
        .then(r => r.json())
        .then(data => {
          const elapsed = Date.now() - startTime
          const remaining = Math.max(0, 1200 - elapsed)

          setTimeout(() => {
            if (animInterval) clearInterval(animInterval)
            if (data.roll) setFakeDice(data.roll)
            if (data.effect === "ladder") toast.success("Bot naik tangga!")
            else if (data.effect === "snake") toast.error("Bot kena ular!")
            if (data.deported) toast.error("Bot menabrak Anda! Anda kembali ke petak 1!")
            if (data.isWin) toast.error("Bot menang! Lebih beruntung lain kali.")
            loadMatch(true)

            setBotRolling(false)
            finishTimeout = setTimeout(() => {
              setShowDiceOverlay(false)
            }, 1500)
          }, remaining)
        })
        .catch(err => {
          if (animInterval) clearInterval(animInterval)
          console.error("Bot roll error:", err)
          setBotRolling(false)
          setShowDiceOverlay(false)
        })
    }, 3000)

    return () => {
      clearTimeout(delayTimer)
      if (animInterval) clearInterval(animInterval)
      if (finishTimeout) clearTimeout(finishTimeout)
    }
  // Re-run whenever the active turn changes or game finishes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match?.currentTurnId, match?.status, match?.joiner?.id])

  if (loading && !match) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <RefreshCw size={26} className="animate-spin text-emerald-500" />
        <p className="text-[11px] text-slate-400 font-semibold mt-3">Memuat arena permainan...</p>
      </div>
    )
  }

  if (!match) return null

  // Build cells array for the board grid (top-left = 100, bottom-left = 1)
  const cells: number[] = []
  for (let r = 9; r >= 0; r--) {
    const isRowOdd = r % 2 !== 0
    for (let c = 0; c < 10; c++) {
      const col = isRowOdd ? 9 - c : c
      cells.push(r * 10 + col + 1)
    }
  }

  const logs = JSON.parse(match.diceHistory || "[]").reverse()
  const creatorCoords = getCoords(match.creatorPos)
  const joinerCoords = match.joinerId ? getCoords(match.joinerPos) : null
  const isCurrentTurn = match.currentTurnId === currentUserId
  const opponent = currentUserId === match.creatorId ? match.joiner : match.creator
  const isSameCell = !!(match.joinerId && match.creatorPos === match.joinerPos)

  // ─── SVG Ladder renderer ───────────────────────────────────────────────────
  const renderLadders = () =>
    Object.entries(boardEffects)
      .filter(([s, e]) => Number(e) > Number(s))
      .map(([s, e]) => {
        const c1 = getCoords(Number(s))
        const c2 = getCoords(Number(e))
        const x1 = c1.x * 10 + 5
        const y1 = c1.y * 10 + 5
        const x2 = c2.x * 10 + 5
        const y2 = c2.y * 10 + 5

        const dx = x2 - x1
        const dy = y2 - y1
        const len = Math.sqrt(dx * dx + dy * dy)
        const px = -dy / len
        const py = dx / len
        const w = 1.0  // rail half-width

        // Rails
        const r1 = `M ${x1 + px * w} ${y1 + py * w} L ${x2 + px * w} ${y2 + py * w}`
        const r2 = `M ${x1 - px * w} ${y1 - py * w} L ${x2 - px * w} ${y2 - py * w}`

        // Rungs
        const numRungs = Math.max(3, Math.floor(len / 4))
        const rungs: [number, number, number, number][] = []
        for (let i = 1; i < numRungs; i++) {
          const t = i / numRungs
          const cx = x1 + dx * t
          const cy = y1 + dy * t
          rungs.push([cx + px * w, cy + py * w, cx - px * w, cy - py * w])
        }

        return (
          <g key={`ldr-${s}-${e}`}>
            {/* subtle drop shadow */}
            <path d={r1} fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="0.5" strokeLinecap="round" transform="translate(0.4,0.4)" />
            <path d={r2} fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="0.5" strokeLinecap="round" transform="translate(0.4,0.4)" />
            {/* rails */}
            <path d={r1} fill="none" stroke="#059669" strokeWidth="0.55" strokeLinecap="round" />
            <path d={r2} fill="none" stroke="#059669" strokeWidth="0.55" strokeLinecap="round" />
            {/* rail highlights */}
            <path d={r1} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.18" strokeLinecap="round" />
            <path d={r2} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.18" strokeLinecap="round" />
            {/* rungs */}
            {rungs.map(([ax, ay, bx, by], idx) => (
              <g key={idx}>
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke="rgba(0,0,0,0.1)" strokeWidth="0.45" strokeLinecap="round" transform="translate(0.3,0.3)" />
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#10b981" strokeWidth="0.45" strokeLinecap="round" />
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke="rgba(255,255,255,0.45)" strokeWidth="0.14" strokeLinecap="round" />
              </g>
            ))}
          </g>
        )
      })

  // ─── SVG Snake renderer ────────────────────────────────────────────────────
  const renderSnakes = () =>
    Object.entries(boardEffects)
      .filter(([s, e]) => Number(e) < Number(s))
      .map(([s, e]) => {
        const c1 = getCoords(Number(s))  // head
        const c2 = getCoords(Number(e))  // tail
        const x1 = c1.x * 10 + 5
        const y1 = c1.y * 10 + 5
        const x2 = c2.x * 10 + 5
        const y2 = c2.y * 10 + 5

        const dx = x2 - x1
        const dy = y2 - y1
        const len = Math.sqrt(dx * dx + dy * dy)
        const px = -dy / len
        const py = dx / len
        const freq = len > 35 ? 3 : 2
        const amp = 1.6

        const pts: string[] = []
        const SEGS = 32
        for (let i = 0; i <= SEGS; i++) {
          const t = i / SEGS
          const taper = 1 - t * 0.55  // slight taper toward tail
          const wave = Math.sin(t * Math.PI * freq) * amp * taper
          pts.push(`${x1 + dx * t + px * wave},${y1 + dy * t + py * wave}`)
        }
        const path = `M ${pts.join(" L ")}`

        // Head direction
        const [hx1, hy1] = pts[0].split(",").map(Number)
        const [hx2, hy2] = pts[1].split(",").map(Number)
        const angle = Math.atan2(hy2 - hy1, hx2 - hx1) * (180 / Math.PI) - 90

        return (
          <g key={`snk-${s}-${e}`}>
            {/* shadow */}
            <path d={path} fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(0.4,0.4)" />
            {/* body outline */}
            <path d={path} fill="none" stroke="#991b1b" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            {/* body fill */}
            <path d={path} fill="none" stroke="#ef4444" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" />
            {/* highlight spine */}
            <path d={path} fill="none" stroke="rgba(255,200,200,0.5)" strokeWidth="0.22" strokeLinecap="round" strokeLinejoin="round" />
            {/* head */}
            <g transform={`translate(${x1},${y1}) rotate(${angle})`}>
              <ellipse cx="0" cy="-0.4" rx="1.1" ry="1.0" fill="#dc2626" stroke="#991b1b" strokeWidth="0.25" />
              <circle cx="-0.4" cy="-0.7" r="0.28" fill="#fef08a" />
              <circle cx="0.4" cy="-0.7" r="0.28" fill="#fef08a" />
              <circle cx="-0.4" cy="-0.7" r="0.12" fill="#1e293b" />
              <circle cx="0.4" cy="-0.7" r="0.12" fill="#1e293b" />
              <path d="M 0 -1.4 L 0 -2.4 L -0.45 -3 M 0 -2.4 L 0.45 -3" stroke="#ef4444" strokeWidth="0.22" fill="none" strokeLinecap="round" />
            </g>
            {/* tail tip */}
            <circle cx={x2} cy={y2} r="0.55" fill="#fca5a5" stroke="#991b1b" strokeWidth="0.2" />
          </g>
        )
      })

  // ─── Pawn renderer ─────────────────────────────────────────────────────────
  const renderPawn = (color: "red" | "blue") => {
    const isActive = match.currentTurnId === (color === "red" ? match.creatorId : match.joinerId)
      && match.status === "PLAYING"
    const isMyPawn = color === "red"
      ? (match.creatorId === currentUserId || (session?.user?.name && match.creator.name === session.user.name))
      : (match.joinerId === currentUserId || (session?.user?.name && match.joiner?.name === session.user.name))
    const shouldBounce = isActive && isMyPawn

    const fill = color === "red" ? "#ef4444" : "#3b82f6"
    const fillDark = color === "red" ? "#b91c1c" : "#1d4ed8"
    const fillLight = color === "red" ? "#fca5a5" : "#93c5fd"

    return (
      <svg viewBox="0 0 40 56" className={`w-full h-full drop-shadow-md ${shouldBounce ? "animate-bounce" : ""}`} style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.25))" }}>
        {/* base shadow */}
        <ellipse cx="20" cy="53" rx="11" ry="3" fill="rgba(0,0,0,0.2)" />
        {/* base */}
        <ellipse cx="20" cy="50" rx="12" ry="4" fill={fillDark} />
        <ellipse cx="20" cy="49" rx="11" ry="3.5" fill={fill} />
        <ellipse cx="20" cy="48.5" rx="9" ry="2.5" fill={fillLight} opacity="0.4" />
        {/* cone body */}
        <path d="M 10 48 C 12 42 16 34 17.5 29 L 22.5 29 C 24 34 28 42 30 48 Z" fill={fill} />
        <path d="M 12 47 C 14 42 17 35 18.2 30 L 19.5 30 C 18.5 35 15.5 42 13.5 47 Z" fill={fillLight} opacity="0.45" />
        {/* collar */}
        <ellipse cx="20" cy="28.5" rx="6" ry="2.2" fill={fillDark} />
        <ellipse cx="20" cy="27.8" rx="5.5" ry="1.9" fill={fill} />
        <ellipse cx="20" cy="27.4" rx="4.5" ry="1.4" fill={fillLight} opacity="0.3" />
        {/* head */}
        <circle cx="20" cy="19" r="9" fill={fill} />
        <circle cx="20" cy="19" r="8.5" fill={fill} />
        {/* head highlight */}
        <ellipse cx="17" cy="15.5" rx="3.5" ry="3" fill={fillLight} opacity="0.5" />
        <circle cx="16.5" cy="14.5" r="1.2" fill="white" opacity="0.7" />
      </svg>
    )
  }

  // Pip dot positions for each die face (indices in 3x3 grid 0..8)
  const PIP_MAP: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  }

  // ─── 2D Shuffling Pips Dice ────────────────────────────────────────────────
  const renderDice = (size: number = 60) => {
    const isRolling = rolling || botRolling
    const pips = PIP_MAP[fakeDice] || [4]

    // scale dots size dynamically based on container size
    const dotSize = Math.max(4, Math.floor(size * 0.13))
    const gapSize = Math.max(2, Math.floor(size * 0.08))

    return (
      <div 
        className={`relative flex items-center justify-center mx-auto rounded-lg border-2 border-slate-700 bg-gradient-to-br from-white to-slate-100 shadow-[inset_0_2px_4px_rgba(255,255,255,0.8),0_4px_6px_rgba(0,0,0,0.1)] transition-all select-none p-1.5 ${
          isRolling 
            ? "animate-dice-shake border-emerald-500 bg-emerald-500/100/100/100/100/100/10" 
            : "hover:scale-105"
        }`} 
        style={{ 
          width: size, 
          height: size, 
        }}
      >
        <div 
          className="w-full h-full grid grid-cols-3"
          style={{ gap: `${gapSize}px` }}
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
            <div key={idx} className="flex items-center justify-center">
              {pips.includes(idx) ? (
                <div 
                  className={`rounded-full bg-slate-900 shadow-inner transition-colors duration-200 ${
                    isRolling ? "bg-emerald-600" : ""
                  }`} 
                  style={{ 
                    width: `${dotSize}px`, 
                    height: `${dotSize}px` 
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ─── Board cell type helpers ───────────────────────────────────────────────
  const isLadderBottom = (cell: number) => boardEffects[cell] !== undefined && boardEffects[cell] > cell
  const isSnakeHead   = (cell: number) => boardEffects[cell] !== undefined && boardEffects[cell] < cell

  return (
    <div className="w-full max-w-5xl mx-auto pb-20">
      <style>{`
        @keyframes dice-shake {
          0%, 100% { transform: scale(1.05) rotate(-3deg); }
          50% { transform: scale(1.05) rotate(3deg); }
        }
        .animate-dice-shake {
          animation: dice-shake 0.15s ease-in-out infinite;
        }
      `}</style>
      {/* Back link */}
      <div className="mb-4">
        <Link
          href="/dashboard/game/ulartangga"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-emerald-400 no-underline transition-colors"
        >
          <ArrowLeft size={13} />
          Kembali ke Lobby
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* ── BOARD COLUMN ── */}
        <div className="lg:col-span-2 space-y-4">
          {/* Status bar */}
          <div className="bg-slate-900 border border-white/5 rounded-lg px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Smartphone size={18} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-slate-200">
                  Taruhan: {formatCurrency(parseFloat(match.wagerAmount))}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Pot: <span className="text-emerald-400 font-semibold">{formatCurrency(parseFloat(match.wagerAmount) * 2 * 0.9)}</span>
                  <span className="ml-1 text-slate-300">(komisi 10%)</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                <Shuffle size={11} />
                Papan acak
              </span>
              {match.status === "WAITING" && (
                <span className="text-[9px] font-bold text-amber-400 bg-amber-500/100/100/100/100/100/10 border border-amber-200 px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse">
                  Menunggu Lawan
                </span>
              )}
              {match.status === "PLAYING" && (
                <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/100/100/100/100/100/10 border border-emerald-200 px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Sedang Berlangsung
                </span>
              )}
              {match.status === "FINISHED" && (
                <span className="text-[9px] font-bold text-slate-500 bg-slate-700 border border-white/5 px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Selesai
                </span>
              )}
            </div>
          </div>

          {/* ── GAME BOARD ── */}
          {/*
            IMPORTANT: No padding (p-0) and no gap on the board wrapper so that
            each cell occupies exactly 10% × 10% of the container.
            Pawn positions are computed as multiples of 10%, which would be wrong
            if any padding or inter-cell gap shifted the grid origin.
          */}
          <div className="relative aspect-square w-full lg:max-w-[500px] lg:mx-auto border-2 border-white/5 rounded-lg overflow-hidden shadow-sm">
            {/* Cell grid — absolute inset-0, no gap, so every cell = exactly 10% */}
            <div className="absolute inset-0 grid grid-cols-10 grid-rows-10">
              {cells.map((cell) => {
                const isStart  = cell === 1
                const isFinish = cell === 100
                const hasLadder = isLadderBottom(cell)
                const hasSnake  = isSnakeHead(cell)

                let bg = cell % 2 === 0 ? "bg-slate-900" : "bg-slate-900"
                let textColor = "text-slate-400"
                // Use box-shadow border trick to avoid layout shifts
                let extra = "shadow-[inset_0_0_0_0.5px_rgba(226,232,240,1)]"

                if (isStart)  { bg = "bg-emerald-500/100/100/100/100/100/10";  textColor = "text-emerald-400"; extra = "shadow-[inset_0_0_0_0.5px_rgba(167,243,208,1)]" }
                if (isFinish) { bg = "bg-amber-500/100/100/100/100/100/10";    textColor = "text-amber-400";   extra = "shadow-[inset_0_0_0_0.5px_rgba(252,211,77,1)]" }
                if (hasLadder && !isStart && !isFinish) { bg = "bg-emerald-500/100/100/100/100/100/10/70"; textColor = "text-emerald-500" }
                if (hasSnake  && !isStart && !isFinish) { bg = "bg-red-500/100/100/100/100/100/10/70";     textColor = "text-red-400" }

                return (
                  <div
                    key={cell}
                    className={`relative flex flex-col items-start justify-start p-px overflow-hidden ${bg} ${extra}`}
                  >
                    <span className={`text-[6px] sm:text-[7px] font-bold leading-none ${textColor}`}>
                      {cell}
                    </span>
                    {isFinish && (
                      <span className="text-[4px] font-black text-amber-500 uppercase leading-none">Goal</span>
                    )}
                    {isStart && (
                      <span className="text-[4px] font-black text-emerald-500 uppercase leading-none">Start</span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* SVG overlay for snakes and ladders */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              style={{ zIndex: 5 }}
            >
              {renderLadders()}
              {renderSnakes()}
            </svg>

            {/*
              Pawn positioning:
              - Each cell is exactly 10% × 10% of the board (no padding, no gap).
              - Cell col X starts at X*10%, cell row Y starts at Y*10%.
              - A pawn of size 8% is centered in the cell:
                  left = X*10% + (10%-8%)/2 = X*10% + 1%
                  top  = Y*10% + (10%-8%)/2 = Y*10% + 1%
              - When two pawns share a cell (isSameCell), shrink to 6% and
                offset them side-by-side within the 10% cell.
            */}
            {/* Creator pawn (red) */}
            <div
              className="absolute pointer-events-none transition-all duration-500 ease-out"
              style={{
                zIndex: 10,
                width:  isSameCell ? "6%" : "8%",
                height: isSameCell ? "6%" : "8%",
                left: isSameCell
                  ? `${creatorCoords.x * 10 + 0.5}%`
                  : `${creatorCoords.x * 10 + 1}%`,
                top: isSameCell
                  ? `${creatorCoords.y * 10 + 2}%`
                  : `${creatorCoords.y * 10 + 1}%`,
              }}
            >
              {renderPawn("red")}
            </div>

            {/* Joiner pawn (blue) */}
            {joinerCoords && (
              <div
                className="absolute pointer-events-none transition-all duration-500 ease-out"
                style={{
                  zIndex: 10,
                  width:  isSameCell ? "6%" : "8%",
                  height: isSameCell ? "6%" : "8%",
                  left: isSameCell
                    ? `${joinerCoords.x * 10 + 3.5}%`
                    : `${joinerCoords.x * 10 + 1}%`,
                  top: isSameCell
                    ? `${joinerCoords.y * 10 + 2}%`
                    : `${joinerCoords.y * 10 + 1}%`,
                }}
              >
                {renderPawn("blue")}
              </div>
            )}
        </div>

        {/* Mobile Controller Card (directly below board, visible on mobile/tablet) */}
        {match.status === "PLAYING" && (
          <div className="block lg:hidden bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-4">
              {/* Left Side: 3D Dice */}
              <div 
                className="shrink-0 flex items-center justify-center p-2 bg-slate-900 border border-white/5 rounded-lg" 
                style={{ 
                  width: "76px", 
                  height: "76px", 
                  perspective: "600px", 
                  transformStyle: "preserve-3d" 
                }}
              >
                {renderDice(52)}
              </div>

              {/* Right Side: Actions / Status */}
              <div className="flex-1 min-w-0">
                {isCurrentTurn ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-emerald-400 font-bold">Giliran Anda</p>
                    <button
                      onClick={handleRollDice}
                      disabled={rolling || botRolling}
                      className="w-full py-2.5 bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold text-[13px] rounded-lg shadow-sm transition-all cursor-pointer border-none uppercase tracking-wide flex items-center justify-center gap-1.5"
                    >
                      {rolling ? "Mengocok..." : "Lempar Dadu"}
                    </button>
                  </div>
                ) : botRolling ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-blue-500 font-bold animate-pulse">Bot sedang mengocok...</p>
                    <div className="w-full py-2 bg-blue-500/100/100/100/100/100/10 border border-blue-500/20 text-blue-400 text-center font-semibold text-[11px] rounded-lg">
                      Tunggu giliran Anda
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-slate-400 font-semibold">Menunggu giliran</p>
                    <div className="w-full py-2 bg-slate-900 border border-white/5 text-slate-400 text-center font-semibold text-[11px] rounded-lg truncate">
                      {opponent?.name} sedang bermain
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px]">
              <span className="text-slate-400">
                Dadu terakhir: <span className="font-bold text-slate-300">{fakeDice}</span>
              </span>
              <button
                onClick={handleForfeit}
                className="text-slate-400 hover:text-red-500 font-bold underline cursor-pointer border-none bg-none"
              >
                Menyerah
              </button>
            </div>
          </div>
        )}
        {/* Chat Box (Mobile view) */}
        <div className="block lg:hidden">
          {renderChatBox()}
        </div>
      </div>

        {/* ── SIDEBAR ── */}
        <div className="lg:col-span-1 space-y-4">
          {/* Player status card */}
          <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm space-y-3">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status Pemain</h3>

            {/* P1 */}
            <div className={`flex items-center gap-2.5 p-2.5 rounded-lg transition-all ${
              match.currentTurnId === match.creatorId && match.status === "PLAYING"
                ? "bg-red-500/100/100/100/100/100/10 border border-red-200"
                : "bg-slate-900 border border-white/5"
            }`}>
              <div className="w-6 h-6 rounded-full bg-red-500/100/100/100/100/100/15 border border-red-200 text-red-400 flex items-center justify-center text-[9px] font-black shrink-0">P1</div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-slate-300 truncate">{match.creator.name}</p>
                <p className="text-[9px] text-slate-400">Petak <span className="font-bold text-slate-600">{match.creatorPos}</span></p>
              </div>
              {match.currentTurnId === match.creatorId && match.status === "PLAYING" && (
                <span className="text-[8px] font-bold text-red-500 animate-pulse">giliran</span>
              )}
            </div>

            {/* P2 */}
            <div className={`flex items-center gap-2.5 p-2.5 rounded-lg transition-all ${
              match.currentTurnId === match.joinerId && match.status === "PLAYING"
                ? "bg-blue-500/100/100/100/100/100/10 border border-blue-200"
                : "bg-slate-900 border border-white/5"
            }`}>
              <div className="w-6 h-6 rounded-full bg-blue-500/100/100/100/100/100/15 border border-blue-200 text-blue-400 flex items-center justify-center text-[9px] font-black shrink-0">P2</div>
              {match.joiner ? (
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold text-slate-300 truncate">{match.joiner.name}</p>
                  <p className="text-[9px] text-slate-400">Petak <span className="font-bold text-slate-600">{match.joinerPos}</span></p>
                </div>
              ) : (
                <p className="text-[10px] text-slate-400 flex-1 animate-pulse">Menunggu lawan...</p>
              )}
              {match.joinerId && match.currentTurnId === match.joinerId && match.status === "PLAYING" && (
                <span className="text-[8px] font-bold text-blue-500 animate-pulse">giliran</span>
              )}
            </div>
          </div>

          {/* Waiting card */}
          {match.status === "WAITING" && match.creatorId === currentUserId && (
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm space-y-3 text-center">
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Tantangan aktif di lobby. Menunggu member lain bergabung dan mengunci taruhan.
              </p>
              <button
                onClick={handleCancel}
                className="w-full py-2 bg-slate-900 hover:bg-red-500/100/100/100/100/100/100/100/100/100/100/100/10 hover:text-red-400 border border-white/5 hover:border-red-200 text-slate-500 font-bold text-[11px] rounded-lg transition-all cursor-pointer"
              >
                Batalkan Tantangan
              </button>
            </div>
          )}

          {/* Dice / roll card */}
          {match.status === "PLAYING" && (
            <div className="hidden lg:block bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm space-y-3">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Lempar Dadu</h3>

              <div className="flex justify-center py-2">
                {renderDice()}
              </div>

              {isCurrentTurn ? (
                <div className="space-y-2">
                  <p className="text-[10px] text-emerald-400 font-semibold text-center">Giliran Anda</p>
                  <button
                    onClick={handleRollDice}
                    disabled={rolling || botRolling}
                    className="w-full py-2.5 bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold text-[12px] rounded-lg shadow-sm transition-all cursor-pointer border-none uppercase tracking-wide"
                  >
                    {rolling ? "Mengocok..." : "Lempar Dadu"}
                  </button>
                </div>
              ) : botRolling ? (
                <div className="text-center space-y-1.5">
                  <p className="text-[10px] text-blue-500 font-semibold animate-pulse">Bot sedang mengocok...</p>
                  <div className="w-full py-2 bg-blue-500/100/100/100/100/100/10 border border-blue-500/20 text-blue-400 font-semibold text-[10px] rounded-lg">
                    Tunggu giliran Anda berikutnya
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-1.5">
                  <p className="text-[10px] text-slate-400 font-semibold">Menunggu giliran</p>
                  <div className="w-full py-2 bg-slate-900 border border-white/5 text-slate-400 font-semibold text-[10px] rounded-lg">
                    {opponent?.name} sedang bermain
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-white/5">
                <button
                  onClick={handleForfeit}
                  className="w-full py-2 bg-slate-900 hover:bg-red-500/100/100/100/100/100/100/100/100/100/100/100/10 hover:text-red-400 border border-white/5 hover:border-red-200 text-slate-500 font-bold text-[11px] rounded-lg transition-all cursor-pointer"
                >
                  Menyerah
                </button>
              </div>
            </div>
          )}

          {/* Finished card */}
          {match.status === "FINISHED" && (
            <div className="bg-slate-900 border border-amber-200 rounded-lg p-4 shadow-sm space-y-3 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-500/100/100/100/100/100/10 border border-amber-500/20 flex items-center justify-center text-amber-500 mx-auto">
                <Trophy size={22} />
              </div>
              <div>
                <p className="text-[12px] font-bold text-slate-300">Pertandingan Selesai</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Juara: <span className="font-bold text-slate-200">{match.winner?.name}</span>
                </p>
              </div>
              <Link
                href="/dashboard/game/ulartangga"
                className="block w-full py-2.5 bg-amber-500/100/100/100/100/100/100 hover:bg-amber-600 text-white font-bold text-[11px] rounded-lg transition-all text-center no-underline shadow-sm uppercase tracking-wide"
              >
                Kembali ke Lobby
              </Link>
            </div>
          )}

          {/* Chat Box (Desktop view) */}
          <div className="hidden lg:block">
            {renderChatBox()}
          </div>

          {/* Move log */}
          {match.status !== "WAITING" && (
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm space-y-2">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Log Pergerakan</h3>
              <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1">
                {logs.length === 0 ? (
                  <p className="text-[10px] text-slate-400 text-center py-3">Belum ada langkah.</p>
                ) : (
                  logs.map((log: { userId: string; message: string }, index: number) => {
                    const isSelf = log.userId === currentUserId
                    const isP2   = match.joinerId === log.userId
                    const nameColor = isSelf ? "text-red-500" : isP2 ? "text-blue-500" : "text-emerald-400"
                    const name = isSelf
                      ? "Anda"
                      : match.creatorId === log.userId
                      ? match.creator.name
                      : match.joiner?.name
                    return (
                      <div key={index} className="text-[9.5px] leading-relaxed flex gap-1.5 pb-1.5 border-b border-white/5 last:border-0">
                        <span className={`font-bold shrink-0 ${nameColor}`}>[{name}]</span>
                        <span className="text-slate-500">{log.message}</span>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
