"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import {
  Activity, Search, X, RefreshCw, ChevronRight, Shield,
  Zap, TrendingUp, Clock, AlertTriangle, CheckCircle,
  Gamepad2, Users, Bot, BarChart2, Coins, Moon, Flame
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────────────────────────
interface MemberActivity {
  userId: string
  name: string
  email: string
  avatar: string | null
  isBanned: boolean
  energy: number
  earnedToday: number
  lastPlayAt: string
  totalGames7d: number
  earned7d: number
  botScore: number
  botFactors: { burst: number; consistency: number; limitHit: number; nightPlay: number }
}

interface DailyActivity { date: string; games: number; earned: number }

interface GameBreakdown {
  count: number; totalEarned: number; avgEarned: number
}

interface UserDetail {
  user: {
    id: string; name: string; email: string; avatar: string | null
    isBanned: boolean; xp: number; createdAt: string
    energy: number; earnedToday: number; lastPlayAt: string | null
  }
  botScore: number
  botFactors: { burst: number; consistency: number; limitHit: number; nightPlay: number }
  dailyActivity: DailyActivity[]
  gameBreakdown: Record<string, GameBreakdown>
  recentTxs: { id: string; amount: number; refId: string | null; gameLabel: string; description: string; createdAt: string }[]
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getBotLevel(score: number) {
  if (score >= 61) return { label: "Indikasi Bot", color: "text-red-400", bg: "bg-red-500/100/100/100/100/10 border-red-200", badge: "bg-red-500/100/100/100/100/15 text-red-400", dot: "bg-red-500/100/100/100/100/100" }
  if (score >= 31) return { label: "Mencurigakan", color: "text-amber-400", bg: "bg-amber-500/100/100/100/100/10 border-amber-200", badge: "bg-amber-500/100/100/100/100/15 text-amber-400", dot: "bg-amber-500/100/100/100/100/100" }
  return { label: "Normal", color: "text-emerald-400", bg: "bg-emerald-500/100/100/100/100/10 border-emerald-200", badge: "bg-emerald-500/100/100/100/100/15 text-emerald-400", dot: "bg-emerald-500/100/100/100/100/100" }
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—"
  const dt = new Date(d)
  return dt.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
}

function fmtRp(n: number) {
  return formatCurrency(n)
}

const GAME_LABELS: Record<string, string> = {
  tap: "Cuan Tap", catch: "Cuan Catch", runner: "Cuan Runner", match: "Cuan Match", flappy: "Flappy Cuan", snake: "Ular Cuan", space: "Cuan Space", jump: "Cuan Jump", tower: "Cuan Tower", tictactoe: "Tic-Tac-Cuan"
}

const GAME_COLORS: Record<string, string> = {
  tap: "bg-violet-500/100/100/100/100/15 text-violet-400",
  catch: "bg-blue-500/100/100/100/100/15 text-blue-400",
  runner: "bg-orange-100 text-orange-700",
  match: "bg-pink-100 text-pink-700",
  flappy: "bg-teal-500/100/100/100/100/15 text-teal-400",
  snake: "bg-emerald-500/100/100/100/100/15 text-emerald-400",
  space: "bg-indigo-100 text-indigo-400",
  jump: "bg-sky-100 text-sky-700",
  tower: "bg-cyan-100 text-cyan-700",
  tictactoe: "bg-rose-100 text-rose-700"
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────
function UserDetailModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [detail, setDetail] = useState<UserDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const res = await fetch(`/api/admin/sys-ops-control/activity/${userId}`)
        if (!res.ok) throw new Error("Gagal memuat")
        const data = await res.json()
        setDetail(data)
      } catch {
        toast.error("Gagal memuat detail user")
        onClose()
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [userId, onClose])

  const bot = detail ? getBotLevel(detail.botScore) : null
  const maxDailyGames = detail ? Math.max(...detail.dailyActivity.map(d => d.games), 1) : 1

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      {/* Backdrop */}
      <div className="flex-1 bg-black/40 backdrop-blur-sm" />

