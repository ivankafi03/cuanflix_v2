"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import { MessageSquare } from "lucide-react"

export function FloatingChatButton() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [unreadCount, setUnreadCount] = useState(0)

  const userId = session?.user?.id

  // Poll for counts when logged in
  useEffect(() => {
    if (!userId) return

    function fetchUnread() {
      fetch("/api/user/unread-counts")
        .then(r => r.json())
        .then(data => {
          if (data && typeof data === "object") {
            const count = data.chatAdmin || 0
            setUnreadCount(count)
          }
        })
        .catch(() => {})
    }

    fetchUnread()
    const interval = setInterval(fetchUnread, 10000)
    return () => clearInterval(interval)
  }, [userId])

  // Do not show for guests
  if (!session?.user) return null

  // Do not show on auth pages, banned pages, or game subpages
  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/register') || pathname === '/banned'
  const isGameSubpage = pathname.startsWith('/dashboard/game/')
  if (isAuthPage || isGameSubpage) return null

  const isChatAdminPage = pathname.startsWith('/dashboard/chat-admin')

  // Do not show floating button if we are already on the Chat Admin page
  if (isChatAdminPage) return null

  return (
    <Link 
      href="/dashboard/chat-admin"
      className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-[250] flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-[#0f172a] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white shadow-lg shadow-[#0f172a]/25 hover:shadow-xl hover:shadow-[#0f172a]/35 hover:-translate-y-1 transition-all active:translate-y-0 select-none group"
      title="Konsultasi Admin Bantuan"
    >
      <span className="absolute inset-0 rounded-full bg-[#0f172a]/20 animate-ping group-hover:animate-none"></span>
      <MessageSquare size={20} strokeWidth={2.2} className="relative z-10 shrink-0" />
      {unreadCount > 0 && (
        <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-red-500/100/100/100/100/100/100 text-white text-[8px] font-black rounded-full flex items-center justify-center border border-white animate-pulse">
          {unreadCount}
        </span>
      )}
    </Link>
  )
}
