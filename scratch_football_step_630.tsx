"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Search, Tv, Calendar, Trophy, Clock, RefreshCw, AlertTriangle } from "lucide-react"
import toast from "react-hot-toast"
import { STATUS_MAP } from "@/lib/camel-client"

interface Team {
  id: string
  name: string
  logo: string
  name_en: string
}

interface Competition {
  id: string
  name: string
  logo: string
  name_en: string
}

interface Match {
  id: string
  status_id: number
  match_time: number
  home_team: Team
  away_team: Team
  home_scores: number[]
  away_scores: number[]
  coverage: {
    has_stream: number
    mlive?: number
    lineup?: number
  }
}

interface CompetitionGroup {
  competition: Competition
  match: Match[]
}

const LIVE_STATUS = [2, 3, 4, 5, 7];

export default function FootballLiveDashboard() {
  const [activeGroup, setActiveGroup] = useState<"living" | "hot" | "other">("living")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  const fetchMatches = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/football/matches")
      if (!res.ok) throw new Error("Gagal mengambil data dari CamelTV")
      const result = await res.json()
      if (result.success) {
        setData(result.data)
        
        // Auto select tab with active matches
        const livingMatches = result.data?.living_group || []
        const hotMatches = result.data?.hot_group || []
        if (livingMatches.length > 0) {
          setActiveGroup("living")
        } else if (hotMatches.length > 0) {
          setActiveGroup("hot")
        } else {
          setActiveGroup("other")
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat jadwal pertandingan")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMatches()
  }, [])

  // Get current matches based on active tab
  const getSelectedGroupMatches = (): CompetitionGroup[] => {
    if (!data) return []
    if (activeGroup === "living") return data.living_group || []
    if (activeGroup === "hot") return data.hot_group || []
    
    // Gabungkan other_group, category_group, dan country_group
    const merged: CompetitionGroup[] = []
    
    // Helper untuk clone agar tidak mutasi data asli
    const cloneGroup = (g: any): CompetitionGroup => ({
      competition: { ...g.competition },
      match: Array.isArray(g.match) ? g.match.map((m: any) => ({ ...m })) : [],
    })

    if (Array.isArray(data.other_group)) {
      data.other_group.forEach((g) => merged.push(cloneGroup(g)))
    }
    
    if (Array.isArray(data.category_group)) {
      data.category_group.forEach((cat) => {
        if (Array.isArray(cat.competition_match)) {
          cat.competition_match.forEach((g) => merged.push(cloneGroup(g)))
        }
      })
    }
    
    if (Array.isArray(data.country_group)) {
      data.country_group.forEach((country) => {
        if (Array.isArray(country.competition_match)) {
          country.competition_match.forEach((g) => merged.push(cloneGroup(g)))
        }
      })
    }
    
    // Gabungkan berdasarkan competition.id agar tidak ada header liga yang duplikat
    const seen = new Set<string>()
    const uniqueGroups: CompetitionGroup[] = []
    
    for (const group of merged) {
      if (!group.competition?.id) continue
      if (!seen.has(group.competition.id)) {
        seen.add(group.competition.id)
        uniqueGroups.push(group)
      } else {
        const existing = uniqueGroups.find((g) => g.competition?.id === group.competition.id)
        if (existing && Array.isArray(group.match)) {
          for (const m of group.match) {
            if (existing.match && !existing.match.some((em) => em.id === m.id)) {
              existing.match.push(m)
            }
          }
        }
      }
    }
    
    return uniqueGroups
  }

  // Filter matches based on search query
  const getFilteredGroups = (): CompetitionGroup[] => {
    const rawGroups = getSelectedGroupMatches()
    if (!searchQuery) return rawGroups

    return rawGroups
      .map((g) => {
        const filteredMatches = g.match.filter(
          (m) =>
            m.home_team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            m.home_team.name_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
            m.away_team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            m.away_team.name_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
            g.competition.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            g.competition.name_en.toLowerCase().includes(searchQuery.toLowerCase())
        )
        return { ...g, match: filteredMatches }
      })
      .filter((g) => g.match.length > 0)
  }

  const formatMatchTime = (timestamp: number) => {
    const d = new Date(timestamp * 1000)
    return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
  }

  const getLiveMin = (m: Match): string | null => {
    if (!LIVE_STATUS.includes(m.status_id)) return null
    if (m.status_id === 3) return "HT"
    return "LIVE"
  }

  const getStatusText = (statusId: number) => {
    return STATUS_MAP[statusId] || "NS"
  }

  const getMatchSlug = (match: Match) => {
    const home = (match.home_team.name_en || match.home_team.name || "home")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
    const away = (match.away_team.name_en || match.away_team.name || "away")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
    return `${home}-vs-${away}`
  }

  const filteredGroups = getFilteredGroups()

  // Count total matches for labels
  const getOtherMatchesCount = () => {
    if (!data) return 0
    let count = (data.other_group || []).length
    if (Array.isArray(data.category_group)) {
      data.category_group.forEach((c: any) => {
        if (c.competition_match) count += c.competition_match.length
      })
    }
    if (Array.isArray(data.country_group)) {
      data.country_group.forEach((c: any) => {
        if (c.competition_match) count += c.competition_match.length
      })
    }
    return count
  }

  return (
    <div className="flex-1 w-full bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen pb-16 md:pb-8 select-none">
      <div className="max-w-[1000px] mx-auto w-full px-4 py-4 flex flex-col gap-6">
        
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-[var(--text-primary)] -tracking-[0.5px] flex items-center gap-2">
              <Tv className="text-emerald-500 animate-pulse" size={20} />
              Football Live Streams
            </h1>
            <p className="text-[11px] text-[var(--text-muted)] font-bold mt-0.5">
              Tonton live streaming siaran langsung sepak bola dunia berkualitas tanpa lag.
            </p>
          </div>

          {/* Search bar & Refresh button */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-light)] shrink-0" size={14} />
              <input
                type="text"
                placeholder="Cari tim, kompetisi, atau liga..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs font-bold rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)] focus:border-emerald-500 outline-none transition-all"
              />
            </div>
            <button
              onClick={fetchMatches}
              className="p-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] hover:border-emerald-500 transition-colors cursor-pointer"
              title="Muat Ulang"
            >
              <RefreshCw size={14} className={`${loading ? 'animate-spin text-emerald-500' : 'text-[var(--text-muted)]'}`} />
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-[var(--border)] pb-px gap-2 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveGroup("living")}
            className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-black text-xs transition-all cursor-pointer shrink-0 ${
              activeGroup === "living"
                ? "border-emerald-500 text-emerald-500"
                : "border-transparent text-[var(--text-muted)] hover:text-white"
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            Live Sekarang ({data?.living_group?.length || 0})
          </button>
          
          <button
            onClick={() => setActiveGroup("hot")}
            className={`px-4 py-2.5 border-b-2 font-black text-xs transition-all cursor-pointer shrink-0 ${
              activeGroup === "hot"
                ? "border-emerald-500 text-emerald-500"
                : "border-transparent text-[var(--text-muted)] hover:text-white"
            }`}
          >
            Pertandingan Populer ({data?.hot_group?.length || 0})
          </button>

          <button
            onClick={() => setActiveGroup("other")}
            className={`px-4 py-2.5 border-b-2 font-black text-xs transition-all cursor-pointer shrink-0 ${
              activeGroup === "other"
                ? "border-emerald-500 text-emerald-500"
                : "border-transparent text-[var(--text-muted)] hover:text-white"
            }`}
          >
            Jadwal Lainnya ({getOtherMatchesCount()})
          </button>
        </div>

        {/* Matches lists */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, gIdx) => (
              <div key={gIdx} className="space-y-2 animate-pulse">
                <div className="h-4 w-40 bg-[var(--border)] rounded-lg" />
                <div className="h-28 bg-[var(--bg-card)] border border-[var(--border)] rounded-3xl" />
              </div>
            ))}
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-[var(--bg-card)] rounded-3xl border border-[var(--border)] text-center gap-2.5">
            <Trophy className="text-[var(--text-light)]" size={36} />
            <h4 className="text-xs font-black">Tidak Ada Pertandingan</h4>
            <p className="text-[10px] text-[var(--text-muted)] max-w-xs leading-normal">
              Tidak ada tayangan siaran langsung di kategori ini untuk saat ini. Silakan kembali lagi nanti.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredGroups.map((group) => (
              <div key={group.competition.id} className="space-y-2">
                
                {/* Competition Header */}
                <div className="flex items-center gap-2 px-1 py-1">
                  <div className="w-5 h-5 relative flex items-center justify-center bg-[var(--bg-card)] border border-[var(--border)] p-1 rounded-md shrink-0">
                    {group.competition.logo ? (
                      <img
                        src={group.competition.logo}
                        alt={group.competition.name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Trophy size={10} className="text-emerald-500" />
                    )}
                  </div>
                  <span className="text-[11px] font-black tracking-wide text-[var(--text-secondary)]">
                    {group.competition.name_en || group.competition.name}
                  </span>
                </div>

                {/* Match items list (Compact Row Layout matching Camel1.tv source page look) */}
                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-3xl overflow-hidden shadow divide-y divide-[var(--border)]">
                  {group.match.map((match) => {
                    const isLive = LIVE_STATUS.includes(match.status_id)
                    const isFT = match.status_id === 8
                    const hasScore = isLive || isFT
                    const liveMin = getLiveMin(match)
                    
                    const hl = match.home_team.logo || "/common/profile.webp"
                    const al = match.away_team.logo || "/common/profile.webp"
                    
                    return (
                      <Link
                        key={match.id}
                        href={`/dashboard/football/match/${getMatchSlug(match)}/${match.id}`}
                        className="flex items-center gap-4 px-4 py-3.5 hover:bg-[var(--bg-primary)]/40 transition-colors cursor-pointer"
                      >
                        {/* Time & State */}
                        <div className="flex flex-col items-center justify-center w-12 shrink-0 border-r border-[var(--border)] pr-2">
                          <span className="text-[11px] font-black text-[var(--text-primary)] tabular-nums leading-none">
                            {formatMatchTime(match.match_time)}
                          </span>
                          {isLive ? (
                            <span className="text-[9px] font-black text-emerald-400 mt-1 leading-none animate-pulse">
                              {liveMin}
                            </span>
                          ) : (
                            <span className={`text-[8.5px] font-black mt-1 leading-none ${isFT ? "text-[var(--text-muted)]" : "text-[var(--text-light)]"}`}>
                              {getStatusText(match.status_id)}
                            </span>
                          )}
                        </div>

                        {/* Team names & logos */}
                        <div className="flex-1 flex flex-col gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={hl}
                              alt={match.home_team.name}
                              className="w-4 h-4 object-contain shrink-0"
                              onError={(e) => { (e.target as HTMLImageElement).src = "/common/profile.webp"; }}
                            />
                            <span className="text-[12px] font-bold text-[var(--text-secondary)] truncate">
                              {match.home_team.name_en || match.home_team.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={al}
                              alt={match.away_team.name}
                              className="w-4 h-4 object-contain shrink-0"
                              onError={(e) => { (e.target as HTMLImageElement).src = "/common/profile.webp"; }}
                            />
                            <span className="text-[12px] font-bold text-[var(--text-secondary)] truncate">
                              {match.away_team.name_en || match.away_team.name}
                            </span>
                          </div>
                        </div>

                        {/* Live/Streaming badge indicator */}
                        {match.coverage.has_stream === 1 && (
                          <div className="flex items-center gap-1 bg-emerald-500/10 px-2 py-1 rounded-full shrink-0 border border-emerald-500/10 shadow-sm mr-2">
                            <Tv size={10} className="text-emerald-400" />
                            <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest hidden sm:inline">LIVE</span>
                          </div>
                        )}

                        {/* Scores */}
                        <div className="flex flex-col items-end gap-2 shrink-0 w-8 pl-2 border-l border-[var(--border)]">
                          <span className={`text-[12px] font-black tabular-nums leading-none ${hasScore ? "text-[var(--text-primary)]" : "text-transparent select-none"}`}>
                            {hasScore ? (match.home_scores?.[0] ?? 0) : "0"}
                          </span>
                          <span className={`text-[12px] font-black tabular-nums leading-none ${hasScore ? "text-[var(--text-primary)]" : "text-transparent select-none"}`}>
                            {hasScore ? (match.away_scores?.[0] ?? 0) : "0"}
                          </span>
                        </div>

                      </Link>
                    )
                  })}
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
