"use client"
import { useState, useRef, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { useGameContext } from "../_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"
import { ArrowLeft, Smartphone, BatteryCharging, Volume2, VolumeX, Trophy, Coins, Menu, Settings, X, Plus, Minus, Info } from "lucide-react"

type Suit = "S" | "H" | "D" | "C"
interface Card {
  value: number // 2-14 (11=J, 12=Q, 13=K, 14=A)
  suit: Suit
}

interface Player {
  id: string
  name: string
  chips: number
  cards: Card[]
  isFolded: boolean
  lastAction: string
  betThisRound: number
  isBot: boolean
  hasActed: boolean
}

type Round = "idle" | "deal" | "flop" | "turn" | "river" | "showdown"
type ModalType = "revive" | "gameover" | "cashout" | null
interface GameResult { score: number; reward: number; xp: number; message: string; isLimitReached: boolean }

const SUITS: Suit[] = ["S", "H", "D", "C"]
const SUIT_SYMBOLS: Record<Suit, string> = { S: "♠", H: "♥", D: "♦", C: "♣" }

// Action translation helper to Indonesian
const getActionLabel = (action: string) => {
  if (!action) return ""
  const lower = action.toLowerCase()
  if (lower.includes("fold")) return "Balik"
  if (lower.includes("call")) {
    const match = action.match(/\d+/)
    return match ? `Ikut (${match[0]})` : "Ikut"
  }
  if (lower.includes("check")) return "Cek"
  if (lower.includes("raise")) {
    const match = action.match(/\d+/)
    return match ? `Naik (${match[0]})` : "Naik"
  }
  if (lower.includes("sb")) {
    const match = action.match(/\d+/)
    return match ? `SB (${match[0]})` : "SB"
  }
  if (lower.includes("bb")) {
    const match = action.match(/\d+/)
    return match ? `BB (${match[0]})` : "BB"
  }
  if (lower.includes("all-in")) return "All-In"
  if (lower.includes("menang")) return action
  if (lower.includes("bust")) return "Habis"
  return action
}

// Deterministic human SVG avatar component
function PlayerAvatar({ name, size = "md", borderGlow = "" }: { name: string; size?: "sm" | "md" | "lg"; borderGlow?: string }) {
  const isBudi = name.includes("Budi");
  const isCici = name.includes("Cici");
  const isDedi = name.includes("Dedi");
  const isEma = name.includes("Ema");
  const isPlayer = !isBudi && !isCici && !isDedi && !isEma;

  const sizeClasses = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-16 h-16" : "w-12 h-12";

  let bgColor = "#1e293b"; // slate-800
  let skinColor = "#fbcfe8"; // pink-200 (default human skin shade)
  let hairColor = "#0f172a"; // slate-900
  let shirtColor = "#475569"; // slate-600
  let hairStyle = "short"; // short, long, bob, cap

  if (isBudi) {
    bgColor = "#115e59"; // teal-800
    skinColor = "#fed7aa"; // orange-200
    hairColor = "#7c2d12"; // orange-900 (brown)
    shirtColor = "#0d9488"; // teal-600
    hairStyle = "short-beard";
  } else if (isCici) {
    bgColor = "#065f46"; // emerald-800
    skinColor = "#fef08a"; // yellow-200
    hairColor = "#1e293b"; // dark hair
    shirtColor = "#059669"; // emerald-600
    hairStyle = "long-glasses";
  } else if (isDedi) {
    bgColor = "#9f1239"; // rose-800
    skinColor = "#ffedd5"; // orange-100
    hairColor = "#172554"; // blue-950
    shirtColor = "#e11d48"; // rose-600
    hairStyle = "spiky";
  } else if (isEma) {
    bgColor = "#92400e"; // amber-800
    skinColor = "#fde047"; // yellow-300
    hairColor = "#451a03"; // brown hair
    shirtColor = "#d97706"; // amber-600
    hairStyle = "bob";
  } else {
    // Player
    bgColor = "#1e1b4b"; // indigo-950
    skinColor = "#fbcfe8"; // pink-200
    hairColor = "#030712";
    shirtColor = "#4f46e5"; // indigo-600
    hairStyle = "headphones";
  }

  return (
    <div className={`relative ${sizeClasses} rounded-full overflow-hidden ${borderGlow} shadow-lg shrink-0 select-none bg-slate-800 border border-slate-700/50`}>
      <svg viewBox="0 0 64 64" className="w-full h-full" style={{ backgroundColor: bgColor }}>
        {/* Skin: Head & Neck */}
        <rect x="28" y="38" width="8" height="10" fill={skinColor} rx="2" />
        <circle cx="32" cy="28" r="14" fill={skinColor} />

        {/* Eyes */}
        <circle cx="27" cy="26" r="1.5" fill="#0f172a" />
        <circle cx="37" cy="26" r="1.5" fill="#0f172a" />

        {/* Smile */}
        <path d="M 29,32 Q 32,35 35,32" stroke="#475569" strokeWidth="1.5" fill="none" strokeLinecap="round" />

        {/* Eyebrows */}
        <path d="M 24,23 Q 27,22 29,23" stroke={hairColor} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <path d="M 35,23 Q 37,22 40,23" stroke={hairColor} strokeWidth="1.2" fill="none" strokeLinecap="round" />

        {/* Shirt / Shoulders */}
        <path d="M 16,52 C 16,44 22,44 26,44 L 38,44 C 42,44 48,44 48,52 L 48,64 L 16,64 Z" fill={shirtColor} />
        {/* Collar V */}
        <path d="M 28,44 L 32,49 L 36,44" fill={skinColor} />

        {/* Hair Styles */}
        {hairStyle === "short" && (
          <path d="M 18,24 C 18,14 30,12 32,12 C 34,12 46,14 46,24 C 46,24 44,18 32,18 C 20,18 18,24 18,24 Z" fill={hairColor} />
        )}
        {hairStyle === "short-beard" && (
          <>
            <path d="M 18,24 C 18,14 30,12 32,12 C 34,12 46,14 46,24 C 46,24 44,18 32,18 C 20,18 18,24 18,24 Z" fill={hairColor} />
            <path d="M 20,28 C 20,38 24,42 32,42 C 40,42 44,38 44,28 C 44,32 40,38 32,38 C 24,38 20,32 20,28 Z" fill={hairColor} opacity="0.6" />
          </>
        )}
        {hairStyle === "long-glasses" && (
          <>
            <path d="M 18,26 C 18,36 16,48 20,48 C 24,48 24,36 24,26 Z" fill={hairColor} />
            <path d="M 46,26 C 46,36 48,48 44,48 C 40,48 40,36 40,26 Z" fill={hairColor} />
            <path d="M 18,24 C 18,14 30,11 32,11 C 34,11 46,14 46,24 C 46,22 42,16 32,16 C 22,16 18,22 18,24 Z" fill={hairColor} />
            <rect x="22" y="23" width="8" height="6" rx="1" fill="none" stroke="#e2e8f0" strokeWidth="1.5" />
            <rect x="34" y="23" width="8" height="6" rx="1" fill="none" stroke="#e2e8f0" strokeWidth="1.5" />
            <line x1="30" y1="26" x2="34" y2="26" stroke="#e2e8f0" strokeWidth="1.5" />
          </>
        )}
        {hairStyle === "spiky" && (
          <path d="M 18,24 L 20,16 L 24,19 L 28,12 L 32,17 L 36,11 L 40,17 L 44,14 L 46,24 Z" fill={hairColor} />
        )}
        {hairStyle === "bob" && (
          <path d="M 17,25 C 17,14 22,12 32,12 C 42,12 47,14 47,25 C 47,32 45,34 45,34 L 42,24 L 22,24 L 19,34 C 19,34 17,32 17,25 Z" fill={hairColor} />
        )}
        {hairStyle === "headphones" && (
          <>
            <path d="M 18,24 C 18,14 30,12 32,12 C 34,12 46,14 46,24 C 46,24 44,18 32,18 C 20,18 18,24 18,24 Z" fill={hairColor} />
            <path d="M 17,24 A 15,15 0 0,1 47,24" fill="none" stroke="#6366f1" strokeWidth="3" />
            <rect x="14" y="22" width="5" height="9" rx="2" fill="#4f46e5" />
            <rect x="45" y="22" width="5" height="9" rx="2" fill="#4f46e5" />
          </>
        )}
      </svg>
    </div>
  );
}

// Premium Card display component with corner indexes and realistic details
function CardDisplay({ card, isHidden = false, size = "sm" }: { card?: Card; isHidden?: boolean; size?: "sm" | "xs" }) {
  const isXs = size === "xs";
  const cls = isXs ? "w-10 h-14" : "w-14 h-20";
  const roundedClass = isXs ? "rounded-[4px]" : "rounded-[6px]";

  if (isHidden || !card) {
    return (
      <div className={`${cls} ${roundedClass} bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 border-2 border-amber-500/40 p-1 flex items-center justify-center select-none shadow-lg shadow-black/40 relative overflow-hidden shrink-0`}>
        <div className="absolute inset-0.5 border border-amber-500/20 rounded-[3px] pointer-events-none" />
        <div className="w-full h-full border border-dashed border-amber-500/10 rounded-[2px] flex items-center justify-center bg-indigo-950/20">
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-amber-500/40" fill="currentColor">
            <path d="M12 2l2.4 7.4H22l-6 4.6 2.3 7.2-6.3-4.5-6.3 4.5 2.3-7.2-6-4.6h7.6z" />
          </svg>
        </div>
      </div>
    );
  }

  const valLabel = card.value === 14 ? "A" : card.value === 13 ? "K" : card.value === 12 ? "Q" : card.value === 11 ? "J" : card.value.toString();
  const suitSymbol = SUIT_SYMBOLS[card.suit];
  const isRed = card.suit === "H" || card.suit === "D";
  const col = isRed ? "text-red-600" : "text-slate-950";

  let centerEmblem: React.ReactNode = null;
  if (!isXs) {
    if (card.value === 14) {
      centerEmblem = <span className="text-xl font-bold leading-none select-none">{suitSymbol}</span>;
    } else if (card.value === 13) {
      centerEmblem = (
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-amber-600/80" fill="currentColor">
          <path d="M2 4l3 7 7-9 7 9 3-7v16H2V4zm18 13v-2H4v2h16z" />
        </svg>
      );
    } else if (card.value === 12) {
      centerEmblem = (
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-amber-600/80" fill="currentColor">
          <path d="M12 2a4 4 0 00-4 4c0 1.2.5 2.3 1.3 3.1A7 7 0 004 16h16a7 7 0 00-5.3-6.9c.8-.8 1.3-1.9 1.3-3.1a4 4 0 00-4-4zm0 2c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm-6 12a5 5 0 0112 0H6z" />
        </svg>
      );
    } else if (card.value === 11) {
      centerEmblem = (
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-amber-600/85" fill="currentColor">
          <path d="M12 1L3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4z" />
        </svg>
      );
    } else {
      centerEmblem = <span className="text-lg font-bold leading-none select-none opacity-45">{suitSymbol}</span>;
    }
  } else {
    centerEmblem = <span className="text-xs font-bold leading-none select-none opacity-45">{suitSymbol}</span>;
  }

  return (
    <div className={`${cls} ${roundedClass} bg-gradient-to-b from-white via-slate-50 to-slate-100 border border-slate-300 p-0.5 sm:p-1 flex flex-col justify-between shadow-md select-none ${col} relative shrink-0`}>
      <div className="text-[8px] sm:text-[9px] font-black leading-none flex flex-col items-center">
        <span>{valLabel}</span>
        <span className="text-[7px] sm:text-[8px] mt-0.5">{suitSymbol}</span>
      </div>
      <div className="flex items-center justify-center opacity-90">
        {centerEmblem}
      </div>
      <div className="text-[8px] sm:text-[9px] font-black leading-none flex flex-col items-center rotate-180">
        <span>{valLabel}</span>
        <span className="text-[7px] sm:text-[8px] mt-0.5">{suitSymbol}</span>
      </div>
    </div>
  );
}

// Seat component designed with human face SVG avatars and clean layout
function PlayerSeat({
  player,
  isActive,
  roundState,
  isHuman = false,
  isDealer = false,
  position
}: {
  player?: Player
  isActive: boolean
  roundState: Round
  isHuman?: boolean
  isDealer?: boolean
  position: "left" | "right" | "bottom" | "top-left" | "top-right"
}) {
  if (!player) return null;
  const { name, chips, cards, isFolded, lastAction, betThisRound } = player;
  const showCards = isHuman || (roundState === "showdown" && !isFolded);

  const cardSize = isHuman ? "sm" : "xs";

  const cardsOverlay = cards && cards.length > 0 && !isFolded && (
    <div className="mt-1 flex -space-x-1.5 z-10 pointer-events-none">
      {showCards ? (
        <>
          <div className="-rotate-6 shadow-md"><CardDisplay card={cards[0]} size={cardSize} /></div>
          <div className="rotate-6 shadow-md"><CardDisplay card={cards[1]} size={cardSize} /></div>
        </>
      ) : (
        <>
          <div className="-rotate-6 shadow-md"><CardDisplay isHidden size={cardSize} /></div>
          <div className="-rotate-6 shadow-md"><CardDisplay isHidden size={cardSize} /></div>
        </>
      )}
    </div>
  );

  const actionBg = lastAction.toLowerCase().includes("fold") ? "bg-red-600 text-white" :
                   lastAction.toLowerCase().includes("raise") ? "bg-amber-500 text-black animate-pulse" :
                   lastAction.toLowerCase().includes("call") || lastAction.toLowerCase().includes("bb") || lastAction.toLowerCase().includes("sb") ? "bg-emerald-600 text-white" :
                   lastAction.toLowerCase().includes("check") ? "bg-blue-600 text-white" :
                   lastAction.toLowerCase().includes("all-in") ? "bg-fuchsia-600 text-white animate-pulse" :
                   "bg-slate-800 text-slate-300";

  const translatedAction = getActionLabel(lastAction);
  const borderGlow = isActive && !isFolded ? "ring-4 ring-amber-400 ring-offset-2 ring-offset-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.85)]" : "border-2 border-slate-700/60";

  const flexDir = position.includes("right") ? "flex-row-reverse" : "flex-row";
  const textOffset = position.includes("right") ? "mr-[-6px] pr-4 text-right" : "ml-[-6px] pl-4 text-left";

  let betChipStyle = "";
  if (position === "bottom") betChipStyle = "absolute -top-12 left-1/2 -translate-x-1/2";
  else if (position === "left") betChipStyle = "absolute bottom-3 right-[-55px]";
  else if (position === "top-left") betChipStyle = "absolute bottom-[-26px] right-[-55px]";
  else if (position === "top-right") betChipStyle = "absolute bottom-[-26px] left-[-55px]";
  else if (position === "right") betChipStyle = "absolute bottom-3 left-[-55px]";

  return (
    <div className={`relative flex items-start ${flexDir} ${isFolded ? "opacity-50" : ""} transition-all duration-300`}>
      
      {/* Avatar Column */}
      <div className="relative z-25 shrink-0 mt-1">
        <PlayerAvatar name={name} size="md" borderGlow={borderGlow} />

        {/* Dealer button overlaying the avatar */}
        {isDealer && (
          <div className="absolute bottom-[-3px] right-[-3px] z-30 bg-white text-black font-black text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center border border-slate-700 shadow-md select-none">
            D
          </div>
        )}
      </div>

      {/* Info Box & Cards Column (Stacked Vertically) */}
      <div className="flex flex-col items-center">
        {/* Info Box (Indonesian actions placed inside at the bottom) */}
        <div className={`relative bg-slate-950/95 border border-slate-800 rounded-lg py-1.5 px-2.5 min-w-[90px] max-w-[105px] shadow-lg ${textOffset}`}>
          <p className="text-[10px] font-black text-slate-100 truncate leading-none">{name}</p>
          <p className="text-[9px] font-extrabold text-amber-400 mt-1">{chips} koin</p>
          {translatedAction && (
            <div className={`mt-1 text-[7.5px] font-black px-1.5 py-0.5 rounded uppercase text-center tracking-wider leading-normal select-none ${actionBg}`}>
              {translatedAction}
            </div>
          )}
        </div>

        {/* Cards centered under the Info Box */}
        {cardsOverlay}
      </div>

      {/* Floating Bet Chips */}
      {betThisRound > 0 && (
        <div className={`${betChipStyle} z-35 bg-gradient-to-r from-red-600 to-rose-700 border border-white/20 rounded-full px-2.5 py-1 flex items-center gap-1.5 shadow-lg shadow-black/30 animate-fade-in`}>
          <div className="w-2.5 h-2.5 rounded-full border border-dashed border-white/60 bg-white/20" />
          <span className="text-[10px] font-black text-white tabular-nums">{betThisRound}</span>
        </div>
      )}
    </div>
  );
}

export default function CuanPokerPage() {
  const router = useRouter()
  const { config, status, localEnergy, setLocalEnergy, setUserBalance, audioEnabled, setAudioEnabled, submitScore } = useGameContext()

  const [isPlaying, setIsPlaying] = useState(false)
  const [chips, setChips] = useState(0)
  const [pot, setPot] = useState(0)
  const [deck, setDeck] = useState<Card[]>([])
  const [communityCards, setCommunityCards] = useState<Card[]>([])
  const [round, setRound] = useState<Round>("idle")
  const [players, setPlayers] = useState<Player[]>([])
  const [activePlayerIdx, setActivePlayerIdx] = useState(0)
  const [currentCallBet, setCurrentCallBet] = useState(0)
  const [showdownText, setShowdownText] = useState("")
  const [modalType, setModalType] = useState<ModalType>(null)
  const [gameResult, setGameResult] = useState<GameResult | null>(null)
  const [submittingChips, setSubmittingChips] = useState(false)
  const [refillState, setRefillState] = useState<"idle"|"cooldown"|"claimable">("idle")
  const [cooldownLeft, setCooldownLeft] = useState(0)

  // Table responsive scaling state
  const tableRef = useRef<HTMLDivElement>(null)
  const [tableScale, setTableScale] = useState(1)

  // Raise system state
  const [showRaisePanel, setShowRaisePanel] = useState(false)
  const [raiseAmount, setRaiseAmount] = useState(0)

  // Hand reference cheat sheet state
  const [showHandModal, setShowHandModal] = useState(false)

  const cooldownRef = useRef<NodeJS.Timeout | null>(null)
  const botTimerRef = useRef<NodeJS.Timeout | null>(null)

  // Ref to store fresh state and avoid React stale closures in setTimeout loops
  const stateRef = useRef({ round, deck, communityCards, players, currentCallBet, pot })
  stateRef.current = { round, deck, communityCards, players, currentCallBet, pot }

  // Responsiveness Scaling hook
  useEffect(() => {
    const handleResize = () => {
      if (!tableRef.current) return
      
      const isPortrait = window.innerWidth < window.innerHeight
      const layoutWidth = isPortrait ? window.innerHeight : window.innerWidth
      const layoutHeight = isPortrait ? window.innerWidth : window.innerHeight
      
      const baseWidth = 768
      const baseHeight = 384
      
      const widthScale = (layoutWidth - 16) / baseWidth
      // Limit vertical height scale based on device space (leave room for bottom HUD controls)
      const controlOffset = isPortrait ? 75 : 145
      const availableHeight = Math.max(100, layoutHeight - controlOffset)
      const heightScale = availableHeight / baseHeight
      
      const newScale = Math.min(1, Math.min(widthScale, heightScale))
      setTableScale(newScale)
    }

    const timer = setTimeout(handleResize, 100)
    window.addEventListener("resize", handleResize)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("resize", handleResize)
    }
  }, [isPlaying])

  useEffect(() => { GameAudio.enabled = audioEnabled }, [audioEnabled])
  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current)
      if (botTimerRef.current) clearTimeout(botTimerRef.current)
    }
  }, [])

  const buildDeck = (): Card[] => {
    const list: Card[] = []
    for (const s of SUITS) for (let v = 2; v <= 14; v++) list.push({ value: v, suit: s })
    return list.sort(() => Math.random() - 0.5)
  }

  const initGame = () => {
    const cost = config?.pokerEnergyCost ?? 20
    if (localEnergy < cost) { toast.error(`Butuh minimal ${cost} energi!`); return }
    setLocalEnergy(prev => prev - cost)
    const initialChips = config?.pokerChipsPerEnergy ?? 50
    setChips(initialChips)
    setPot(0); setCommunityCards([]); setRound("idle"); setModalType(null); setGameResult(null); setIsPlaying(true)
    GameAudio.playClick()
    const initialPlayers: Player[] = [
      { id: "player", name: "Anda",     chips: initialChips, cards: [], isFolded: false, lastAction: "", betThisRound: 0, isBot: false, hasActed: false },
      { id: "bot1",   name: "Bot Budi", chips: initialChips, cards: [], isFolded: false, lastAction: "", betThisRound: 0, isBot: true, hasActed: false },
      { id: "bot2",   name: "Bot Cici", chips: initialChips, cards: [], isFolded: false, lastAction: "", betThisRound: 0, isBot: true, hasActed: false },
      { id: "bot3",   name: "Bot Dedi", chips: initialChips, cards: [], isFolded: false, lastAction: "", betThisRound: 0, isBot: true, hasActed: false },
      { id: "bot4",   name: "Bot Ema",  chips: initialChips, cards: [], isFolded: false, lastAction: "", betThisRound: 0, isBot: true, hasActed: false },
    ]
    setPlayers(initialPlayers)
    startNewHand(initialPlayers, initialChips)
  }

  const stopGame = useCallback(() => {
    setIsPlaying(false); setModalType(null)
    if (botTimerRef.current) clearTimeout(botTimerRef.current)
    if (cooldownRef.current) clearInterval(cooldownRef.current)
  }, [])

  // Checks if the current betting round should end
  // - All-in players (chips=0, not folded) are counted as "done" — they cannot act but block round completion
  // - Round ends when: only ≤1 player can still bet, OR all active (can-bet) players have acted and matched the bet
  const checkRoundEnd = (list: Player[], activeCallBet: number): boolean => {
    const canBetPlayers = list.filter(p => !p.isFolded && p.chips > 0)
    if (canBetPlayers.length <= 1) return true

    const allActed = canBetPlayers.every(p => p.hasActed)
    const allMatched = canBetPlayers.every(p => p.betThisRound === activeCallBet)

    return allActed && allMatched
  }

  const startNewHand = (currentPlayers: Player[], playerChips: number) => {
    const freshDeck = buildDeck()
    const activeDeck = [...freshDeck]
    const updatedPlayers = currentPlayers.map(p => {
      if (p.chips <= 0) return { ...p, cards: [], isFolded: true, lastAction: "Bust", betThisRound: 0, hasActed: true }
      const cards = [activeDeck.pop()!, activeDeck.pop()!]
      return { ...p, cards, isFolded: false, lastAction: "", betThisRound: 0, hasActed: false }
    })

    // Check if player bankrupted all bots
    const activeBots = updatedPlayers.filter(p => p.isBot && p.chips > 0)
    if (activeBots.length === 0) {
      toast.success("Selamat! Anda telah mengalahkan semua Bot! Silakan lakukan Cashout.")
    }

    setDeck(activeDeck); setCommunityCards([]); setPot(0); setCurrentCallBet(2); setRound("deal"); setShowdownText("")
    const sbPlayer = updatedPlayers[0]; const bbPlayer = updatedPlayers[1]
    if (sbPlayer.chips > 0) { const sb = Math.min(sbPlayer.chips, 1); sbPlayer.chips -= sb; sbPlayer.betThisRound = sb; sbPlayer.lastAction = "SB (1)" }
    if (bbPlayer.chips > 0) { const bb = Math.min(bbPlayer.chips, 2); bbPlayer.chips -= bb; bbPlayer.betThisRound = bb; bbPlayer.lastAction = "BB (2)" }
    setPot(sbPlayer.betThisRound + bbPlayer.betThisRound)
    setPlayers(updatedPlayers); triggerBotTurns(2, updatedPlayers, 2)
  }

  const getCombinations = (arr: Card[], k: number): Card[][] => {
    const result: Card[][] = []
    function helper(start: number, combo: Card[]) {
      if (combo.length === k) { result.push([...combo]); return }
      for (let i = start; i < arr.length; i++) { combo.push(arr[i]); helper(i + 1, combo); combo.pop() }
    }
    helper(0, [])
    return result
  }

  const evaluate5CardHand = (hand: Card[]) => {
    const sorted = [...hand].sort((a, b) => b.value - a.value)
    const values = sorted.map(c => c.value); const suits = sorted.map(c => c.suit)
    const isFlush = suits.every(s => s === suits[0])
    let isStraight = false; let straightHigh = 0
    let consecutive = true
    for (let i = 0; i < 4; i++) { if (values[i] - values[i + 1] !== 1) { consecutive = false; break } }
    if (consecutive) { isStraight = true; straightHigh = values[0] }
    else { const aceLow = [14,5,4,3,2]; if (values.every((v,i) => v === aceLow[i])) { isStraight = true; straightHigh = 5 } }
    const counts: Record<number, number> = {}
    values.forEach(v => counts[v] = (counts[v] || 0) + 1)
    const freq = Object.entries(counts).map(([val, cnt]) => ({ val: parseInt(val), cnt })).sort((a,b) => b.cnt - a.cnt || b.val - a.val)
    let score = 0; let label = ""
    if (isFlush && isStraight) { label = straightHigh === 14 ? "Royal Flush" : "Straight Flush"; score = 9000000 + straightHigh }
    else if (freq[0].cnt === 4) { label = "Four of a Kind"; score = 8000000 + freq[0].val * 15 + freq[1].val }
    else if (freq[0].cnt === 3 && freq[1].cnt === 2) { label = "Full House"; score = 7000000 + freq[0].val * 15 + freq[1].val }
    else if (isFlush) { label = "Flush"; score = 6000000 + values[0]*8000 + values[1]*400 + values[2]*20 + values[3] }
    else if (isStraight) { label = "Straight"; score = 5000000 + straightHigh }
    else if (freq[0].cnt === 3) { label = "Three of a Kind"; score = 4000000 + freq[0].val * 225 + freq[1].val * 15 + freq[2].val }
    else if (freq[0].cnt === 2 && freq[1].cnt === 2) { label = "Two Pair"; score = 3000000 + freq[0].val * 225 + freq[1].val * 15 + freq[2].val }
    else if (freq[0].cnt === 2) { label = "One Pair"; score = 2000000 + freq[0].val * 3375 + freq[1].val * 225 + freq[2].val * 15 + freq[3].val }
    else { label = "High Card"; score = 1000000 + values[0]*8000 + values[1]*400 + values[2]*20 + values[3] }
    return { label, score }
  }

  const evaluate7CardHand = (cards: Card[]) => {
    const combos = getCombinations(cards, 5)
    let best = { label: "High Card", score: 0 }
    combos.forEach(combo => { const res = evaluate5CardHand(combo); if (res.score > best.score) best = res })
    return best
  }

  const executePlayerAction = (action: "check" | "call" | "raise" | "fold", customRaiseAmount?: number) => {
    const updated = [...players]
    const player = updated[0]
    let nextCallBet = currentCallBet

    player.hasActed = true

    if (action === "fold") {
      player.isFolded = true
      player.lastAction = "Fold"
    } else if (action === "check") {
      player.lastAction = "Check"
    } else if (action === "call") {
      const callDiff = currentCallBet - player.betThisRound
      const actualBet = Math.min(player.chips, callDiff)
      player.chips -= actualBet
      player.betThisRound += actualBet
      player.lastAction = `Call (${player.betThisRound})`
      setPot(p => p + actualBet)
    } else if (action === "raise") {
      const raiseTo = customRaiseAmount ?? (currentCallBet + 4)
      const raiseDiff = raiseTo - player.betThisRound
      const actualBet = Math.min(player.chips, raiseDiff)
      player.chips -= actualBet
      player.betThisRound += actualBet
      player.lastAction = `Raise (${player.betThisRound})`
      nextCallBet = player.betThisRound
      setCurrentCallBet(nextCallBet)
      setPot(p => p + actualBet)

      // Reset other active players hasActed flags on raise
      updated.forEach(p => {
        if (p.id !== player.id && !p.isFolded && p.chips > 0) {
          p.hasActed = false
        }
      })
    }

    setPlayers(updated); GameAudio.playClick()

    const notFolded = updated.filter(p => !p.isFolded)
    if (notFolded.length === 1) {
      resolveHandShowdown(updated)
      return
    }

    if (checkRoundEnd(updated, nextCallBet)) {
      advanceRound(updated)
    } else {
      triggerBotTurns(1, updated, nextCallBet)
    }
  }

  const triggerBotTurns = (startIdx: number, currentList: Player[], callBet: number) => {
    if (botTimerRef.current) clearTimeout(botTimerRef.current)
    let idx = startIdx
    let list = [...currentList]
    let activeCallBet = callBet

    // Find the first active player/bot starting from startIdx to highlight immediately (no 900ms glow lag on folded bots)
    let tempIdx = startIdx
    for (let i = 0; i < 5; i++) {
      const p = list[tempIdx]
      if (!p.isFolded && p.chips > 0) {
        break
      }
      tempIdx = (tempIdx + 1) % 5
    }
    setActivePlayerIdx(tempIdx)

    const nextStep = () => {
      const notFolded = list.filter(p => !p.isFolded)
      if (notFolded.length === 1) {
        resolveHandShowdown(list)
        return
      }

      if (checkRoundEnd(list, activeCallBet)) {
        advanceRound(list)
        return
      }

      if (idx === 0) {
        if (list[0].isFolded || list[0].chips <= 0) {
          list[0].hasActed = true
          idx = (idx + 1) % 5
          nextStep()
          return
        }
        setActivePlayerIdx(0)
        setPlayers([...list])
        return
      }

      const bot = list[idx]
      if (bot.isFolded || bot.chips <= 0) {
        bot.hasActed = true
        idx = (idx + 1) % 5
        nextStep()
        return
      }

      // Highlight active bot that is actually taking its turn
      setActivePlayerIdx(idx)

      const callDiff = activeCallBet - bot.betThisRound
      bot.hasActed = true

      if (callDiff === 0) {
        const rand = Math.random()
        // If bot has chips, give it a 20% chance to bet/raise instead of always checking
        if (rand < 0.20 && bot.chips > 4) {
          const betAmount = 4
          bot.chips -= betAmount
          bot.betThisRound = betAmount
          bot.lastAction = `Raise (${bot.betThisRound})`
          activeCallBet = bot.betThisRound
          setCurrentCallBet(activeCallBet)
          setPot(p => p + betAmount)

          // Reset other active players hasActed flags on raise
          list.forEach(p => {
            if (p.id !== bot.id && !p.isFolded && p.chips > 0) {
              p.hasActed = false
            }
          })
        } else {
          bot.lastAction = "Check"
        }
      } else if (callDiff > 0 && bot.chips > callDiff) {
        const rand = Math.random()
        if (rand < 0.15) {
          bot.isFolded = true
          bot.lastAction = "Fold"
        } else if (rand < 0.85) {
          bot.chips -= callDiff
          bot.betThisRound += callDiff
          bot.lastAction = `Call (${bot.betThisRound})`
          setPot(p => p + callDiff)
        } else {
          const raiseTo = activeCallBet + 4
          const raiseDiff = raiseTo - bot.betThisRound
          const actualBet = Math.min(bot.chips, raiseDiff)
          bot.chips -= actualBet
          bot.betThisRound += actualBet
          bot.lastAction = `Raise (${bot.betThisRound})`
          activeCallBet = bot.betThisRound
          setCurrentCallBet(activeCallBet)
          setPot(p => p + actualBet)

          // Reset other active players hasActed flags on raise
          list.forEach(p => {
            if (p.id !== bot.id && !p.isFolded && p.chips > 0) {
              p.hasActed = false
            }
          })
        }
      } else {
        const allIn = bot.chips
        bot.chips = 0
        bot.betThisRound += allIn
        bot.lastAction = "All-In"
        setPot(p => p + allIn)
        if (bot.betThisRound > activeCallBet) {
          activeCallBet = bot.betThisRound
          setCurrentCallBet(activeCallBet)
          list.forEach(p => {
            if (p.id !== bot.id && !p.isFolded && p.chips > 0) {
              p.hasActed = false
            }
          })
        }
      }

      setPlayers([...list]); GameAudio.playClick()

      if (checkRoundEnd(list, activeCallBet)) {
        advanceRound(list)
      } else {
        idx = (idx + 1) % 5
        botTimerRef.current = setTimeout(nextStep, 900)
      }
    }

    botTimerRef.current = setTimeout(() => {
      if (checkRoundEnd(list, activeCallBet)) {
        advanceRound(list)
      } else {
        nextStep()
      }
    }, 900)
  }

  const advanceRound = (currentList: Player[]) => {
    const notFolded = currentList.filter(p => !p.isFolded)
    if (notFolded.length === 1) {
      resolveHandShowdown(currentList)
      return
    }

    const resetPlayers = currentList.map(p => ({
      ...p,
      betThisRound: 0,
      // All-in players (chips=0) are pre-marked hasActed so they never get a turn
      lastAction: p.isFolded ? (p.lastAction.includes("Bust") ? "Bust" : "Fold") : (p.chips <= 0 ? p.lastAction : ""),
      hasActed: p.isFolded || p.chips <= 0
    }))

    setCurrentCallBet(0); setPlayers(resetPlayers)

    let nextRound: Round = "deal"
    let newCommunity = [...stateRef.current.communityCards]
    let activeDeck = [...stateRef.current.deck]

    if (stateRef.current.round === "deal") {
      const flop = [activeDeck.pop()!, activeDeck.pop()!, activeDeck.pop()!]
      newCommunity = flop
      nextRound = "flop"
    } else if (stateRef.current.round === "flop") {
      const turn = activeDeck.pop()!
      newCommunity = [...stateRef.current.communityCards, turn]
      nextRound = "turn"
    } else if (stateRef.current.round === "turn") {
      const river = activeDeck.pop()!
      newCommunity = [...stateRef.current.communityCards, river]
      nextRound = "river"
    } else if (stateRef.current.round === "river") {
      resolveHandShowdown(resetPlayers)
      return
    }

    setDeck(activeDeck)
    setCommunityCards(newCommunity)
    setRound(nextRound)

    // If ≤1 player can still bet (everyone else all-in or folded), run out remaining cards automatically
    const canBetNext = resetPlayers.filter(p => !p.isFolded && p.chips > 0)
    if (canBetNext.length <= 1) {
      // No betting needed — keep advancing until river then showdown
      setTimeout(() => advanceRound(resetPlayers), 700)
      return
    }

    // Skip player if folded/bust on new street, hand off to first bot otherwise
    if (resetPlayers[0].isFolded || resetPlayers[0].chips <= 0) {
      triggerBotTurns(1, resetPlayers, 0)
    } else {
      setActivePlayerIdx(0)
    }
  }

  const resolveHandShowdown = (currentList: Player[]) => {
    setRound("showdown"); if (botTimerRef.current) clearTimeout(botTimerRef.current)
    
    const activeNotFolded = currentList.filter(p => !p.isFolded)
    const everyoneElseFolded = activeNotFolded.length === 1

    const evaluators = currentList.map(p => {
      if (p.isFolded) return { player: p, score: -1, label: "Fold" }
      const totalCards = [...p.cards, ...stateRef.current.communityCards]
      const evalResult = evaluate7CardHand(totalCards)
      return { player: p, score: evalResult.score, label: evalResult.label }
    })
    const winnerEval = evaluators.reduce((max, curr) => curr.score > max.score ? curr : max, evaluators[0])
    const winner = winnerEval.player
    const rakePercent = config?.pokerRakePercent ?? 5
    const rakeAmount = Math.round(pot * (rakePercent / 100))
    const finalWinnerPot = pot - rakeAmount
    const newPlayers = currentList.map(p => {
      if (p.id === winner.id) {
        return { 
          ...p, 
          chips: p.chips + finalWinnerPot, 
          lastAction: everyoneElseFolded ? "Menang" : `Menang (${winnerEval.label})` 
        }
      }
      return p
    })
    setPlayers(newPlayers); setPot(0)
    if (everyoneElseFolded) {
      setShowdownText(`${winner.name} menang ${finalWinnerPot} chips (Semua lawan fold)! (Rake: ${rakeAmount})`)
    } else {
      setShowdownText(`${winner.name} menang ${finalWinnerPot} chips dengan ${winnerEval.label}! (Rake: ${rakeAmount})`)
    }
    setChips(newPlayers[0].chips)
    if (newPlayers[0].chips <= 0) setTimeout(() => setModalType("revive"), 2500)
  }

  // Instant hand speed up simulation for folded players
  const handleSkipHand = () => {
    let activeDeck = [...stateRef.current.deck]
    let newCommunity = [...stateRef.current.communityCards]
    while (newCommunity.length < 5) {
      newCommunity.push(activeDeck.pop()!)
    }
    setDeck(activeDeck)
    setCommunityCards(newCommunity)

    const finalPlayers = stateRef.current.players.map(p => {
      if (p.isFolded || p.chips <= 0) return p
      const callDiff = stateRef.current.currentCallBet - p.betThisRound
      const actualBet = Math.min(p.chips, callDiff)
      return {
        ...p,
        chips: p.chips - actualBet,
        betThisRound: p.betThisRound + actualBet,
        hasActed: true,
        lastAction: "Check"
      }
    })

    const evaluators = finalPlayers.map(p => {
      if (p.isFolded) return { player: p, score: -1, label: "Fold" }
      const totalCards = [...p.cards, ...newCommunity]
      const evalResult = evaluate7CardHand(totalCards)
      return { player: p, score: evalResult.score, label: evalResult.label }
    })

    const winnerEval = evaluators.reduce((max, curr) => curr.score > max.score ? curr : max, evaluators[0])
    const winner = winnerEval.player
    const rakePercent = config?.pokerRakePercent ?? 5
    const rakeAmount = Math.round(stateRef.current.pot * (rakePercent / 100))
    
    let totalPot = stateRef.current.pot
    finalPlayers.forEach((p, idx) => {
      const oldBet = stateRef.current.players[idx].betThisRound
      const added = p.betThisRound - oldBet
      totalPot += added
    })
    const finalWinnerPot = totalPot - rakeAmount

    const newPlayers = finalPlayers.map(p => {
      if (p.id === winner.id) return { ...p, chips: p.chips + finalWinnerPot, lastAction: `Menang (${winnerEval.label})` }
      return p
    })

    setPlayers(newPlayers)
    setPot(0)
    setRound("showdown")
    setShowdownText(`${winner.name} menang ${finalWinnerPot} chips dengan ${winnerEval.label}! (Rake: ${rakeAmount})`)
    setChips(newPlayers[0].chips)
    if (newPlayers[0].chips <= 0) setTimeout(() => setModalType("revive"), 2500)
  }

  const handleCashoutClick = () => {
    if (chips <= 0) { toast.error("Chips habis! Tidak bisa cashout."); return }
    setModalType("cashout")
  }

  const executeCashout = async () => {
    setModalType(null)
    setSubmittingChips(true)
    const result = await submitScore("poker", chips)
    setSubmittingChips(false)
    if (result) { setGameResult(result); setModalType("gameover") }
  }

  // Ad rebuy resets chips and players table without double charging session energy
  const handleRebuy = () => {
    const initialChips = config?.pokerChipsPerEnergy ?? 50
    setChips(initialChips)
    setModalType(null)
    const resetPlayers = players.map(p => ({
      ...p,
      chips: initialChips,
      cards: [],
      isFolded: false,
      lastAction: "",
      betThisRound: 0,
      hasActed: false
    }))
    setPlayers(resetPlayers)
    startNewHand(resetPlayers, initialChips)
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
          handleRebuy()
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const handleRaiseClick = () => {
    const minRaise = Math.max(currentCallBet + 2, 4)
    const maxRaise = players[0]?.chips || 0
    if (maxRaise < minRaise) {
      toast.error("Chip Anda tidak cukup untuk menaikkan taruhan!")
      return
    }
    setRaiseAmount(minRaise)
    setShowRaisePanel(true)
  }

  const adjustRaise = (diff: number) => {
    const minRaise = Math.max(currentCallBet + 2, 4)
    const maxRaise = players[0]?.chips || 0
    setRaiseAmount(prev => Math.min(maxRaise, Math.max(minRaise, prev + diff)))
  }

  const setMultiplier = (multiplier: number) => {
    const minRaise = Math.max(currentCallBet + 2, 4)
    const maxRaise = players[0]?.chips || 0
    const base = currentCallBet > 0 ? currentCallBet : 2
    setRaiseAmount(Math.min(maxRaise, Math.max(minRaise, base * multiplier)))
  }

  const confirmRaise = () => {
    executePlayerAction("raise", raiseAmount)
    setShowRaisePanel(false)
  }

  const cancelRaise = () => {
    setShowRaisePanel(false)
  }

  // Clean wood background planks
  const woodBackgroundStyle = {
    backgroundColor: "#1c0d02",
    backgroundImage: "linear-gradient(90deg, rgba(0,0,0,0.15) 1px, transparent 1px)",
    backgroundSize: "80px 100%",
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div className={`w-full min-h-screen flex flex-col p-3 sm:p-4 select-none relative ${isPlaying ? "game-landscape-lock" : ""}`} style={woodBackgroundStyle}>
      
      {/* Mobile-only absolute header buttons */}
      {isPlaying && (
        <div className="md:hidden absolute top-2 inset-x-2 flex items-center justify-between z-40 pointer-events-none">
          {/* Back/Exit Button */}
          <button
            onClick={() => { stopGame(); router.push("/dashboard/game") }}
            className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-350 pointer-events-auto cursor-pointer border border-slate-800"
          >
            <ArrowLeft size={14} />
          </button>
          
          {/* Cashout Button */}
          <button
            onClick={handleCashoutClick}
            disabled={submittingChips}
            className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black rounded-xl text-[9.5px] uppercase tracking-wide pointer-events-auto cursor-pointer shadow border border-amber-500/20"
          >
            {submittingChips ? "..." : "Cashout"}
          </button>
        </div>
      )}
      
      {/* CSS Styles for Visual Auto-Rotation on Mobile Portrait & Mobile Landscape scaling */}
      <style>{`
        @media (orientation: portrait) and (max-width: 768px) {
          .game-landscape-lock {
            position: fixed !important;
            top: 50% !important;
            left: 50% !important;
            width: 100vh !important;
            height: 100vw !important;
            min-height: unset !important;
            max-height: 100vw !important;
            transform: translate(-50%, -50%) rotate(90deg) !important;
            transform-origin: center !important;
            overflow: hidden !important;
            padding: 8px !important;
            z-index: 9999 !important;
          }
          .compact-mobile-hide {
            display: none !important;
          }
          .compact-mobile-control {
            padding-top: 4px !important;
            padding-bottom: 4px !important;
            gap: 4px !important;
            margin-top: 4px !important;
          }
          .compact-mobile-btn {
            padding-top: 7px !important;
            padding-bottom: 7px !important;
            font-size: 10px !important;
          }
          .game-board-container {
            margin-top: 4px !important;
            margin-bottom: 4px !important;
          }
          .compact-cashout-section {
            margin-top: 4px !important;
            padding-top: 4px !important;
          }
          .compact-lobby {
            padding: 12px !important;
            gap: 8px !important;
            margin-top: 4px !important;
            margin-bottom: 4px !important;
          }
          .compact-raise-panel {
            padding: 8px !important;
            gap: 6px !important;
          }
          .compact-raise-panel-title {
            display: none !important;
          }
        }

        @media (max-height: 480px) {
          .compact-mobile-hide {
            display: none !important;
          }
          .compact-mobile-control {
            padding-top: 4px !important;
            padding-bottom: 4px !important;
            gap: 4px !important;
            margin-top: 4px !important;
          }
          .compact-mobile-btn {
            padding-top: 7px !important;
            padding-bottom: 7px !important;
            font-size: 10px !important;
          }
          .game-board-container {
            margin-top: 4px !important;
            margin-bottom: 4px !important;
          }
          .compact-cashout-section {
            margin-top: 4px !important;
            padding-top: 4px !important;
          }
          .compact-lobby {
            padding: 12px !important;
            gap: 8px !important;
            margin-top: 4px !important;
            margin-bottom: 4px !important;
          }
          .compact-raise-panel {
            padding: 8px !important;
            gap: 6px !important;
          }
          .compact-raise-panel-title {
            display: none !important;
          }
        }
      `}</style>
      {/* ── Topbar HUD ── */}
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between bg-slate-900/65 border border-slate-700/25 rounded-2xl p-2.5 sm:px-4 sm:py-2 shadow-lg backdrop-blur-sm gap-2 compact-mobile-hide">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => { stopGame(); router.push("/dashboard/game") }}
            className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={15} />
          </button>
          <div className="min-w-0">
            <h1 className="text-xs font-black flex items-center gap-1.5 uppercase tracking-wider truncate">
              <Trophy size={13} className="text-amber-400 shrink-0" /> Cuan Poker
            </h1>
            <p className="text-[8px] text-slate-400 font-medium truncate">Texas Hold'em - Kasino Cuan</p>
          </div>
        </div>

        {/* Level Bar */}
        <div className="hidden xs:flex flex-col items-center gap-0.5 scale-90 shrink-0">
          <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest leading-none">Level 9</span>
          <div className="w-24 h-1.5 bg-slate-950/80 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full w-2/3 bg-sky-400 rounded-full" />
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="bg-slate-800/80 border border-slate-700/30 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-xl flex items-center gap-1 shrink-0 whitespace-nowrap">
            <BatteryCharging size={12} className="text-emerald-400 shrink-0" />
            <span className="text-xs font-bold tabular-nums leading-none">{localEnergy}</span>
            <span className="text-[9px] sm:text-[10px] text-emerald-400 leading-none">/ {config?.energyMax}</span>
          </div>
          <button onClick={() => setAudioEnabled(!audioEnabled)} className="p-1.5 rounded-xl bg-slate-800/80 text-emerald-400 hover:bg-slate-700 transition-colors cursor-pointer shrink-0">
            {audioEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>
        </div>
      </div>

      {/* ── Main Scaled Poker Board Area ── */}
      <div className="flex-1 flex items-center justify-center overflow-hidden relative game-board-container">
        {isPlaying ? (
          <div
            className="relative w-full overflow-hidden"
            style={{ height: `${384 * tableScale}px`, transition: "height 0.2s" }}
          >
            {/* Base sized game canvas scaled dynamically */}
            <div
              ref={tableRef}
              className="w-[768px] h-[384px] shrink-0 absolute top-0 left-1/2"
              style={{
                transform: `translateX(-50%) scale(${tableScale})`,
                transformOrigin: "top center",
              }}
            >
              {/* ── Casino Red felt Poker Table ── */}
              <div
                className="absolute left-[84px] top-[67px] w-[600px] h-[240px] rounded-[120px] flex flex-col items-center justify-center gap-3"
                style={{
                  background: "radial-gradient(ellipse at center, #064e3b 0%, #022c22 75%, #021a14 100%)",
                  border: "12px solid #2d1810",
                  boxShadow: "inset 0 0 50px rgba(0,0,0,0.95), 0 16px 40px rgba(0,0,0,0.85)",
                }}
              >
                {/* Golden inner line accent */}
                <div className="absolute inset-1 rounded-[113px] border-2 border-yellow-500/20 pointer-events-none" />
                {/* White/Stitch inner oval line */}
                <div className="absolute inset-3.5 rounded-[100px] border border-dashed border-white/10 pointer-events-none" />

                {/* Community Cards */}
                <div className="flex gap-2.5 z-10 flex-wrap justify-center animate-fade-in mt-[-15px]">
                  {communityCards.length === 0 ? (
                    <span className="text-[9px] bg-black/60 border border-slate-700/60 px-4 py-1.5 rounded-full text-emerald-400 font-extrabold tracking-widest uppercase animate-pulse">Sebelum Flop</span>
                  ) : communityCards.map((c, i) => (
                    <div key={i} className="shadow-lg transform hover:scale-105 transition-transform duration-200">
                      <CardDisplay card={c} size="sm" />
                    </div>
                  ))}
                </div>

                {/* Pot display in center */}
                <div className="bg-black/60 border border-amber-500/20 px-3 py-1 rounded-full text-center z-10 shadow-md">
                  <span className="text-[8px] text-amber-400 font-bold uppercase tracking-wider">TOTAL TARUHAN </span>
                  <span className="text-xs font-black text-white ml-0.5 tabular-nums">{pot}</span>
                </div>

                {/* Hands/Showdown notification overlay inside table */}
                {showdownText && (
                  <div className="absolute inset-x-8 top-3.5 z-20 bg-slate-950/90 border border-amber-500/25 rounded-xl px-4 py-1.5 text-center text-[9px] text-emerald-400 font-bold leading-relaxed shadow-lg">
                    {showdownText}
                  </div>
                )}
              </div>

              {/* ── Absolute Player Seats on Scaled Canvas ── */}
              {/* Seat 1: Anda (Bottom Center) - Dealer is Bot Ema (Index 4) */}
              <div className="absolute left-[324px] top-[260px] z-20">
                <PlayerSeat player={players[0]} isActive={activePlayerIdx === 0} roundState={round} isHuman isDealer={false} position="bottom" />
              </div>

              {/* Seat 2: Bot Budi (Bottom Left) */}
              <div className="absolute left-[5px] top-[225px] z-20">
                <PlayerSeat player={players[1]} isActive={activePlayerIdx === 1} roundState={round} position="left" />
              </div>

              {/* Seat 3: Bot Cici (Top Left) */}
              <div className="absolute left-[20px] top-[45px] z-20">
                <PlayerSeat player={players[2]} isActive={activePlayerIdx === 2} roundState={round} position="top-left" />
              </div>

              {/* Seat 4: Bot Dedi (Top Right) */}
              <div className="absolute right-[20px] top-[45px] z-20">
                <PlayerSeat player={players[3]} isActive={activePlayerIdx === 3} roundState={round} position="top-right" />
              </div>

              {/* Seat 5: Bot Ema (Bottom Right) - Dealer */}
              <div className="absolute right-[5px] top-[225px] z-20">
                <PlayerSeat player={players[4]} isActive={activePlayerIdx === 4} roundState={round} isDealer position="right" />
              </div>
            </div>
          </div>
        ) : (
          /* Lobby display if not playing */
          <div className="w-full max-w-sm mx-auto my-6 bg-slate-900/90 border border-slate-700/35 rounded-3xl p-6 text-center shadow-xl backdrop-blur-sm flex flex-col items-center gap-4 animate-fade-in compact-lobby">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center shadow-md">
              <Trophy size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white uppercase tracking-wider">Texas Hold'em Poker</h2>
              <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed max-w-xs">
                Tantang 4 bot AI tangguh. Kumpulkan chip kemenangan sebanyak-banyaknya dan cairkan menjadi Saldo Dollar nyata!
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full">
              <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/20 text-center">
                <p className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider">Energi Masuk</p>
                <p className="text-sm font-black text-white mt-0.5">{config?.pokerEnergyCost ?? 20}</p>
              </div>
              <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/20 text-center">
                <p className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider">Chip Awal</p>
                <p className="text-sm font-black text-white mt-0.5">{config?.pokerChipsPerEnergy ?? 50}</p>
              </div>
            </div>
            {localEnergy < (config?.pokerEnergyCost ?? 20) ? (
              <div className="w-full flex flex-col gap-2">
                <p className="text-[10px] text-rose-400 font-extrabold uppercase tracking-wide">Energi Tidak Cukup!</p>
                <button
                  onClick={() => router.push("/dashboard/game/refill")}
                  className="w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-2xl shadow-lg hover:opacity-90 text-xs uppercase cursor-pointer"
                >
                  Isi Energi
                </button>
              </div>
            ) : (
              <button
                onClick={initGame}
                className="w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-2xl shadow-lg hover:opacity-90 text-xs uppercase cursor-pointer"
              >
                Mulai Main
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Actions / Control Panel ── */}
      <div className="w-full max-w-4xl mx-auto flex flex-col gap-2 relative z-30 compact-mobile-control">
        
        {/* Regular Game Action Buttons */}
        {isPlaying && (
          <div className="w-full">
            {round !== "showdown" && activePlayerIdx === 0 ? (
              <div className="grid grid-cols-4 gap-2 px-1">
                {/* HAND ranking button */}
                <button
                  onClick={() => setShowHandModal(true)}
                  className="py-3.5 bg-slate-900/90 border border-slate-700/80 hover:bg-slate-800 text-slate-300 font-black rounded-xl text-xs uppercase cursor-pointer compact-mobile-btn"
                >
                  Kombinasi
                </button>
                {/* BALIK (Fold) */}
                <button
                  onClick={() => executePlayerAction("fold")}
                  className="py-3.5 bg-gradient-to-b from-blue-600 to-blue-700 hover:opacity-90 text-white font-black rounded-xl text-xs uppercase cursor-pointer shadow compact-mobile-btn"
                >
                  Balik
                </button>
                {/* IKUT (Call / Check) */}
                <button
                  onClick={() => executePlayerAction(currentCallBet - (players[0]?.betThisRound || 0) === 0 ? "check" : "call")}
                  className="py-3.5 bg-gradient-to-b from-emerald-600 to-emerald-700 hover:opacity-90 text-white font-black rounded-xl text-xs uppercase cursor-pointer shadow compact-mobile-btn"
                >
                  Ikut
                </button>
                {/* NAIK (Raise) */}
                <button
                  onClick={handleRaiseClick}
                  className="py-3.5 bg-gradient-to-b from-red-600 to-red-700 hover:opacity-90 text-white font-black rounded-xl text-xs uppercase cursor-pointer shadow compact-mobile-btn"
                >
                  Naik
                </button>
              </div>
            ) : round !== "showdown" && players[0]?.isFolded ? (
              /* If player is folded, show a premium Skip Bot Turns button to jump straight to result */
              <button
                onClick={handleSkipHand}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white font-black rounded-xl text-xs uppercase cursor-pointer shadow-md animate-pulse flex items-center justify-center gap-1.5 compact-mobile-btn"
              >
                Lewati Taruhan Bot &amp; Lihat Hasil
              </button>
            ) : round === "showdown" ? (
              <button
                onClick={() => startNewHand(players, chips)}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-xl text-xs uppercase cursor-pointer shadow-md compact-mobile-btn"
              >
                Mulai Hand Baru
              </button>
            ) : (
              <div className="w-full text-center py-3 text-[10px] text-slate-400 font-bold italic animate-pulse">
                Menunggu giliran bot...
              </div>
            )}

            {/* Cashout options */}
            <div className="flex flex-col items-center gap-1 w-full mt-3 pt-2 border-t border-slate-800 compact-cashout-section compact-mobile-hide">
              <button
                onClick={handleCashoutClick}
                disabled={submittingChips}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black rounded-xl text-xs hover:opacity-90 disabled:opacity-50 cursor-pointer shadow compact-mobile-btn"
              >
                {submittingChips ? "Memproses..." : "Klaim & Keluar (Cashout)"}
              </button>
              <span className="text-[9px] text-slate-400 font-semibold leading-tight mt-0.5">
                Taksiran Cuan: {formatCurrency(chips / (config?.pokerChipToRp ?? 100))}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL: Naikkan Taruhan ── */}
      {isPlaying && showRaisePanel && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-slate-900 border border-slate-750 rounded-3xl p-4 max-w-xs w-full shadow-2xl relative flex flex-col gap-3">
            <button
              onClick={cancelRaise}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 cursor-pointer"
            >
              <X size={14} />
            </button>
            <div className="flex items-center gap-2 mb-1">
              <Info size={15} className="text-red-400" />
              <h3 className="text-xs font-black uppercase text-white">Naikkan Taruhan</h3>
            </div>
            
            <p className="text-[10px] text-slate-455 leading-normal">
              Min: <span className="text-white font-extrabold">{Math.max(currentCallBet + 2, 4)} koin</span> / Dompet: <span className="text-white font-extrabold">{players[0]?.chips} koin</span>
            </p>

            {/* Adjuster */}
            <div className="flex items-center justify-center gap-5 bg-slate-950/60 rounded-xl py-2 border border-slate-800/80">
              <button
                onClick={() => adjustRaise(-2)}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer border border-slate-700"
              >
                <Minus size={12} />
              </button>
              <div className="text-center min-w-[60px]">
                <span className="text-xl font-black text-amber-400 tabular-nums">{raiseAmount}</span>
                <span className="text-[8px] text-slate-500 block">koin</span>
              </div>
              <button
                onClick={() => adjustRaise(2)}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer border border-slate-700"
              >
                <Plus size={12} />
              </button>
            </div>

            {/* Quick Multipliers */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setMultiplier(2)}
                className="py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700/50 rounded-lg text-[9px] font-bold text-slate-200 cursor-pointer"
              >
                2x Taruhan
              </button>
              <button
                onClick={() => setMultiplier(3)}
                className="py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700/50 rounded-lg text-[9px] font-bold text-slate-200 cursor-pointer"
              >
                3x Taruhan
              </button>
              <button
                onClick={() => setMultiplier(4)}
                className="py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700/50 rounded-lg text-[9px] font-bold text-slate-200 cursor-pointer"
              >
                4x Taruhan
              </button>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                onClick={cancelRaise}
                className="py-2 bg-slate-800 hover:bg-slate-750 text-slate-400 font-bold rounded-xl text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={confirmRaise}
                className="py-2 bg-gradient-to-r from-red-600 to-red-700 hover:opacity-90 text-white font-black rounded-xl text-xs cursor-pointer shadow"
              >
                Naik
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: HAND Cheat Sheet ── */}
      {showHandModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/60 rounded-3xl p-5 max-w-sm w-full shadow-2xl relative flex flex-col max-h-[85vh]">
            <button
              onClick={() => setShowHandModal(false)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 cursor-pointer"
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-2 mb-3">
              <Info size={16} className="text-amber-400" />
              <h3 className="text-sm font-black uppercase text-white">Panduan Susunan Kartu (Hand)</h3>
            </div>
            
            {/* Hand lists scrolling */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 text-slate-350">
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-amber-400 leading-none">1. Royal Flush</p>
                <p className="text-[9px] mt-0.5">Kombinasi 10, J, Q, K, A dengan kembang yang sama.</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">2. Straight Flush</p>
                <p className="text-[9px] mt-0.5">5 kartu berurutan nilai angkanya dengan kembang sama.</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">3. Four of a Kind</p>
                <p className="text-[9px] mt-0.5">4 kartu dengan nilai angka yang sama (contoh: K, K, K, K).</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">4. Full House</p>
                <p className="text-[9px] mt-0.5">3 kartu berangka sama + 1 pasang kartu berangka sama (Pair).</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">5. Flush</p>
                <p className="text-[9px] mt-0.5">5 kartu dengan kembang yang sama (tidak harus berurutan).</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">6. Straight</p>
                <p className="text-[9px] mt-0.5">5 kartu berurutan nilai angkanya (kembang bebas/acak).</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">7. Three of a Kind</p>
                <p className="text-[9px] mt-0.5">3 kartu dengan nilai angka yang sama (contoh: 8, 8, 8).</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">8. Two Pair</p>
                <p className="text-[9px] mt-0.5">Dua pasang kartu berangka sama (contoh: A-A dan Q-Q).</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">9. One Pair</p>
                <p className="text-[9px] mt-0.5">Satu pasang kartu berangka sama (contoh: 10-10).</p>
              </div>
              <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800">
                <p className="text-[10px] font-black text-slate-200 leading-none">10. High Card</p>
                <p className="text-[9px] mt-0.5">Kartu tertinggi jika tidak ada kombinasi di atas.</p>
              </div>
            </div>
            
            <button
              onClick={() => setShowHandModal(false)}
              className="w-full mt-3 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-black rounded-xl cursor-pointer"
            >
              Tutup Panduan
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL: Konfirmasi Cashout ── */}
      {modalType === "cashout" && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-slate-900 border border-amber-500/35 rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl relative">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-3 text-amber-400">
              <Trophy size={24} />
            </div>
            <h3 className="text-sm font-black text-white mb-2">Konfirmasi Cashout</h3>
            <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">
              Apakah Anda yakin ingin menukarkan chip Anda sekarang? Semua koin Anda akan disimpan dan langsung dimasukkan ke saldo Dollar akun Anda.
            </p>
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 mb-4 flex flex-col gap-1">
              <div className="flex justify-between items-center text-[9px] text-slate-500 font-semibold">
                <span>Chip Ditukar:</span>
                <span className="text-white font-black">{chips} koin</span>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold border-t border-slate-900 pt-1.5 mt-0.5">
                <span>Taksiran Saldo:</span>
                <span className="text-amber-400 font-black">{formatCurrency(chips / (config?.pokerChipToRp ?? 100))}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setModalType(null)}
                className="py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-350 font-bold rounded-xl text-[11px] cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={executeCashout}
                className="py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black rounded-xl text-[11px] hover:opacity-90 cursor-pointer shadow"
              >
                Ya, Cashout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: Chips Habis / Revive ── */}
      {modalType === "revive" && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-emerald-700/40 rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl">
            <Coins className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h3 className="text-sm font-black text-white mb-1">Chips Habis!</h3>
            <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">
              Tonton 1 iklan sponsor untuk mendapatkan rebuy gratis <span className="text-emerald-400 font-bold">+50 chips</span>!
            </p>
            {refillState === "idle" && (
              <>
                <button onClick={triggerRevive} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-xl text-xs mb-2 cursor-pointer">
                  Rebuy +50 Chips
                </button>
                <button onClick={() => { setModalType(null); setIsPlaying(false) }} className="w-full py-2 text-[11px] text-slate-400 cursor-pointer">
                  Kembali ke Lobi
                </button>
              </>
            )}
            {refillState === "cooldown" && (
              <p className="text-2xl font-black text-emerald-400">{cooldownLeft}d</p>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL: Cashout Berhasil ── */}
      {modalType === "gameover" && gameResult && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-emerald-700/40 rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl">
            <Trophy size={36} className="text-amber-400 mx-auto mb-3" />
            <h3 className="text-sm font-black text-white mb-1">Berhasil Cashout!</h3>
            <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">{gameResult.message}</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-slate-800 rounded-xl p-3">
                <p className="text-[8px] text-slate-500 uppercase mb-1">Chips Ditukarkan</p>
                <p className="text-base font-black text-white">{gameResult.score}</p>
              </div>
              <div className="bg-slate-800 rounded-xl p-3">
                <p className="text-[8px] text-slate-500 uppercase mb-1">Saldo Didapat</p>
                <p className="text-sm font-black text-amber-400">{formatCurrency(gameResult.reward)}</p>
              </div>
            </div>
            <button onClick={() => { setModalType(null); setIsPlaying(false) }} className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-black rounded-xl text-xs mb-2 cursor-pointer">
              Main Lagi
            </button>
            <button onClick={() => router.push("/dashboard/game")} className="w-full py-2 text-[11px] text-slate-400 cursor-pointer">
              Kembali ke Hub
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
