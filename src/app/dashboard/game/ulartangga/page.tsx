"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { Grid2X2, Users, Trophy, Coins, Plus, RefreshCw, LogIn, ArrowLeft, Bot, Swords } from "lucide-react"
import Link from "next/link"

interface Creator {
  id: string
  name: string
}

interface Room {
  id: string
  wagerAmount: string
  createdAt: string
  creator: Creator
}

export default function UlarTanggaLobby() {
  const router = useRouter()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [wager, setWager] = useState("1000")
  const [creating, setCreating] = useState(false)
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null)
  const [playingBot, setPlayingBot] = useState(false)

  const handlePlayVsBot = async () => {
    setPlayingBot(true)
    try {
      const res = await fetch("/api/game/ulartangga/lobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wagerAmount: 0, isBot: true })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success("Pertandingan latihan vs Bot dimulai!")
        router.push(`/dashboard/game/ulartangga/play/${data.matchId}`)
      } else {
        toast.error(data.message || "Gagal memulai latihan")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    } finally {
      setPlayingBot(false)
    }
  }

  const fetchLobby = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/game/ulartangga/lobby")
      const data = await res.json()
      if (res.ok) {
        if (data.activeMatchId) {
          setActiveMatchId(data.activeMatchId)
        } else {
          setActiveMatchId(null)
        }
        setRooms(data.rooms || [])
      } else {
        toast.error(data.message || "Gagal memuat lobby")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLobby()
  }, [])

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    const wagerVal = parseFloat(wager)
    if (isNaN(wagerVal) || wagerVal < 0) {
      toast.error("Nominal taruhan harus berupa angka positif!")
      return
    }
    setCreating(true)
    try {
      const res = await fetch("/api/game/ulartangga/lobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wagerAmount: wagerVal })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success("Room tantangan berhasil dibuat!")
        router.push(`/dashboard/game/ulartangga/play/${data.matchId}`)
      } else {
        toast.error(data.message || "Gagal membuat room")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    } finally {
      setCreating(false)
    }
  }

  const handleJoinRoom = async (roomId: string) => {
    try {
      const res = await fetch(`/api/game/ulartangga/match/${roomId}`, { method: "POST" })
      const data = await res.json()
      if (res.ok) {
        toast.success("Berhasil bergabung! Selamat bermain!")
        router.push(`/dashboard/game/ulartangga/play/${roomId}`)
      } else {
        toast.error(data.message || "Gagal bergabung ke room")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20">
      {/* Back link */}
      <div className="mb-5">
        <Link
          href="/dashboard/game"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-emerald-400 no-underline transition-colors"
        >
          <ArrowLeft size={13} />
          Kembali ke Daftar Game
        </Link>
      </div>

      {/* Page header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Grid2X2 size={19} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="text-[17px] font-bold text-slate-200 leading-tight">Ular Tangga PvP</h1>
            <p className="text-[11px] text-slate-400 mt-0.5">Duel 1vs1 dengan taruhan saldo. Papan diacak setiap pertandingan.</p>
          </div>
        </div>

        <button
          onClick={fetchLobby}
          className="flex items-center gap-1.5 px-3 py-2 border border-white/5 hover:border-white/20 bg-slate-900 text-slate-500 hover:text-slate-300 rounded-lg transition-all cursor-pointer text-[11px] font-semibold shadow-sm"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Segarkan
        </button>
      </div>

      {/* Active Match Warning Banner */}
      {activeMatchId && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm animate-pulse">
          <div>
            <p className="text-[12px] font-bold text-rose-800">Terdapat Pertandingan Aktif!</p>
            <p className="text-[11px] text-rose-600 mt-0.5">Anda sedang berada dalam pertandingan yang belum selesai. Selesaikan pertandingan atau menyerah terlebih dahulu sebelum memulai permainan baru.</p>
          </div>
          <Link
            href={`/dashboard/game/ulartangga/play/${activeMatchId}`}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] rounded-lg transition-all text-center no-underline shadow-sm uppercase tracking-wide shrink-0"
          >
            Masuk Arena
          </Link>
        </div>
      )}

      {/* How to play info banner */}
      <div className="bg-slate-900 border border-white/5 rounded-lg p-4 mb-6 text-[11px] text-slate-500 leading-relaxed">
        <p className="font-semibold text-slate-300 mb-1.5 text-[11px]">Cara Bermain:</p>
        <ul className="space-y-1 list-none">
          <li>
            <span className="font-semibold text-slate-600">Duel dengan teman</span>
            {" "}— Buat room, lalu minta teman membuka halaman ini dan menekan Gabung Duel.
          </li>
          <li>
            <span className="font-semibold text-slate-600">Duel dengan pemain lain</span>
            {" "}— Buat tantangan atau langsung gabung ke salah satu room yang tersedia.
          </li>
          <li>
            <span className="font-semibold text-slate-600">Latihan vs Bot</span>
            {" "}— Bermain gratis tanpa taruhan untuk memahami mekanik permainan.
          </li>
        </ul>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* LEFT: Create room */}
        <div className="md:col-span-1 space-y-3">
          {/* Create duel card */}
          <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center">
                <Swords size={14} className="text-emerald-400" />
              </div>
              <h2 className="text-[12px] font-bold text-slate-300">Buat Tantangan</h2>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Jumlah Taruhan ($)
                </label>
                <div className="relative">
                  <Coins size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    value={wager}
                    onChange={(e) => setWager(e.target.value)}
                    placeholder="Contoh: 5000 (untuk $5.00)"
                    className="w-full pl-8 pr-3 py-2.5 text-[12px] bg-slate-900 border border-white/5 hover:border-white/20 focus:outline-none focus:ring-1 focus:ring-emerald-400 focus:border-emerald-400 text-slate-300 rounded-lg font-semibold placeholder:text-slate-300 transition-colors"
                  />
                </div>
                <p className="text-[9px] text-slate-400 mt-1.5 leading-normal">
                  Saldo dikunci sebagai jaminan. Pemenang mendapat 90% dari total pot (komisi 10%).
                </p>
              </div>

              <button
                type="submit"
                disabled={creating || loading || playingBot || !!activeMatchId}
                className="w-full py-2.5 bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold text-[12px] rounded-lg shadow-sm transition-all cursor-pointer border-none"
              >
                <span className="flex items-center justify-center gap-1.5">
                  <Plus size={13} />
                  {creating ? "Membuat Room..." : "Buat Room Duel"}
                </span>
              </button>

              <div className="relative flex items-center">
                <div className="flex-grow border-t border-white/5" />
                <span className="flex-shrink mx-3 text-slate-300 text-[9px] font-semibold uppercase">atau</span>
                <div className="flex-grow border-t border-white/5" />
              </div>

              <button
                type="button"
                onClick={handlePlayVsBot}
                disabled={creating || playingBot || loading || !!activeMatchId}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-700 border border-white/5 hover:border-white/20 disabled:opacity-50 text-slate-600 font-bold text-[12px] rounded-lg transition-all cursor-pointer"
              >
                <span className="flex items-center justify-center gap-1.5">
                  <Bot size={13} />
                  {playingBot ? "Memulai..." : "Latihan vs Bot (Gratis)"}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: Active rooms */}
        <div className="md:col-span-2">
          <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm min-h-[340px] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Users size={15} className="text-emerald-500" />
                <h2 className="text-[12px] font-bold text-slate-300">Tantangan Aktif</h2>
              </div>
              {rooms.length > 0 && (
                <span className="text-[10px] font-semibold text-slate-400 bg-slate-700 px-2 py-0.5 rounded-full">
                  {rooms.length} room
                </span>
              )}
            </div>

            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 py-16">
                <RefreshCw size={22} className="animate-spin text-emerald-500" />
                <p className="text-[11px] text-slate-400">Mencari tantangan tersedia...</p>
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
                <div className="w-11 h-11 rounded-full bg-slate-700 flex items-center justify-center text-slate-400 mb-3">
                  <Trophy size={19} />
                </div>
                <p className="text-[13px] font-bold text-slate-600">Belum Ada Tantangan</p>
                <p className="text-[11px] text-slate-400 max-w-[220px] mt-1 leading-relaxed">
                  Buat tantangan baru dan tunggu member lain bergabung.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className="p-4 bg-slate-900 border border-white/5 rounded-lg hover:border-emerald-500/40 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/30 transition-all flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/100/100/100/100/100/15 px-2 py-0.5 rounded-full uppercase tracking-wide">
                          Menunggu Lawan
                        </span>
                        <span className="text-[9px] text-slate-400">
                          {new Date(room.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-[13px] font-bold text-slate-200 truncate">{room.creator.name}</p>
                      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-500 font-semibold">
                        <Coins size={12} className="text-amber-500" />
                        Taruhan: <span className="text-slate-300 font-bold">{formatCurrency(parseFloat(room.wagerAmount))}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleJoinRoom(room.id)}
                      disabled={!!activeMatchId}
                      className="w-full flex items-center justify-center gap-1.5 py-2 bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-[11px] rounded-lg transition-all cursor-pointer border-none shadow-sm"
                    >
                      <LogIn size={12} />
                      Gabung Duel
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