      {/* Drawer */}
      <div
        className="w-full max-w-[480px] bg-[#f0fdf4] h-full overflow-y-auto shadow-2xl flex flex-col animate-slide-in-right"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-emerald-700 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500/100/100/100/100/100 flex items-center justify-center text-white font-black text-sm">
              {detail?.user.name?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div>
              <p className="font-extrabold text-white text-[14px] leading-tight">{detail?.user.name ?? "Memuat..."}</p>
              <p className="text-emerald-200 text-[11px]">{detail?.user.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white hover:text-emerald-200 transition-colors">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <RefreshCw size={28} className="text-emerald-400 animate-spin" />
          </div>
        ) : detail ? (
          <div className="p-4 space-y-4">

            {/* Bot Score Card */}
            <div className={`rounded-lg border p-4 ${bot!.bg}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Bot size={16} className={bot!.color} />
                  <span className={`text-[12px] font-extrabold uppercase tracking-wider ${bot!.color}`}>Bot Score</span>
                </div>
                <span className={`text-2xl font-black ${bot!.color}`}>{detail.botScore}%</span>
              </div>

              {/* Score bar */}
              <div className="h-2.5 bg-white/60 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all ${detail.botScore >= 61 ? "bg-red-500/100/100/100/100/100" : detail.botScore >= 31 ? "bg-amber-500/100/100/100/100/100" : "bg-emerald-500/100/100/100/100/100"}`}
                  style={{ width: `${detail.botScore}%` }}
                />
              </div>

              {/* Factor breakdown */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "burst", label: "Burst Jam", max: 30, icon: Flame, tip: "Game per jam" },
                  { key: "consistency", label: "Konsistensi", max: 25, icon: BarChart2, tip: "Skor seragam" },
                  { key: "limitHit", label: "Limit Harian", max: 25, icon: TrendingUp, tip: "Hit limit tiap hari" },
                  { key: "nightPlay", label: "Main Malam", max: 20, icon: Moon, tip: "01.00–05.00 WIB" },
                ].map(f => {
                  const val = detail.botFactors[f.key as keyof typeof detail.botFactors]
                  const pct = Math.round((val / f.max) * 100)
                  return (
                    <div key={f.key} className="bg-white/50 rounded-lg p-2.5">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1">
                          <f.icon size={10} className={bot!.color} />
                          <span className="text-[10px] font-bold text-slate-600">{f.label}</span>
                        </div>
                        <span className={`text-[11px] font-black ${bot!.color}`}>{val}/{f.max}</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 70 ? "bg-red-400" : pct >= 40 ? "bg-amber-400" : "bg-emerald-400"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1">{f.tip}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Energi", value: detail.user.energy, icon: Zap, color: "text-amber-400" },
                { label: "Hari Ini", value: fmtRp(detail.user.earnedToday), icon: Coins, color: "text-emerald-400" },
                { label: "XP", value: `+${detail.user.xp.toLocaleString()}`, icon: TrendingUp, color: "text-violet-400" },
              ].map(s => (
                <div key={s.label} className="bg-slate-900 rounded-lg border border-emerald-500/20/60 p-3 text-center">
                  <s.icon size={14} className={`${s.color} mx-auto mb-1`} />
                  <p className={`text-[13px] font-black ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] text-slate-400 font-medium">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Daily Activity Bar Chart */}
            <div className="bg-slate-900 rounded-lg border border-emerald-500/20/60 p-4">
              <div className="flex items-center gap-2 mb-3">
                <BarChart2 size={14} className="text-emerald-400" />
                <span className="text-[12px] font-extrabold text-white uppercase tracking-wider">Aktivitas 7 Hari</span>
              </div>
              <div className="flex items-end gap-1.5 h-20">
                {detail.dailyActivity.map(day => {
                  const pct = maxDailyGames > 0 ? (day.games / maxDailyGames) * 100 : 0
                  const d = new Date(day.date)
                  const label = d.toLocaleDateString("id-ID", { weekday: "short" })
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-1" title={`${day.date}: ${day.games} game, ${fmtRp(day.earned)}`}>
                      <span className="text-[9px] text-slate-400 font-bold">{day.games > 0 ? day.games : ""}</span>
                      <div className="w-full flex-1 bg-emerald-500/100/100/100/100/10 rounded-t flex items-end">
                        <div
                          className="w-full rounded-t bg-gradient-to-t from-emerald-500 to-emerald-400 transition-all"
                          style={{ height: `${Math.max(pct, day.games > 0 ? 8 : 0)}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-slate-500 font-bold">{label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Game Breakdown */}
            <div className="bg-slate-900 rounded-lg border border-emerald-500/20/60 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Gamepad2 size={14} className="text-emerald-400" />
                <span className="text-[12px] font-extrabold text-white uppercase tracking-wider">Per Tipe Game (7 Hari)</span>
              </div>
              <div className="space-y-2">
                {Object.entries(detail.gameBreakdown)
                  .filter(([, v]) => v.count > 0)
                  .sort(([, a], [, b]) => b.count - a.count)
                  .map(([gt, v]) => (
                    <div key={gt} className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${GAME_COLORS[gt] ?? "bg-slate-700 text-slate-600"}`}>
                        {GAME_LABELS[gt] ?? gt}
                      </span>
                      <div className="flex items-center gap-3 text-right">
                        <span className="text-[11px] font-bold text-slate-600">{v.count}x</span>
                        <span className="text-[11px] font-bold text-emerald-400 w-24">{fmtRp(v.totalEarned)}</span>
                        <span className="text-[10px] text-slate-400 w-20">avg {fmtRp(v.avgEarned)}</span>
                      </div>
                    </div>
                  ))}
                {Object.values(detail.gameBreakdown).every(v => v.count === 0) && (
                  <p className="text-[12px] text-slate-400 text-center py-2">Tidak ada game dalam 7 hari terakhir</p>
                )}
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="bg-slate-900 rounded-lg border border-emerald-500/20/60 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Clock size={14} className="text-emerald-400" />
                <span className="text-[12px] font-extrabold text-white uppercase tracking-wider">50 Game Terakhir</span>
              </div>
              {detail.recentTxs.length === 0 ? (
                <p className="text-[12px] text-slate-400 text-center py-2">Belum ada riwayat game</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {detail.recentTxs.map(tx => (
                    <div key={tx.id} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${GAME_COLORS[tx.refId ?? ""] ?? "bg-slate-700 text-slate-600"}`}>
                          {tx.gameLabel}
                        </span>
                        <span className="text-[11px] text-slate-400">{fmtDate(tx.createdAt)}</span>
                      </div>
                      <span className="text-[12px] font-black text-emerald-400">{fmtRp(tx.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Info Footer */}
            <div className="text-center text-[10px] text-slate-400 pb-2">
              Bergabung: {new Date(detail.user.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
              {detail.user.isBanned && <span className="ml-2 text-red-500 font-bold">• DIBANNED</span>}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function GameActivityPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [members, setMembers] = useState<MemberActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filterLevel, setFilterLevel] = useState<"all" | "normal" | "suspicious" | "bot">("all")
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)

  useEffect(() => {
    if (status === "unauthenticated" || (session && session.user.role !== "ADMIN")) {
      router.push("/dashboard")
    }
    if (status === "authenticated") fetchData()
  }, [status, session, router])

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/admin/sys-ops-control/activity")
      if (!res.ok) throw new Error()
      setMembers(await res.json())
    } catch {
      toast.error("Gagal memuat data aktivitas game")
    } finally {
      setLoading(false)
    }
  }, [])

  const filtered = members.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase())
    const matchLevel = filterLevel === "all" ||
      (filterLevel === "bot" && m.botScore >= 61) ||
      (filterLevel === "suspicious" && m.botScore >= 31 && m.botScore < 61) ||
      (filterLevel === "normal" && m.botScore < 31)
    return matchSearch && matchLevel
  })

  const botCount = members.filter(m => m.botScore >= 61).length
  const suspiciousCount = members.filter(m => m.botScore >= 31 && m.botScore < 61).length
  const normalCount = members.filter(m => m.botScore < 31).length

  if (loading || status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <RefreshCw size={28} className="text-emerald-400 animate-spin" />
        <p className="text-sm font-semibold text-emerald-200">Menganalisis aktivitas member...</p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-5xl mx-auto pb-20 animate-fade-in select-none">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Activity size={22} className="text-emerald-400" />
            Monitor Aktivitas Game
          </h1>
          <p className="text-[13px] text-slate-400 mt-1 font-medium">
            Analisis perilaku bermain member dan deteksi potensi bot berdasarkan pola aktivitas 7 hari.
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 bg-emerald-600 text-white font-bold text-[12px] px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer"
        >
          <RefreshCw size={13} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Total Member", value: members.length, icon: Users, color: "text-emerald-400", bg: "bg-emerald-500/100/100/100/100/10" },
          { label: "Normal", value: normalCount, icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/100/100/100/100/10" },
          { label: "Mencurigakan", value: suspiciousCount, icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/100/100/100/100/10" },
          { label: "Indikasi Bot", value: botCount, icon: Bot, color: "text-red-400", bg: "bg-red-500/100/100/100/100/10" },
        ].map(c => (
          <div key={c.label} className={`${c.bg} rounded-lg p-4 border border-white`}>
            <c.icon size={18} className={`${c.color} mb-2`} />
            <p className={`text-2xl font-black ${c.color}`}>{c.value}</p>
            <p className="text-[11px] text-slate-500 font-semibold">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari nama atau email..."
            className="w-full pl-9 pr-4 py-2.5 text-[13px] border border-emerald-500/20/60 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-slate-900 font-medium"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X size={13} />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          {(["all", "normal", "suspicious", "bot"] as const).map(lvl => (
            <button
              key={lvl}
              onClick={() => setFilterLevel(lvl)}
              className={`px-3 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${filterLevel === lvl
                ? lvl === "bot" ? "bg-red-500/100/100/100/100/100 text-white"
                  : lvl === "suspicious" ? "bg-amber-500/100/100/100/100/100 text-white"
                    : "bg-emerald-600 text-white"
                : "bg-slate-900 border border-emerald-500/20/60 text-slate-500 hover:border-emerald-300"
              }`}
            >
              {lvl === "all" ? "Semua" : lvl === "normal" ? "Normal" : lvl === "suspicious" ? "Curiga" : "Bot"}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 rounded-lg border border-emerald-500/15 shadow-sm overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-[1fr_80px_80px_80px_100px_32px] gap-3 px-4 py-2.5 bg-emerald-500/100/100/100/100/10 border-b border-emerald-500/20/60">
          {["Member", "Game 7H", "Earned 7H", "Energi", "Bot Score", ""].map((h, i) => (
            <span key={i} className="text-[10px] font-extrabold text-emerald-300 uppercase tracking-wider">{h}</span>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-[13px] font-medium">
            {search || filterLevel !== "all" ? "Tidak ada member yang cocok dengan filter" : "Belum ada member yang pernah bermain"}
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {filtered.map(m => {
              const bot = getBotLevel(m.botScore)
              return (
                <div
                  key={m.userId}
                  onClick={() => setSelectedUserId(m.userId)}
                  className="grid grid-cols-[1fr_80px_80px_80px_100px_32px] gap-3 px-4 py-3 items-center hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/10/50 cursor-pointer transition-colors group"
                >
                  {/* Member info */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-white text-[11px] font-black ${m.botScore >= 61 ? "bg-red-400" : m.botScore >= 31 ? "bg-amber-400" : "bg-emerald-500/100/100/100/100/100"}`}>
                        {m.name[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-slate-200 truncate">{m.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{m.email}</p>
                      </div>
                      {m.isBanned && <Shield size={12} className="text-red-500 flex-shrink-0" />}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 ml-9">Terakhir: {fmtDate(m.lastPlayAt)}</p>
                  </div>

                  {/* Games 7d */}
                  <span className="text-[13px] font-black text-slate-300">{m.totalGames7d}x</span>

                  {/* Earned 7d */}
                  <span className="text-[12px] font-bold text-emerald-400">{fmtRp(m.earned7d)}</span>

                  {/* Energy */}
                  <div className="flex items-center gap-1">
                    <Zap size={11} className="text-amber-500" />
                    <span className="text-[12px] font-bold text-slate-600">{m.energy}</span>
                  </div>

                  {/* Bot Score Badge */}
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${bot.dot}`} />
                    <div>
                      <span className={`text-[12px] font-black ${bot.color}`}>{m.botScore}%</span>
                      <p className={`text-[9px] font-bold ${bot.color} opacity-80`}>{bot.label}</p>
                    </div>
                  </div>

                  {/* Arrow */}
                  <ChevronRight size={15} className="text-slate-300 group-hover:text-emerald-500 transition-colors" />
                </div>
              )
            })}
          </div>
        )}

        {/* Footer */}
        <div className="px-4 py-2.5 bg-slate-900/50 border-t border-white/5 text-[11px] text-slate-400 font-medium">
          Menampilkan {filtered.length} dari {members.length} member yang pernah bermain
        </div>
      </div>

      {/* Detail Modal */}
      {selectedUserId && (
        <UserDetailModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
      )}
    </div>
  )
}
