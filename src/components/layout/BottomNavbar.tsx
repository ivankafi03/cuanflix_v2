"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import { 
  LayoutDashboard, Briefcase, FolderKanban, MessageSquare, User, 
  Home, BookOpen, Layers, ShieldCheck, LogIn, ShieldAlert 
} from "lucide-react"
import { cn } from "@/lib/utils"

const memberTabs = [
  { href: '/dashboard',           label: 'Home',      icon: LayoutDashboard },
  { href: '/dashboard/tasks',     label: 'Tugas',     icon: Briefcase },
  { href: '/dashboard/workspace', label: 'Workspace', icon: FolderKanban },
  { href: '/dashboard/chat',      label: 'Chat Global', icon: MessageSquare },
  { href: '/dashboard/profile',   label: 'Profil',    icon: User },
]

const adminTabs = [
  { href: '/admin',             label: 'Home',       icon: LayoutDashboard },
  { href: '/admin/queue-manager', label: 'Tugas',      icon: Briefcase },
  { href: '/admin/ticket-resolution', label: 'Banding',    icon: ShieldAlert },
  { href: '/dashboard/chat',      label: 'Chat Global', icon: MessageSquare },
  { href: '/dashboard/profile',   label: 'Profil',     icon: User },
]

const guestTabs = [
  { href: '#top',                 label: 'Home',        icon: Home, isAnchor: true },
  { href: '#cara-kerja',          label: 'Cara Kerja',  icon: BookOpen, isAnchor: true },
  { href: '#kategori',            label: 'Kategori',    icon: Layers, isAnchor: true },
  { href: '#kenapa',              label: 'Kenapa',      icon: ShieldCheck, isAnchor: true },
  { href: '/login',               label: 'Masuk',       icon: LogIn, isAnchor: false },
]

export function BottomNavbar() {
  const pathname = usePathname()
  const { data: session, status } = useSession()
  const [counts, setCounts] = useState({
    notifications: 0,
    chatAdmin: 0,
    pendingAppeals: 0,
    pendingTasks: 0,
    pendingTopups: 0,
    pendingWithdrawals: 0,
  })

  const userId = session?.user?.id

  // Poll for counts when logged in
  useEffect(() => {
    if (!userId) return

    function fetchCounts() {
      fetch("/api/user/unread-counts")
        .then(r => r.json())
        .then(data => {
          if (data && typeof data === "object") {
            setCounts({
              notifications: data.notifications || 0,
              chatAdmin: data.chatAdmin || 0,
              pendingAppeals: data.pendingAppeals || 0,
              pendingTasks: data.pendingTasks || 0,
              pendingTopups: data.pendingTopups || 0,
              pendingWithdrawals: data.pendingWithdrawals || 0,
            })
          }
        })
        .catch(() => {})
    }

    fetchCounts()
    const interval = setInterval(fetchCounts, 10000)
    return () => clearInterval(interval)
  }, [userId])

  // During loading, show nothing to prevent flickering
  if (status === 'loading') return null

  const isLoggedIn = !!session

  // On auth pages like /login or /register, or chat page, or banned page, or cuanpoker, don't show the bottom navbar
  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/register') || pathname === '/banned'
  const isChatPage = pathname === '/dashboard/chat' || pathname === '/dashboard/chat-admin'
  const isPoker = pathname === '/dashboard/game/cuanpoker'
  if (isAuthPage || isChatPage || isPoker) return null

  // Decide tabs based on auth status & role
  const isAdmin = session?.user?.role === 'ADMIN'
  const currentTabs = isLoggedIn 
    ? (isAdmin ? adminTabs : memberTabs) 
    : (pathname === '/' ? guestTabs : [])

  if (currentTabs.length === 0) return null

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('#')) {
      e.preventDefault()
      if (href === '#top') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        const el = document.querySelector(href)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }
    }
  }

  const getBadgeCount = (href: string) => {
    if (href === '/admin/ticket-resolution') return counts.pendingAppeals
    if (href === '/admin/queue-manager') return counts.pendingTasks
    return 0
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-md border-t border-emerald-100/40 shadow-[0_-4px_24px_rgba(16,185,129,0.06)] md:hidden flex justify-around items-center z-[150] px-1 pb-[env(safe-area-inset-bottom)]">
      {currentTabs.map(tab => {
        const Icon = tab.icon
        const badgeCount = isLoggedIn ? getBadgeCount(tab.href) : 0
        
        if (isLoggedIn) {
          const active = pathname === tab.href || (tab.href !== '/dashboard' && pathname.startsWith(tab.href))
          return (
            <Link 
              key={tab.href} 
              href={tab.href} 
              className={cn(
                "flex flex-col items-center justify-center text-[10px] font-bold flex-1 h-full gap-0.5 transition-colors cursor-pointer pt-1 relative",
                active ? "text-emerald-600 font-extrabold" : "text-gray-400 hover:text-emerald-500"
              )}
            >
              <div className={cn("w-9 h-7 flex items-center justify-center transition-colors rounded-xl relative", active ? "bg-emerald-50" : "bg-transparent")}>
                <Icon size={18} strokeWidth={active ? 2.5 : 1.8} />
                {badgeCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-red-500 rounded-full animate-pulse border border-white" />
                )}
              </div>
              <span className="text-[9.5px] leading-none mt-0.5">{tab.label}</span>
            </Link>
          )
        } else {
          // Guest mode tab
          const isAnchor = (tab as any).isAnchor
          if (isAnchor) {
            return (
              <a 
                key={tab.href} 
                href={tab.href} 
                onClick={(e) => handleAnchorClick(e, tab.href)}
                className="flex flex-col items-center justify-center text-[10px] font-bold flex-1 h-full gap-0.5 transition-colors cursor-pointer pt-1 relative text-gray-400 hover:text-emerald-500"
              >
                <div className="w-9 h-7 flex items-center justify-center transition-colors rounded-xl bg-transparent">
                  <Icon size={18} strokeWidth={1.8} />
                </div>
                <span className="text-[9.5px] leading-none mt-0.5">{tab.label}</span>
              </a>
            )
          } else {
            return (
              <Link 
                key={tab.href} 
                href={tab.href} 
                className="flex flex-col items-center justify-center text-[10px] font-bold flex-1 h-full gap-0.5 transition-colors cursor-pointer pt-1 relative text-gray-400 hover:text-emerald-500"
              >
                <div className="w-9 h-7 flex items-center justify-center transition-colors rounded-xl bg-transparent">
                  <Icon size={18} strokeWidth={1.8} />
                </div>
                <span className="text-[9.5px] leading-none mt-0.5">{tab.label}</span>
              </Link>
            )
          }
        }
      })}
    </nav>
  )
}

