"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useGameContext } from "./_shared/GameContext"
import { formatCurrency } from "@/lib/utils"
import {
  Gamepad2, Coins, Zap, MousePointerClick, Play,
  Sparkles, Volume2, VolumeX, ShieldAlert, BatteryCharging,
  Trophy, Grid3X3, Layers, Target, Brain, Boxes, Settings, Dices,
  Crown, Loader2
} from "lucide-react"

type GameCategory = "tap" | "arcade" | "puzzle"

const GAMES = [
  {
    id: "cuantap",
    name: "Cuan Tap",
    desc: "Tap secepat mungkin untuk kumpulkan Dollar!",
    icon: MousePointerClick,
    color: "from-emerald-500 to-emerald-700",
    glowHex: "rgba(16, 185, 129, 0.25)",
    border: "border-emerald-500/20",
    energyKey: null as string | null,
    badge: "Gratis",
    badgeColor: "bg-emerald-500/100/100/100/100/100/100/20 text-emerald-300 border border-emerald-500/20",
    category: "tap" as GameCategory,
  },
  {
    id: "cuancatch",
    name: "Cuan Catch",
    desc: "Tangkap koin dan hindari bom yang berjatuhan.",
    icon: Gamepad2,
    color: "from-amber-500 to-amber-700",
    glowHex: "rgba(245, 158, 11, 0.25)",
    border: "border-amber-500/20",
    energyKey: "catchEnergyCost",
    badge: null,
    badgeColor: "",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanrunner",
    name: "Cuan Runner",
    desc: "Lari dan lompati rintangan sejauh mungkin.",
    icon: Play,
    color: "from-cyan-500 to-cyan-700",
    glowHex: "rgba(6, 182, 212, 0.25)",
    border: "border-cyan-500/20",
    energyKey: "runnerEnergyCost",
    badge: null,
    badgeColor: "",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanmatch",
    name: "Cuan Match",
    desc: "Susun 3 simbol sama dalam 15 langkah.",
    icon: Grid3X3,
    color: "from-violet-500 to-violet-700",
    glowHex: "rgba(139, 92, 246, 0.25)",
    border: "border-violet-500/20",
    energyKey: "matchEnergyCost",
    badge: null,
    badgeColor: "",
    category: "puzzle" as GameCategory,
  },
  {
    id: "flappycuan",
    name: "Flappy Cuan",
    desc: "Terbang melewati pipa tanpa menyentuh!",
    icon: Sparkles,
    color: "from-sky-500 to-sky-700",
    glowHex: "rgba(14, 165, 233, 0.25)",
    border: "border-sky-500/20",
    energyKey: "flappyEnergyCost",
    badge: null,
    badgeColor: "",
    category: "arcade" as GameCategory,
  },
  {
    id: "ularcuan",
    name: "Ular Cuan",
    desc: "Makan koin dan jangan menyentuh dinding.",
    icon: Layers,
    color: "from-lime-500 to-lime-700",
    glowHex: "rgba(132, 204, 22, 0.25)",
    border: "border-lime-500/20",
    energyKey: "snakeEnergyCost",
    badge: null,
    badgeColor: "",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanspace",
    name: "Cuan Space",
    desc: "Tembak asteroid dan lindungi galaksimu!",
    icon: Sparkles,
    color: "from-indigo-500 to-indigo-700",
    glowHex: "rgba(99, 102, 241, 0.25)",
    border: "border-indigo-500/20",
    energyKey: "spaceEnergyCost",
    badge: null,
    badgeColor: "",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanjump",
    name: "Cuan Jump",
    desc: "Lompat platform dan raih ketinggian maksimal!",
    icon: Play,
    color: "from-orange-500 to-orange-700",
    glowHex: "rgba(249, 115, 22, 0.25)",
    border: "border-orange-500/20",
    energyKey: "jumpEnergyCost",
    badge: null,
    badgeColor: "",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuantower",
    name: "Cuan Tower",
    desc: "Susun blok setinggi mungkin dengan presisi!",
    icon: Layers,
    color: "from-teal-500 to-teal-700",
    glowHex: "rgba(20, 184, 166, 0.25)",
    border: "border-teal-500/20",
    energyKey: "towerEnergyCost",
    badge: null,
    badgeColor: "",
    category: "arcade" as GameCategory,
  },
  {
    id: "tictaccuan",
    name: "Tic-Tac-Cuan",
    desc: "Kalahkan bot di papan 3x3! Easy, Medium, Hard.",
    icon: Grid3X3,
    color: "from-rose-500 to-rose-700",
    glowHex: "rgba(244, 63, 94, 0.25)",
    border: "border-rose-500/20",
    energyKey: "tictactoeEnergyCost",
    badge: null,
    badgeColor: "",
    category: "puzzle" as GameCategory,
  },
  {
    id: "cuanmemory",
    name: "Cuan Memory",
    desc: "Temukan semua pasangan kartu sebelum waktu habis!",
    icon: Brain,
    color: "from-fuchsia-500 to-fuchsia-700",
    glowHex: "rgba(217, 70, 239, 0.25)",
    border: "border-fuchsia-500/20",
    energyKey: "memoryEnergyCost",
    badge: "New",
    badgeColor: "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/20",
    category: "puzzle" as GameCategory,
  },
  {
    id: "cuanbreaker",
    name: "Cuan Breaker",
    desc: "Hancurkan semua bata dengan bola dan paddle!",
    icon: Boxes,
    color: "from-red-500 to-red-700",
    glowHex: "rgba(239, 68, 68, 0.25)",
    border: "border-red-500/20",
    energyKey: "breakerEnergyCost",
    badge: "New",
    badgeColor: "bg-red-500/100/100/100/100/100/100/20 text-red-300 border border-red-500/20",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanarcher",
    name: "Cuan Archer",
    desc: "Bidik dan tembak target bergerak dengan tepat!",
    icon: Target,
    color: "from-yellow-500 to-yellow-700",
    glowHex: "rgba(234, 179, 8, 0.25)",
    border: "border-yellow-500/20",
    energyKey: "archerEnergyCost",
    badge: "New",
    badgeColor: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/20",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanbola",
    name: "Cuan Bola",
    desc: "Tanding bola 1vs1 melawan bot karikatur! Cetak gol sebanyak mungkin.",
    icon: Trophy,
    color: "from-emerald-500 to-emerald-700",
    glowHex: "rgba(16, 185, 129, 0.25)",
    border: "border-emerald-500/20",
    energyKey: "soccerEnergyCost",
    badge: "New",
    badgeColor: "bg-emerald-500/100/100/100/100/100/100/20 text-emerald-300 border border-emerald-500/20",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanbolts",
    name: "Cuan Bolts",
    desc: "Lepaskan semua plat logam dengan memindahkan baut-baut penahan!",
    icon: Settings,
    color: "from-teal-600 to-emerald-800",
    glowHex: "rgba(20, 184, 166, 0.25)",
    border: "border-teal-500/20",
    energyKey: "boltsEnergyCost",
    badge: "New",
    badgeColor: "bg-teal-500/100/100/100/100/100/100/20 text-teal-300 border border-teal-500/20",
    category: "puzzle" as GameCategory,
  },
  {
    id: "cuanpoker",
    name: "Cuan Poker",
    desc: "Texas Hold'em vs 4 bot AI! Menang chip = dapat Dollar.",
    icon: Trophy,
    color: "from-slate-400 to-slate-600",
    glowHex: "rgba(100, 116, 139, 0.25)",
    border: "border-white/50/20",
    energyKey: "pokerEnergyCost",
    badge: "Populer",
    badgeColor: "bg-amber-500/100/100/100/100/100/100/20 text-amber-300 border border-amber-500/35 animate-pulse",
    category: "puzzle" as GameCategory,
  },
  {
    id: "cuancrash",
    name: "Cuan Crash",
    desc: "Terbangkan roket cuan dan lakukan Cash Out sebelum meledak secara acak!",
    icon: Zap,
    color: "from-amber-600 to-rose-700",
    glowHex: "rgba(245, 158, 11, 0.25)",
    border: "border-amber-500/20",
    energyKey: "crashEnergyCost",
    badge: "Greget",
    badgeColor: "bg-rose-500/20 text-rose-300 border border-rose-500/20 animate-pulse",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanhit",
    name: "Cuan Hit",
    desc: "Tancapkan semua baut ke gerigi besi yang berputar acak tanpa bertabrakan!",
    icon: Target,
    color: "from-violet-500 to-indigo-700",
    glowHex: "rgba(139, 92, 246, 0.25)",
    border: "border-violet-500/20",
    energyKey: "hitEnergyCost",
    badge: "Greget",
    badgeColor: "bg-violet-500/100/100/100/100/100/100/20 text-violet-300 border border-violet-500/20 animate-pulse",
    category: "arcade" as GameCategory,
  },
  {
    id: "cuanplinko",
    name: "Cuan Plinko",
    desc: "Jatuhkan koin emas dan raih pengali multiplier tertinggi di kantong jackpot!",
    icon: Coins,
    color: "from-yellow-500 to-amber-700",
    glowHex: "rgba(234, 179, 8, 0.25)",
    border: "border-yellow-500/20",
    energyKey: "plinkoEnergyCost",
    badge: "Greget",
    badgeColor: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/20 animate-pulse",
    category: "puzzle" as GameCategory,
  },
  {
    id: "ulartangga",
    name: "Ular Tangga",
    desc: "Tantang pemain lain 1vs1 secara real-time! Gulirkan dadu, naiki tangga, hindari ular, dan sabotase lawan untuk memenangkan taruhan saldo.",
    icon: Dices,
    color: "from-emerald-500 to-teal-700",
    glowHex: "rgba(16, 185, 129, 0.25)",
    border: "border-emerald-500/20",
    energyKey: null as string | null,
    badge: "1vs1 PvP",
    badgeColor: "bg-emerald-500/100/100/100/100/100/100/20 text-emerald-300 border border-emerald-500/20",
    category: "puzzle" as GameCategory,
  },
]

function GameHubContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")
  const { config, status, localEnergy, loading, audioEnabled, setAudioEnabled } = useGameContext()
  const [activeTab, setActiveTab] = useState<"all" | "tap" | "arcade" | "puzzle" | "leaderboard">("all")
  const [leaderboard, setLeaderboard] = useState<any[]>([])
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false)

  useEffect(() => {
    if (tabParam === "leaderboard") {
      setActiveTab("leaderboard")
    } else if (tabParam === "all" || tabParam === "tap" || tabParam === "arcade" || tabParam === "puzzle") {
      setActiveTab(tabParam)
    } else {
      setActiveTab("all")
    }
  }, [tabParam])

  useEffect(() => {
    if (activeTab === "leaderboard") {
      setLoadingLeaderboard(true)
      fetch("/api/user/game/leaderboard")
        .then(r => r.json())
        .then(data => {
          if (data && data.leaderboard) {
            setLeaderboard(data.leaderboard)
          }
        })
        .catch(err => console.error(err))
        .finally(() => setLoadingLeaderboard(false))
    }
  }, [activeTab])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="relative">
          <Gamepad2 size={40} className="text-emerald-500 animate-bounce" />
          <div className="absolute inset-0 rounded-full bg-emerald-500/100/100/100/100/100/100/20 animate-ping pointer-events-none" />
        </div>
        <p className="text-xs font-black tracking-widest uppercase text-emerald-400 animate-pulse mt-2">Memasuki Game Zone...</p>
      </div>
    )
  }

  if (config && !config.enabled) {
    return (
      <div className="w-full max-w-md mx-auto bg-slate-900 border border-red-500/20 rounded-lg p-4 text-center shadow-2xl mt-12">
        <div className="w-16 h-16 rounded-full bg-red-500/100/100/100/100/100/100/10 flex items-center justify-center mx-auto mb-4 text-red-500">
          <ShieldAlert size={32} />
        </div>
        <h2 className="text-lg font-black text-white uppercase tracking-wider mb-2">Game Zone Ditutup</h2>
        <p className="text-xs text-slate-455 font-medium leading-relaxed">
          Maaf, area permainan saat ini sedang dinonaktifkan oleh administrator untuk pemeliharaan sistem. Silakan kembali lagi nanti.
        </p>
      </div>
    )
  }

  const filteredGames = GAMES.filter(g => activeTab === "all" || g.category === activeTab)

  return (
    <div className="w-full pb-24 bg-transparent">
      {/* Header HUD */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
        
        {/* Title HUD block */}
        <div className="flex items-center justify-between w-full md:w-auto">
          <div>
            <h1 className="text-lg sm:text-xl md:text-2xl font-black tracking-wider flex items-center gap-2.5 uppercase text-slate-100">
              <Gamepad2 size={24} className="text-emerald-500 shrink-0" />
              Cuan Arena
            </h1>
            <p className="text-[10px] sm:text-[11px] md:text-[12px] text-slate-500 font-bold mt-1 tracking-wide">
              Kerjakan tantangan permainan harian dan cairkan dollar asli!
            </p>
          </div>
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="md:hidden bg-slate-900 border border-white/5 p-2.5 rounded-none text-slate-500 hover:bg-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
          >
            {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>

        {/* Player stats HUD panel */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="grid grid-cols-2 gap-2.5 w-full md:flex md:items-center md:gap-4 md:w-auto">
            {/* Energy Box */}
            <div className="bg-slate-900 border border-white/5 p-2.5 sm:p-3 px-3 sm:px-4 rounded-none flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex w-10 h-10 rounded-none bg-emerald-500/100/100/100/100/100/10 items-center justify-center text-emerald-400 shrink-0">
                <BatteryCharging size={20} className="animate-pulse" />
              </div>
              <div className="min-w-0">
                <p className="text-[8px] text-emerald-400 font-extrabold uppercase tracking-widest mb-0.5 sm:mb-1">Energi</p>
                <p className="text-xs sm:text-sm font-black text-slate-100 leading-none whitespace-nowrap">
                  {localEnergy} <span className="text-[9px] sm:text-[10px] text-slate-400 font-medium">/ {config?.energyMax}</span>
                </p>
                <div className="w-16 sm:w-24 h-1 bg-slate-700 rounded-full overflow-hidden mt-1.5">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
                    style={{ width: `${(localEnergy / (config?.energyMax ?? 100)) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Daily Earnings Box */}
            <div className="bg-slate-900 border border-white/5 p-2.5 sm:p-3 px-3 sm:px-4 rounded-none flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex w-10 h-10 rounded-none bg-amber-500/100/100/100/100/100/10 items-center justify-center text-amber-400 shrink-0">
                <Coins size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[8px] text-amber-400 font-extrabold uppercase tracking-widest mb-0.5 sm:mb-1">Cuan Hari Ini</p>
                <p className="text-xs sm:text-sm font-black text-slate-100 leading-none whitespace-nowrap">
                  {formatCurrency(status?.earnedToday || 0)}
                  <span className="text-[9px] sm:text-[10px] text-slate-400 font-medium ml-0.5">/ {formatCurrency(config?.dailyMaxEarning || 0)}</span>
                </p>
                <div className="w-16 sm:w-24 h-1 bg-slate-700 rounded-none overflow-hidden mt-1.5">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-none"
                    style={{ width: `${Math.min(100, ((status?.earnedToday ?? 0) / (config?.dailyMaxEarning ?? 1)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Audio toggle button (desktop) */}
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="hidden md:flex bg-slate-900 border border-white/5 p-3 rounded-none text-slate-500 hover:bg-slate-900 items-center justify-center shrink-0 cursor-pointer transition-all"
          >
            {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 scrollbar-none relative z-10">
        {(["all", "tap", "arcade", "puzzle", "leaderboard"] as const).map(tab => {
          const labels = { 
            all: "Semua Arena", 
            tap: "Tap & Idle", 
            arcade: "Petualangan Seru", 
            puzzle: "Asah Otak & Kartu",
            leaderboard: "Papan Peringkat"
          }
          const isActive = activeTab === tab
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4.5 py-2 rounded-none text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all shrink-0 ${
                isActive 
                  ? "bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.35)] scale-98" 
                  : "bg-slate-900/50 border border-slate-800/80 text-slate-400 hover:text-white hover:border-slate-700"
              }`}
            >
              {labels[tab]}
            </button>
          );
        })}
      </div>

      {activeTab === "leaderboard" ? (
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 max-w-2xl mx-auto shadow-sm text-slate-100 relative overflow-hidden bg-batik select-none">
          <div className="flex items-center gap-3 mb-6 border-b border-emerald-500/15 pb-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/10 flex items-center justify-center text-emerald-400 shrink-0">
              <Trophy className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white uppercase tracking-wider">Papan Peringkat Global</h2>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Top 20 pemain dengan XP tertinggi di CuanFlix.</p>
            </div>
          </div>

          {loadingLeaderboard ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              <p className="text-xs text-slate-500 font-medium">Memuat peringkat...</p>
            </div>
          ) : leaderboard.length === 0 ? (
            <p className="text-center py-12 text-xs text-slate-500 font-medium">Tidak ada data peringkat.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {leaderboard.map((player) => {
                const isTop3 = player.rank <= 3
                
                const rankColor = 
                  player.rank === 1 ? "bg-amber-400 text-slate-950 border-amber-500/20" :
                  player.rank === 2 ? "bg-slate-200 text-slate-200 border-slate-350/20" :
                  player.rank === 3 ? "bg-amber-500/100/100/100/100/100/15 text-amber-800 border-amber-200/20" :
                  "bg-slate-900 text-slate-500 border-slate-105"

                return (
                  <div 
                    key={player.id} 
                    className={`flex items-center justify-between p-3.5 rounded-lg border transition-all duration-300 ${
                      player.isCurrentUser 
                        ? "bg-emerald-500/100/100/100/100/100/100/[0.04] border-emerald-500 shadow-md shadow-emerald-500/5" 
                        : "bg-slate-900/60 border-emerald-500/15 hover:border-emerald-250/50 hover:bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Rank Number Badge */}
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black border shrink-0 ${rankColor}`}>
                        {isTop3 ? (
                          <Crown size={12} className="fill-current" />
                        ) : (
                          player.rank
                        )}
                      </span>

                      {/* Avatar */}
                      <div className="w-8.5 h-8.5 rounded-lg bg-slate-700 border border-white/5 overflow-hidden flex items-center justify-center text-slate-300 text-xs font-black shrink-0">
                        {player.avatar ? (
                          <img src={player.avatar} alt={player.name} className="w-full h-full object-cover" />
                        ) : (
                          player.name?.[0]?.toUpperCase() || 'U'
                        )}
                      </div>

                      {/* Name and Level */}
                      <div className="min-w-0">
                        <p className={`text-xs font-bold truncate flex items-center gap-1.5 ${player.isCurrentUser ? "text-emerald-400 font-extrabold" : "text-white"}`}>
                          {player.name}
                          {player.isCurrentUser && (
                            <span className="text-[7.5px] bg-emerald-500/100/100/100/100/100/100 text-white font-black px-1.5 py-0.5 rounded-full select-none tracking-widest uppercase">
                              Kamu
                            </span>
                          )}
                        </p>
                        <p className="text-[9.5px] text-slate-500 font-semibold mt-0.5">{player.levelName}</p>
                      </div>
                    </div>

                    {/* XP Score */}
                    <div className="text-right shrink-0">
                      <p className="text-[12px] font-extrabold text-emerald-400">{player.xp} XP</p>
                      <p className="text-[8.5px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">Peringkat {player.rank}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        /* Game Grid */
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 relative z-10">
          {/* Refill Energy Card (Bypasses filter so it is always accessible) */}
          <div
            className="group relative rounded-none p-4 sm:p-4 flex flex-col justify-between min-h-[170px] sm:min-h-[200px] bg-gradient-to-br from-amber-50 to-amber-100/60 border border-amber-200 hover:border-amber-400/60 hover:shadow-[0_10px_25px_rgba(245,158,11,0.12)] transition-all duration-300 overflow-hidden cursor-pointer"
            onClick={() => router.push("/dashboard/game/refill")}
          >
            <div className="absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br from-yellow-400 to-amber-500 opacity-20 group-hover:opacity-30 rounded-full blur-2xl pointer-events-none transition-opacity duration-300" />
            
            <div className="flex items-start justify-between">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-none bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-lg shadow-yellow-500/20 shrink-0">
                <Zap className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-slate-950 animate-pulse" />
              </div>
              <span className="text-[9px] sm:text-[10px] font-black bg-amber-600 text-white px-2.5 py-0.5 rounded-none select-none shadow-sm">
                Isi Ulang
              </span>
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-amber-950 tracking-wide">Refill Energi</h3>
              <p className="text-[10px] sm:text-[11px] text-amber-800/90 font-bold mt-1 leading-normal">
                Tonton sponsor singkat untuk memulihkan energi game kamu secara gratis.
              </p>
            </div>
            <button className="w-full py-2 rounded-none text-[10px] sm:text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:opacity-90 transition-all shadow shadow-amber-500/20 active:scale-98">
              Klaim Energi
            </button>
          </div>

          {/* Dynamic Games List */}
          {filteredGames.map(game => {
            const Icon = game.icon
            const energyCost = game.energyKey && config ? (config[game.energyKey] ?? 10) : 0
            const canPlay = game.energyKey === null || localEnergy >= energyCost

            const handlePlayClick = () => {
              if (canPlay) {
                router.push(`/dashboard/game/${game.id}`)
              } else {
                router.push("/dashboard/game/refill")
              }
            }

            return (
              <div
                key={game.id}
                style={{ "--glow-color": game.glowHex } as React.CSSProperties}
                className="group relative glass-panel glass-panel-hover rounded-none p-4 sm:p-4 flex flex-col justify-between min-h-[170px] sm:min-h-[200px] transition-all duration-300 overflow-hidden cursor-pointer"
                onClick={handlePlayClick}
              >
                {/* Inner ambient card gradient */}
                <div className={`absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br ${game.color} opacity-0 group-hover:opacity-10 rounded-full blur-2xl pointer-events-none transition-opacity duration-300`} />

                <div className="flex items-start justify-between">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-none bg-gradient-to-br ${game.color} flex items-center justify-center shadow-lg shrink-0`}>
                    <Icon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {game.badge && (
                      <span className={`text-[8.5px] sm:text-[9px] font-black px-1.5 sm:px-2 py-0.5 rounded-none select-none ${game.badgeColor}`}>
                        {game.badge}
                      </span>
                    )}
                    {game.energyKey !== null ? (
                      <span className="text-[9.5px] sm:text-[10px] font-bold text-emerald-450/90 flex items-center gap-0.5 sm:gap-1 select-none">
                        <Zap size={9.5} className="text-emerald-400 fill-emerald-400" />
                        <span className="text-slate-300">{energyCost}</span> <span className="text-[8.5px] text-slate-500">Energi</span>
                      </span>
                    ) : (
                      <span className="text-[9.5px] sm:text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider select-none">Gratis</span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs sm:text-sm font-black text-white tracking-wide">{game.name}</h3>
                  <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold mt-1 leading-normal line-clamp-2">{game.desc}</p>
                </div>

                <button
                  className={`w-full py-2 rounded-none text-[10px] sm:text-[11px] font-black transition-all uppercase tracking-wider ${
                    canPlay
                      ? "bg-slate-900 text-white border border-white/5 hover:border-white/30 hover:bg-slate-900 active:scale-[0.98]"
                      : "bg-slate-700 border border-white/5 text-slate-400 cursor-not-allowed"
                  }`}
                  onClick={e => {
                    e.stopPropagation()
                    handlePlayClick()
                  }}
                >
                  {canPlay ? "Mainkan" : "Energi Habis"}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function GameHubPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Gamepad2 size={40} className="text-emerald-500 animate-bounce" />
        <p className="text-xs font-black tracking-widest uppercase text-emerald-400 animate-pulse mt-2">Memasuki Game Zone...</p>
      </div>
    }>
      <GameHubContent />
    </Suspense>
  )
}
