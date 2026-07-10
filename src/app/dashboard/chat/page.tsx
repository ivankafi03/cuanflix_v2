"use client"
import { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { Send, MessageSquare, Shield, ArrowLeft, ArrowDown, RefreshCw, X } from "lucide-react"

interface ChatMessage {
  id: string
  userId: string
  userName: string
  userRole: "ADMIN" | "USER"
  avatar: string
  text: string
  createdAt: string
}

export default function ChatPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [typedMessage, setTypedMessage] = useState("")
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [viewportHeight, setViewportHeight] = useState("100dvh")
  const touchStartY = useRef(0)
  const isPulling = useRef(false)

  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null)
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const longPressTimeout = useRef<NodeJS.Timeout | null>(null)

  const handlePressStart = (messageId: string) => {
    if (session?.user?.role !== "ADMIN") return
    longPressTimeout.current = setTimeout(() => {
      setSelectedMessageId(messageId)
      setShowDeleteModal(true)
    }, 600)
  }

  const handlePressEnd = () => {
    if (longPressTimeout.current) {
      clearTimeout(longPressTimeout.current)
    }
  }

  async function handleDeleteMessage() {
    if (!selectedMessageId) return
    const toastId = toast.loading("Memhapus pesan...")
    try {
      const res = await fetch("/api/chat", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: selectedMessageId }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success("Pesan berhasil dihapus", { id: toastId })
        setMessages(prev => prev.filter(m => m.id !== selectedMessageId))
      } else {
        toast.error(data.message || "Gagal menghapus pesan", { id: toastId })
      }
    } catch {
      toast.error("Kesalahan jaringan", { id: toastId })
    } finally {
      setShowDeleteModal(false)
      setSelectedMessageId(null)
    }
  }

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
        const res = await fetch("/api/chat")
        const data = await res.json()
        if (Array.isArray(data)) {
          setMessages(data)
          toast.success("Pesan diperbarui", { id: toastId })
        } else {
          toast.dismiss(toastId)
        }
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
          const res = await fetch("/api/chat")
          const data = await res.json()
          if (Array.isArray(data)) {
            setMessages(data)
            toast.success("Pesan diperbarui", { id: toastId })
          } else {
            toast.dismiss(toastId)
          }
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

  useEffect(() => {
    loadChatMessages()

    // Poll for new messages every 3 seconds to keep the global chat live
    const interval = setInterval(() => {
      fetchChatMessagesSilently()
    }, 3000)

    return () => clearInterval(interval)
  }, [])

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

  async function loadChatMessages() {
    setLoading(true)
    try {
      const res = await fetch("/api/chat")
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

  async function fetchChatMessagesSilently() {
    try {
      const res = await fetch("/api/chat")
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

    const messageText = typedMessage.trim()
    setTypedMessage("")

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: messageText }),
      })
      
      if (!res.ok) {
        toast.error("Gagal mengirim pesan")
      } else {
        const newMessage = await res.json()
        setMessages(prev => [...prev, newMessage])
      }
    } catch (err) {
      toast.error("Kesalahan koneksi")
    }
  }

  function formatTime(isoString: string) {
    try {
      return new Date(isoString).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    } catch {
      return ""
    }
  }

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
            onClick={() => router.push("/dashboard")} 
            className="p-1.5 hover:bg-slate-700/10 rounded-full transition-colors text-white border-none cursor-pointer flex items-center justify-center shrink-0"
            title="Kembali ke Dashboard"
          >
            <ArrowLeft size={18} strokeWidth={2.5} />
          </button>

          <div className="w-9 h-9 rounded-full flex items-center justify-center bg-white/20 text-white font-black text-[13px] tracking-wider shrink-0">
            CF
          </div>
          <div>
            <div className="text-xs font-bold tracking-wide">Obrolan Global CuanFlix</div>
            <div className="text-[9px] text-slate-200 font-semibold mt-0.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Grup Publik • Aktif</span>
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

      {/* Body Messages Container ala WhatsApp */}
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
            <p className="text-xs text-slate-500 font-semibold">Belum ada pesan. Mulai obrolan pertama!</p>
          </div>
        ) : (
          messages.map((m) => {
            const isSelf = m.userId === session?.user?.id
            return (
              <div 
                key={m.id} 
                className={`flex gap-2 max-w-[85%] ${
                  isSelf ? 'self-end flex-row-reverse' : 'self-start'
                }`}
              >
                {/* Sender Avatar */}
                {!isSelf && (
                  <img 
                    src={m.avatar} 
                    alt={m.userName} 
                    className="w-7 h-7 rounded-full border border-white/5 object-cover shrink-0 select-none mt-1 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => setZoomImageUrl(m.avatar)}
                  />
                )}

                {/* Message Bubble Container */}
                <div className="flex flex-col gap-0.5">
                  {/* Header: Name and Role Badge */}
                  {!isSelf && (
                    <div className="flex items-center gap-1.5 text-[9px] justify-start px-1">
                      <span className="font-extrabold text-slate-300">{m.userName}</span>
                      <span className={`px-1 py-0.2 rounded text-[7px] font-black tracking-wider flex items-center gap-0.5 uppercase ${
                        m.userRole === "ADMIN" 
                          ? 'bg-red-500/100/100/100/100/100/10 text-red-500' 
                          : 'bg-slate-700 text-emerald-400'
                      }`}>
                        {m.userRole === "ADMIN" && <Shield size={6} />}
                        {m.userRole === "ADMIN" ? 'Admin' : 'Member'}
                      </span>
                    </div>
                  )}

                  {/* Chat Bubble */}
                  <div 
                    className={`rounded-lg p-2.5 px-3.5 text-xs leading-relaxed flex flex-col shadow-sm border transition-all ${
                      isSelf 
                        ? 'bg-emerald-600 text-white border-none rounded-tr-none' 
                        : 'bg-slate-900 text-slate-200 border-white/5 rounded-tl-none'
                    } ${session?.user?.role === "ADMIN" ? "cursor-pointer select-none active:scale-[0.98]" : ""}`}
                    onTouchStart={() => handlePressStart(m.id)}
                    onTouchEnd={handlePressEnd}
                    onTouchMove={handlePressEnd}
                    onMouseDown={() => handlePressStart(m.id)}
                    onMouseUp={handlePressEnd}
                    onMouseLeave={handlePressEnd}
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

      {/* Footer Input Form ala WhatsApp */}
      <form onSubmit={handleSendMessage} className="p-3 bg-slate-900 border-t border-white/5 flex items-center gap-2 shrink-0">
        <input 
          type="text" 
          className="flex-1 px-4 py-2.5 bg-slate-900 text-slate-200 placeholder-gray-400 border border-white/5 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs h-10 transition-all font-medium"
          placeholder="Ketik pesan..." 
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

      {/* Delete Confirmation Modal (Admin Only) */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[10005] animate-fade-in px-4">
          <div className="bg-slate-900 rounded-lg p-4 max-w-sm w-full shadow-2xl border border-white/5 flex flex-col gap-4">
            <h3 className="text-sm font-black text-slate-100 tracking-tight">Hapus Pesan untuk Semua?</h3>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed">
              Tindakan ini akan menghapus pesan ini secara permanen dari riwayat chat obrolan global untuk semua anggota.
            </p>
            <div className="flex gap-2.5 mt-2 justify-end">
              <button 
                type="button" 
                onClick={() => {
                  setShowDeleteModal(false)
                  setSelectedMessageId(null)
                }}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-900 rounded-lg transition-colors border-none cursor-pointer bg-transparent animate-pulse-slow"
              >
                Batal
              </button>
              <button 
                type="button" 
                onClick={handleDeleteMessage}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors border-none cursor-pointer shadow-sm"
              >
                Hapus untuk Semua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zoom Profile Image Modal */}
      {zoomImageUrl && (
        <div 
          onClick={() => setZoomImageUrl(null)}
          className="fixed inset-0 bg-black/95 backdrop-blur-md flex items-center justify-center z-[10006] animate-fade-in cursor-zoom-out"
        >
          <button 
            onClick={() => setZoomImageUrl(null)}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-slate-700/20 text-white rounded-full transition-colors border-none cursor-pointer flex items-center justify-center"
          >
            <X size={20} />
          </button>
          <img 
            src={zoomImageUrl} 
            alt="Profile Zoom" 
            className="max-w-[90%] max-h-[85%] rounded-lg shadow-2xl border border-white/5 object-contain transition-all duration-300 ease-out scale-100 hover:scale-105"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}
