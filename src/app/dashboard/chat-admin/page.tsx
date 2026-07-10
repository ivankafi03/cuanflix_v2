"use client"
import { useState, useEffect, useRef, Suspense } from "react"
import { useSession } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { Send, MessageSquare, Shield, Users, Inbox, ArrowLeft, ArrowDown, RefreshCw, Key } from "lucide-react"

interface SupportTicket {
  memberId: string
  name: string
  email: string
  avatar: string
  lastMessage: string
  time: string
  unread: number
}

interface SupportMessage {
  id: string
  text: string
  sender: "ADMIN" | "USER"
  senderName: string
  createdAt: string
  isRead: boolean
}

function ChatAdminContent() {
  const { data: session } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const tab = searchParams.get("tab")

  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null)
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [typedMessage, setTypedMessage] = useState("")
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [viewportHeight, setViewportHeight] = useState("100dvh")
  const touchStartY = useRef(0)
  const isPulling = useRef(false)

  // Custom states for admin center (chat + unlock requests integration)
  const [activeSection, setActiveSection] = useState<"chats" | "unlocks">(
    tab === "unlocks" ? "unlocks" : "chats"
  )
  const [unlockRequests, setUnlockRequests] = useState<any[]>([])
  const [selectedUnlockId, setSelectedUnlockId] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState("")
  const [isResolving, setIsResolving] = useState(false)

  useEffect(() => {
    if (tab === "unlocks") {
      setActiveSection("unlocks")
    } else {
      setActiveSection("chats")
    }
  }, [tab])

  const handleTouchStart = (e: React.TouchEvent) => {
    if (messagesContainerRef.current) {
      if (messagesContainerRef.current.scrollTop === 0) {
        touchStartY.current = e.touches[0].clientY
        isPulling.current = true
      }
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling.current) return
    const currentY = e.touches[0].clientY
    const diff = currentY - touchStartY.current

    if (diff > 0) {
      const distance = Math.min(diff * 0.4, 75)
      setPullDistance(distance)
      if (diff > 15 && e.cancelable) {
        e.preventDefault()
      }
    }
  }

  const handleTouchEnd = async () => {
    if (!isPulling.current) return
    isPulling.current = false

    const threshold = 45
    if (pullDistance >= threshold && !loading && !isRefreshing) {
      setIsRefreshing(true)
      const toastId = toast.loading("Memuat pesan terbaru...")
      try {
        if (isAdmin) {
          await loadTicketsSilently()
          if (activeMemberId) {
            await loadActiveMessagesSilently(activeMemberId)
          }
        } else {
          await loadMemberMessagesSilently()
        }
        toast.success("Pesan diperbarui", { id: toastId })
      } catch {
        toast.error("Gagal menyegarkan", { id: toastId })
      } finally {
        setIsRefreshing(false)
      }
    }
    setPullDistance(0)
  }

  const handleScroll = async () => {
    if (messagesContainerRef.current) {
      const { scrollTop } = messagesContainerRef.current
      if (scrollTop === 0 && !loading && !isRefreshing) {
        setIsRefreshing(true)
        const toastId = toast.loading("Memuat pesan terbaru...")
        try {
          if (isAdmin) {
            await loadTicketsSilently()
            if (activeMemberId) {
              await loadActiveMessagesSilently(activeMemberId)
            }
          } else {
            await loadMemberMessagesSilently()
          }
          toast.success("Pesan diperbarui", { id: toastId })
        } catch {
          toast.error("Gagal menyegarkan", { id: toastId })
        } finally {
          setIsRefreshing(false)
        }
      }
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return

    // 1. visualViewport listener
    const vv = window.visualViewport
    const handleResize = () => {
      setViewportHeight(vv ? `${vv.height}px` : "100dvh")
    }

    if (vv) {
      vv.addEventListener("resize", handleResize)
      vv.addEventListener("scroll", handleResize)
      handleResize()
    }

    // 2. Lock body scroll secara aman
    const originalOverflow = document.body.style.overflow
    const originalHtmlOverflow = document.documentElement.style.overflow

    document.body.style.overflow = "hidden"
    document.documentElement.style.overflow = "hidden"

    return () => {
      if (vv) {
        vv.removeEventListener("resize", handleResize)
        vv.removeEventListener("scroll", handleResize)
      }
      // Restore body scroll
      document.body.style.overflow = originalOverflow
      document.documentElement.style.overflow = originalHtmlOverflow
    }
  }, [])

  const isAdmin = session?.user?.role === "ADMIN"

  useEffect(() => {
    if (isAdmin) {
      loadTickets()
      loadUnlockRequests()
    } else {
      loadMemberMessages()
    }

    // Poller to keep support chat live
    const interval = setInterval(() => {
      if (isAdmin) {
        loadTicketsSilently()
        loadUnlockRequests()
        if (activeMemberId) {
          loadActiveMessagesSilently(activeMemberId)
        }
      } else {
        loadMemberMessagesSilently()
      }
    }, 3000)

    return () => clearInterval(interval)
  }, [isAdmin, activeMemberId])

  const prevMessagesCountRef = useRef(0)

  useEffect(() => {
    if (messages.length > prevMessagesCountRef.current) {
      scrollToBottom()
      prevMessagesCountRef.current = messages.length
    }
  }, [messages])

  function scrollToBottom() {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight
    }
  }

  async function loadUnlockRequests() {
    try {
      const res = await fetch("/api/admin/unlock-requests")
      const data = await res.json()
      if (Array.isArray(data)) {
        setUnlockRequests(data)
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleResolveUnlock(id: string, action: "APPROVE" | "REJECT") {
    setIsResolving(true)
    try {
      const res = await fetch(`/api/admin/unlock-requests/${id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      })

      if (res.ok) {
        toast.success(action === "APPROVE" ? "Akun berhasil dibuka kuncinya!" : "Permohonan ditolak.")
        loadUnlockRequests()
      } else {
        const data = await res.json()
        toast.error(data.error || "Gagal memproses permohonan")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setIsResolving(false)
    }
  }

  async function handleResetPassword(userId: string) {
    if (!newPassword.trim() || newPassword.trim().length < 8) {
      toast.error("Password baru minimal 8 karakter")
      return
    }

    setIsResolving(true)
    try {
      const res = await fetch(`/api/admin/directory-service/${userId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CHANGE_PASSWORD", newPassword: newPassword.trim() })
      })
      const data = await res.json()

      if (res.ok) {
        toast.success("Password member berhasil diperbarui!")
        setNewPassword("")
      } else {
        toast.error(data.message || "Gagal memperbarui password")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setIsResolving(false)
    }
  }

  // MEMBER: Load own support messages
  async function loadMemberMessages() {
    setLoading(true)
    try {
      const res = await fetch("/api/support-chat")
      const data = await res.json()
      if (Array.isArray(data)) {
        setMessages(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function loadMemberMessagesSilently() {
    try {
      const res = await fetch("/api/support-chat")
      const data = await res.json()
      if (Array.isArray(data)) {
        setMessages(data)
      }
    } catch (e) {
      console.error(e)
    }
  }

  // ADMIN: Load all tickets
  async function loadTickets() {
    setLoading(true)
    try {
      const res = await fetch("/api/support-chat")
      const data = await res.json()
      if (Array.isArray(data)) {
        setTickets(data)
      }
      await loadUnlockRequests()
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function loadTicketsSilently() {
    try {
      const res = await fetch("/api/support-chat")
      const data = await res.json()
      if (Array.isArray(data)) {
        setTickets(data)
      }
      loadUnlockRequests()
    } catch (e) {
      console.error(e)
    }
  }

  // ADMIN: Load messages for active member
  async function loadActiveMessages(memberId: string) {
    setLoading(true)
    try {
      const res = await fetch(`/api/support-chat?memberId=${memberId}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setMessages(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function loadActiveMessagesSilently(memberId: string) {
    try {
      const res = await fetch(`/api/support-chat?memberId=${memberId}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setMessages(data)
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!typedMessage.trim()) return

    if (isAdmin && !activeMemberId) {
      toast.error("Silakan pilih member terlebih dahulu")
      return
    }

    const textToSend = typedMessage.trim()
    setTypedMessage("")

    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSend,
          memberId: isAdmin ? activeMemberId : undefined
        }),
      })

      if (!res.ok) {
        toast.error("Gagal mengirim pesan")
      } else {
        const newMsg = await res.json()
        setMessages(prev => [...prev, newMsg])
      }
    } catch {
      toast.error("Kesalahan jaringan")
    }
  }

  function formatTime(isoString: string) {
    try {
      return new Date(isoString).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    } catch {
      return ""
    }
  }

  const activeTicket = isAdmin && activeMemberId ? tickets.find(t => t.memberId === activeMemberId) : null

  return (
    <div 
      style={{ height: viewportHeight }}
      className="fixed top-0 left-0 w-full bg-slate-900 z-[9999] flex flex-col overflow-hidden"
    >
      {/* Header ala WhatsApp */}
      <div className="px-4 py-3 bg-emerald-600 flex justify-between items-center select-none text-white shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          {/* Tombol Kembali */}
          <button 
            onClick={() => router.push(isAdmin ? "/admin" : "/dashboard")} 
            className="p-1.5 hover:bg-slate-700/10 rounded-full transition-colors text-white border-none cursor-pointer flex items-center justify-center shrink-0"
            title="Kembali"
          >
            <ArrowLeft size={18} strokeWidth={2.5} />
          </button>

          <div className="w-9 h-9 rounded-full flex items-center justify-center bg-white/20 text-white shrink-0">
            <Shield size={16} />
          </div>
          <div>
            <div className="text-xs font-bold tracking-wide">
              {isAdmin ? "Pusat Konsultasi Bantuan CS" : "Customer Service CuanFlix"}
            </div>
            <div className="text-[9px] text-slate-200 font-semibold mt-0.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>{isAdmin ? "Konsol Admin" : "Admin Aktif Melayani"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Container Indikator Pull-to-Refresh (Di luar scrollbox agar tidak terpotong) */}
      <div className="relative w-full z-[100] h-0 shrink-0">
        {pullDistance > 0 && (
          <div 
            className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900 text-emerald-400 shadow-md border border-white/5 rounded-full px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold select-none pointer-events-none transition-all duration-75"
            style={{ 
              transform: `translate(-50%, ${pullDistance * 0.4}px) scale(${Math.min(0.75 + pullDistance / 180, 1)})`,
              opacity: Math.min(pullDistance / 45, 1)
            }}
          >
            {pullDistance >= 45 ? (
              <RefreshCw size={10} className="animate-spin" />
            ) : (
              <ArrowDown size={10} className="animate-bounce" />
            )}
            <span>{pullDistance >= 45 ? "Lepaskan untuk refresh" : "Tarik untuk refresh"}</span>
          </div>
        )}
      </div>

      {isAdmin ? (
        /* ── ADMIN INTERFACE (Double Pane Support Console) ── */
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-slate-900">
          {/* Left Pane: Active Support Tickets & Unlock Requests tab */}
          <div className="w-full md:w-80 border-r border-white/5 flex flex-col bg-slate-900 shrink-0">
            {/* Section tabs for Admin */}
            <div className="flex bg-slate-700 p-1 m-2.5 rounded-lg shrink-0 select-none">
              <button 
                onClick={() => {
                  setActiveSection("chats")
                  setSelectedUnlockId(null)
                }}
                className={`flex-1 py-1.5 rounded-md text-[10px] font-extrabold transition-all border-none cursor-pointer ${
                  activeSection === "chats" 
                    ? "bg-slate-900 text-emerald-400 shadow-sm" 
                    : "bg-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                Chat Bantuan ({tickets.length})
              </button>
              <button 
                onClick={() => {
                  setActiveSection("unlocks")
                  setActiveMemberId(null)
                }}
                className={`flex-1 py-1.5 rounded-md text-[10px] font-extrabold transition-all border-none cursor-pointer ${
                  activeSection === "unlocks" 
                    ? "bg-slate-900 text-emerald-400 shadow-sm" 
                    : "bg-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                Buka Kunci ({unlockRequests.filter(r => r.status === "PENDING").length})
              </button>
            </div>

            <div className="overflow-y-auto flex-1 bg-slate-900">
              {activeSection === "chats" ? (
                tickets.length === 0 ? (
                  <div className="p-10 text-center select-none text-xs text-slate-500 font-semibold">
                    Belum ada tiket bantuan masuk.
                  </div>
                ) : (
                  tickets.map((t) => {
                    const isActive = t.memberId === activeMemberId
                    return (
                      <div
                        key={t.memberId}
                        onClick={() => {
                          setActiveMemberId(t.memberId)
                          loadActiveMessages(t.memberId)
                        }}
                        className={`p-4 border-b border-white/5 cursor-pointer transition-colors flex items-center gap-3 ${
                          isActive ? "bg-slate-700/70 border-r-4 border-r-[#059669]" : "hover:bg-slate-900/40"
                        }`}
                      >
                        <img src={t.avatar} alt={t.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-baseline mb-0.5">
                            <p className="text-xs font-bold text-slate-100 truncate">{t.name}</p>
                            <span className="text-[9px] text-slate-500 font-bold">{formatTime(t.time)}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate font-semibold">{t.unread > 0 ? "Pesan baru..." : t.lastMessage}</p>
                        </div>
                        {t.unread > 0 && (
                          <span className="w-4 h-4 rounded-full bg-red-500/100/100/100/100/100/100 text-white text-[8px] font-black flex items-center justify-center shrink-0">
                            {t.unread}
                          </span>
                        )}
                      </div>
                    )
                  })
                )
              ) : (
                unlockRequests.length === 0 ? (
                  <div className="p-10 text-center select-none text-xs text-slate-500 font-semibold">
                    Belum ada tiket buka kunci.
                  </div>
                ) : (
                  unlockRequests.map((req) => {
                    const isSelected = req.id === selectedUnlockId
                    const isPending = req.status === "PENDING"
                    return (
                      <div
                        key={req.id}
                        onClick={() => {
                          setSelectedUnlockId(req.id)
                          setNewPassword("")
                        }}
                        className={`p-4 border-b border-white/5 cursor-pointer transition-colors flex flex-col gap-1.5 ${
                          isSelected ? "bg-slate-700/70 border-r-4 border-r-[#059669]" : "hover:bg-slate-900/40"
                        }`}
                      >
                        <div className="flex justify-between items-baseline gap-2">
                          <p className="text-xs font-bold text-slate-100 truncate">
                            {req.user?.name || "Member / Belum Terdaftar"}
                          </p>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold ${
                            isPending 
                              ? "bg-amber-500/100/100/100/100/100/100/10 text-amber-400" 
                              : req.status === "RESOLVED"
                                ? "bg-emerald-500/100/100/100/100/100/100/10 text-emerald-400"
                                : "bg-red-500/100/100/100/100/100/100/10 text-red-400"
                          }`}>
                            {req.status}
                          </span>
                        </div>
                        <p className="text-[9.5px] text-gray-450 font-semibold truncate select-all">{req.email}</p>
                      </div>
                    )
                  })
                )
              )}
            </div>
          </div>

          {/* Right Pane: Selected Member Chat Body OR Unlock Request Details */}
          <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
            {activeSection === "chats" ? (
              activeMemberId && activeTicket ? (
                <>
                  {/* Header Percakapan Aktif */}
                  <div className="p-3 px-4 border-b border-white/5 bg-slate-900 flex justify-between items-center select-none shrink-0">
                    <div className="flex items-center gap-3">
                      <img src={activeTicket.avatar} alt={activeTicket.name} className="w-9 h-9 rounded-full object-cover" />
                      <div>
                        <p className="text-xs font-bold text-slate-100">{activeTicket.name}</p>
                        <p className="text-[9.5px] text-slate-500 font-semibold mt-0.5">{activeTicket.email}</p>
                      </div>
                    </div>
                  </div>

                  {/* Messages Body */}
                  <div 
                    ref={messagesContainerRef} 
                    onScroll={handleScroll}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-slate-900 relative transition-transform duration-75 origin-top"
                    style={{ 
                      transform: pullDistance > 0 ? `translateY(${pullDistance}px)` : 'none'
                    }}
                  >
                    {messages.map((m) => {
                      const isSelf = m.sender === "ADMIN"
                      return (
                        <div 
                          key={m.id} 
                          className={`flex gap-2 max-w-[85%] ${isSelf ? 'self-end flex-row-reverse' : 'self-start'}`}
                        >
                          <div className="flex flex-col gap-1">
                            <div 
                              className={`rounded-lg p-2.5 px-3.5 text-xs leading-relaxed flex flex-col shadow-sm border ${
                                isSelf 
                                  ? 'bg-emerald-600 text-white border-none rounded-tr-none' 
                                  : 'bg-slate-900 text-slate-200 border-white/5 rounded-tl-none'
                              }`}
                            >
                              <div className="break-words font-medium text-[12.5px]">{m.text}</div>
                              <div className={`text-[8px] text-right mt-1 font-bold ${
                                isSelf ? 'text-slate-200' : 'text-slate-500'
                              }`}>
                                {formatTime(m.createdAt)}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Footer Form */}
                  <form onSubmit={handleSendMessage} className="p-3 bg-slate-900 border-t border-white/5 flex items-center gap-2 shrink-0">
                    <input 
                      type="text" 
                      className="flex-1 px-4 py-2.5 bg-slate-900 text-slate-200 placeholder-gray-400 border border-white/5 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs h-10 transition-all font-medium"
                      placeholder="Tulis balasan untuk member..." 
                      value={typedMessage}
                      onChange={(e) => setTypedMessage(e.target.value)}
                    />
                    <button 
                      type="submit" 
                      className="w-10 h-10 flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-full cursor-pointer shrink-0 transition-colors shadow-sm"
                    >
                      <Send size={14} />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-4 select-none">
                  <MessageSquare size={40} className="text-gray-300 mb-3" />
                  <p className="text-xs text-slate-500 font-bold">Silakan pilih salah satu tiket konsultasi di kolom kiri</p>
                </div>
              )
            ) : (
              // Buka Kunci / Unlock Requests UI details
              (() => {
                const req = unlockRequests.find(r => r.id === selectedUnlockId)
                if (!req) {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-center p-4 select-none">
                      <Key size={40} className="text-gray-300 mb-3" />
                      <p className="text-xs text-slate-500 font-bold">Silakan pilih salah satu tiket buka kunci di kolom kiri</p>
                    </div>
                  )
                }

                const isPending = req.status === "PENDING"
                const userRegistered = !!req.user

                return (
                  <div className="flex-1 overflow-y-auto p-4 md:p-4 flex justify-center items-start">
                    <div className="w-full max-w-lg bg-slate-900 border border-white/5 rounded-lg shadow-sm p-4 md:p-4 flex flex-col gap-4 animate-fade-in">
                      {/* Header */}
                      <div className="flex items-center gap-3 pb-3.5 border-b border-white/5">
                        <div className="w-9 h-9 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 text-emerald-400 flex items-center justify-center text-lg shrink-0">
                          🔑
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-extrabold text-white truncate">
                            {req.user?.name || "Tamu / Belum Terdaftar"}
                          </h3>
                          <p className="text-[10px] text-slate-500 font-semibold truncate mt-0.5 select-all">{req.email}</p>
                        </div>
                      </div>

                      {/* Message body */}
                      <div className="bg-slate-900 border border-white/5 rounded-lg p-3.5">
                        <p className="text-[8.5px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Pesan Permohonan:</p>
                        <p className="text-xs text-slate-300 font-semibold leading-relaxed">
                          "{req.message}"
                        </p>
                      </div>

                      {/* Stats */}
                      <div className="flex flex-col gap-2 text-xs font-semibold px-0.5">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Tanggal Pengajuan:</span>
                          <span className="text-slate-300 text-[11px]">{new Date(req.createdAt).toLocaleString("id-ID")}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Status Saat Ini:</span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black tracking-wide uppercase ${
                            isPending 
                              ? "bg-amber-500/100/100/100/100/100/100/10 text-amber-400" 
                              : req.status === "RESOLVED"
                                ? "bg-emerald-500/100/100/100/100/100/100/10 text-emerald-400"
                                : "bg-red-500/100/100/100/100/100/100/10 text-red-400"
                          }`}>
                            {req.status === "RESOLVED" ? "DISETUJUI (TERBUKA)" : req.status === "REJECTED" ? "DITOLAK" : "PENDING (TERKUNCI)"}
                          </span>
                        </div>
                      </div>

                      <div className="h-px bg-slate-700/80 my-1" />

                      {/* Resolution Buttons */}
                      {isPending && (
                        <div className="flex flex-col gap-2">
                          <p className="text-[8.5px] font-black text-slate-500 uppercase tracking-wider">Tindakan Permohonan:</p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleResolveUnlock(req.id, "REJECT")}
                              className="flex-1 py-2 text-[11px] font-extrabold rounded-lg border border-red-200 bg-slate-900 hover:bg-red-500/100/100/100/100/100/100/100/100/100/100/100/10 text-red-400 transition-colors cursor-pointer"
                              disabled={isResolving}
                            >
                              Tolak Permohonan
                            </button>
                            <button
                              onClick={() => handleResolveUnlock(req.id, "APPROVE")}
                              className="flex-1 py-2 text-[11px] font-extrabold rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 text-white hover:shadow-md transition-all cursor-pointer border-none"
                              disabled={isResolving}
                            >
                              Setujui & Buka Kunci
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Password Reset (For registered users only) */}
                      {userRegistered ? (
                        <div className="flex flex-col gap-2 bg-slate-900/50 p-4 border border-white/5 rounded-lg">
                          <p className="text-[8.5px] font-black text-slate-500 uppercase tracking-wider">Reset Password Member:</p>
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              placeholder="Password baru (min 8 karakter)..." 
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              disabled={isResolving}
                              className="flex-1 px-3 py-1.5 bg-slate-900 text-slate-200 placeholder-gray-400 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs transition-all font-semibold"
                            />
                            <button
                              onClick={() => handleResetPassword(req.user.id)}
                              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-lg transition-colors cursor-pointer border-none"
                              disabled={isResolving}
                            >
                              Reset
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[9.5px] text-slate-500 font-bold text-center mt-1">
                          *Email ini belum terdaftar atau tamu.
                        </p>
                      )}
                    </div>
                  </div>
                )
              })()
            )}
          </div>
        </div>
      ) : (
        /* ── MEMBER INTERFACE (Clean live chat with Admin Support) ── */
        <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
          {/* Messages Body */}
          <div 
            ref={messagesContainerRef} 
            onScroll={handleScroll}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-slate-900 relative transition-transform duration-75 origin-top"
            style={{ 
              transform: pullDistance > 0 ? `translateY(${pullDistance}px)` : 'none'
            }}
          >
            {loading ? (
              <div className="flex flex-col gap-3 py-10 select-none">
                {Array(3).fill(0).map((_, i) => (
                  <div key={i} className="skeleton h-14 rounded-lg bg-slate-700"></div>
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="py-20 text-center select-none">
                <p className="text-xs text-slate-500 font-bold">Belum ada obrolan. Kirim pertanyaan pertama Anda ke Admin!</p>
              </div>
            ) : (
              messages.map((m) => {
                const isSelf = m.sender === "USER"
                return (
                  <div 
                    key={m.id} 
                    className={`flex gap-2 max-w-[85%] ${isSelf ? 'self-end flex-row-reverse' : 'self-start'}`}
                  >
                    <div className="flex flex-col gap-0.5">
                      {/* Name Header */}
                      {!isSelf && (
                        <div className="flex items-center gap-1.5 text-[9px] justify-start px-1 mb-0.5">
                          <span className="font-extrabold text-slate-300">Support Admin</span>
                          <span className="px-1 py-0.2 bg-red-500/100/100/100/100/100/10 text-red-500 rounded text-[7px] font-black uppercase tracking-wide">
                            Admin
                          </span>
                        </div>
                      )}

                      {/* Chat Bubble */}
                      <div 
                        className={`rounded-lg p-2.5 px-3.5 text-xs leading-relaxed flex flex-col shadow-sm border ${
                          isSelf 
                            ? 'bg-emerald-600 text-white border-none rounded-tr-none' 
                            : 'bg-slate-900 text-slate-200 border-white/5 rounded-tl-none'
                        }`}
                      >
                        <div className="break-words font-medium text-[12.5px]">{m.text}</div>
                        <div className={`text-[8px] text-right mt-1 font-bold ${
                          isSelf ? 'text-slate-200' : 'text-slate-500'
                        }`}>
                          {formatTime(m.createdAt)}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Footer Form */}
          <form onSubmit={handleSendMessage} className="p-3 bg-slate-900 border-t border-white/5 flex items-center gap-2 shrink-0">
            <input 
              type="text" 
              className="flex-1 px-4 py-2.5 bg-slate-900 text-slate-200 placeholder-gray-400 border border-white/5 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs h-10 transition-all font-medium"
              placeholder="Tulis pertanyaan konsultasi ke admin..." 
              value={typedMessage}
              onChange={(e) => setTypedMessage(e.target.value)}
            />
            <button 
              type="submit" 
              className="w-10 h-10 flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-full cursor-pointer shrink-0 transition-colors shadow-sm"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

export default function ChatAdminPage() {
  return (
    <Suspense fallback={
      <div className="fixed top-0 left-0 w-full h-full bg-slate-900 z-[9999] flex flex-col items-center justify-center gap-3">
        <Shield size={40} className="text-emerald-400 animate-bounce" />
        <p className="text-xs font-black tracking-widest uppercase text-emerald-500 animate-pulse mt-2">Memuat Halaman CS...</p>
      </div>
    }>
      <ChatAdminContent />
    </Suspense>
  )
}

