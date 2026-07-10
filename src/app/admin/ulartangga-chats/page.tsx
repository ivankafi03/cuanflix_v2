"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { 
  MessageSquare, Trash2, ShieldAlert, 
  Search, RefreshCw, ChevronRight, User2, Clock 
} from "lucide-react"

interface MatchChat {
  id: string
  status: string
  wagerAmount: string
  chatHistory: string
  updatedAt: string
  creator: { id: string; name: string; email: string }
  joiner: { id: string; name: string; email: string } | null
}

export default function AdminUlarTanggaChatsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [matches, setMatches] = useState<MatchChat[]>([])
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (status === "unauthenticated" || (session && session.user.role !== "ADMIN")) {
      router.push("/dashboard")
      return
    }

    if (status === "authenticated") {
      fetchChats()
    }
  }, [status, session, router])

  const fetchChats = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/admin/game/ulartangga/chats")
      const data = await res.json()
      if (res.ok) {
        setMatches(data.matches || [])
      } else {
        toast.error(data.message || "Gagal mengambil data chat")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteMessage = async (matchId: string, messageId: string) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus pesan ini?")) return

    try {
      const res = await fetch("/api/admin/game/ulartangga/chats", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId, messageId })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success("Pesan berhasil dihapus")
        // Update local state instead of refetching the whole list
        setMatches(prevMatches => 
          prevMatches.map(m => {
            if (m.id !== matchId) return m
            try {
              const parsed = JSON.parse(m.chatHistory || "[]")
              const filtered = parsed.filter((msg: any) => msg.id !== messageId)
              return { ...m, chatHistory: JSON.stringify(filtered) }
            } catch (e) {
              return m
            }
          })
        )
      } else {
        toast.error(data.message || "Gagal menghapus pesan")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    }
  }

  const handleClearAllChat = async (matchId: string) => {
    if (!window.confirm("Apakah Anda yakin ingin membersihkan seluruh obrolan pertandingan ini?")) return

    try {
      const res = await fetch("/api/admin/game/ulartangga/chats", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success("Seluruh obrolan berhasil dibersihkan")
        // Update local state
        setMatches(prevMatches => 
          prevMatches.map(m => {
            if (m.id !== matchId) return m
            return { ...m, chatHistory: "[]" }
          })
        )
      } else {
        toast.error(data.message || "Gagal membersihkan obrolan")
      }
    } catch (err) {
      console.error(err)
      toast.error("Kesalahan jaringan")
    }
  }

  // Filter matches based on search term
  const filteredMatches = matches.filter(m => {
    const term = searchTerm.toLowerCase()
    const creatorName = m.creator.name.toLowerCase()
    const creatorEmail = m.creator.email.toLowerCase()
    const joinerName = m.joiner?.name.toLowerCase() || ""
    const joinerEmail = m.joiner?.email.toLowerCase() || ""
    const matchId = m.id.toLowerCase()
    return creatorName.includes(term) || 
           creatorEmail.includes(term) || 
           joinerName.includes(term) || 
           joinerEmail.includes(term) || 
           matchId.includes(term)
  })

  // Get active match object
  const selectedMatch = matches.find(m => m.id === selectedMatchId)

  // Parse active messages
  const selectedMessages = (() => {
    if (!selectedMatch) return []
    try {
      return JSON.parse(selectedMatch.chatHistory || "[]")
    } catch (e) {
      return []
    }
  })()

  if (loading && matches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-4">
        <RefreshCw size={36} className="animate-spin text-emerald-500 mb-4" />
        <p className="text-sm font-semibold text-slate-500">Memuat data obrolan...</p>
      </div>
    )
  }

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-emerald-500/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <MessageSquare size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-200">Moderasi Chat Ular Tangga</h1>
            <p className="text-xs text-slate-500 mt-1">Pantau dan kelola percakapan antar pemain Ular Tangga PvP secara langsung.</p>
          </div>
        </div>
        <button
          onClick={fetchChats}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-700 border border-white/5 text-slate-300 font-bold text-xs rounded-lg flex items-center gap-2 transition-all cursor-pointer"
        >
          <RefreshCw size={14} />
          Segarkan
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column: Search & Match List */}
        <div className="lg:col-span-1 bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm flex flex-col h-[600px]">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari pemain atau Match ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredMatches.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-xs text-slate-400 italic">Tidak ada pertandingan ditemukan</p>
              </div>
            ) : (
              filteredMatches.map(m => {
                const isActive = m.id === selectedMatchId
                let msgCount = 0
                try {
                  msgCount = JSON.parse(m.chatHistory || "[]").length
                } catch(e) {}

                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMatchId(m.id)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isActive
                        ? "bg-emerald-500/100/100/100/100/10/70 border-emerald-200 text-white font-bold"
                        : "bg-slate-900/50 hover:bg-slate-900 border-white/5 text-slate-300 hover:text-slate-100"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold ${
                          m.status === "PLAYING"
                            ? "bg-emerald-500/100/100/100/100/15 text-emerald-400"
                            : "bg-slate-200 text-slate-600"
                        }`}>
                          {m.status === "PLAYING" ? "Aktif" : "Selesai"}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold truncate">ID: {m.id}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-200 truncate">
                        {m.creator.name} vs {m.joiner?.name || "Lawan"}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                        <Clock size={11} />
                        {new Date(m.updatedAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {msgCount > 0 && (
                        <span className="text-[10px] bg-slate-200 px-2 py-0.5 rounded-full font-bold text-slate-300">
                          {msgCount}
                        </span>
                      )}
                      <ChevronRight size={16} className={isActive ? "text-emerald-500" : "text-slate-300"} />
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right column: Chat details */}
        <div className="lg:col-span-2 bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm flex flex-col h-[600px]">
          {selectedMatch ? (
            <>
              {/* Selected match header */}
              <div className="pb-4 border-b border-white/5 shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-200">
                    Detail Obrolan: {selectedMatch.creator.name} vs {selectedMatch.joiner?.name || "Lawan"}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Taruhan: {formatCurrency(parseFloat(selectedMatch.wagerAmount))} • Status: {selectedMatch.status === "PLAYING" ? "Sedang Bermain" : "Selesai"}
                  </p>
                </div>
                {selectedMessages.length > 0 && (
                  <button
                    onClick={() => handleClearAllChat(selectedMatch.id)}
                    className="px-3 py-1.5 bg-red-500/100/100/100/100/10 hover:bg-red-500/100/100/100/100/100/100/100/100/15 border border-red-200 text-red-400 hover:text-red-400 font-bold text-xs rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                    Bersihkan Semua
                  </button>
                )}
              </div>

              {/* Message list */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 scrollbar-thin">
                {selectedMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center">
                    <p className="text-slate-400 text-xs italic">Tidak ada pesan dalam obrolan ini (sudah dibersihkan atau belum dikirim).</p>
                  </div>
                ) : (
                  selectedMessages.map((msg: any) => {
                    const isCreator = msg.senderId === selectedMatch.creator.id
                    const senderEmail = isCreator ? selectedMatch.creator.email : (selectedMatch.joiner?.email || "")

                    return (
                      <div key={msg.id} className="group flex items-start gap-3 p-3 hover:bg-slate-900/70 rounded-lg transition-all border border-transparent hover:border-white/5">
                        <div className="w-8 h-8 rounded-full bg-slate-700 border border-white/5 flex items-center justify-center text-slate-500 shrink-0">
                          <User2 size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-slate-200">{msg.senderName}</span>
                            <span className="text-[10px] text-slate-400 font-semibold">({senderEmail})</span>
                            <span className="text-[9px] text-slate-300 ml-auto font-medium">
                              {new Date(msg.createdAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 bg-slate-900 border border-white/5 rounded-lg px-3 py-2 mt-1 break-words inline-block max-w-full">
                            {msg.message}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteMessage(selectedMatch.id, msg.id)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 bg-red-500/100/100/100/100/10 hover:bg-red-500/100/100/100/100/100/100/100/100/15 border border-red-200 rounded-lg text-red-500 hover:text-red-400 transition-all cursor-pointer shrink-0"
                          title="Hapus Pesan"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )
                  })
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
              <div className="w-16 h-16 rounded-full bg-slate-900 border border-white/5 flex items-center justify-center text-slate-400 mb-4">
                <ShieldAlert size={28} />
              </div>
              <h3 className="text-sm font-bold text-slate-300">Pilih Pertandingan</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Silakan pilih salah satu pertandingan di sebelah kiri untuk meninjau obrolan privat antar pemain.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
