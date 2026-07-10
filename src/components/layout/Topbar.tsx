"use client"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Coins, Menu } from "lucide-react"
import { IconNotif } from "@/components/icons/CuanIcons"
import { useSidebar } from "@/components/providers/SidebarProvider"
import { cn } from "@/lib/utils"

export function Topbar() {
  const { data: session } = useSession()
  const { isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen } = useSidebar()
  const [unread, setUnread] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    fetch('/api/user/notifications')
      .then(r => r.json())
      .then((d: any[]) => Array.isArray(d) && setUnread(d.filter(n => !n.isRead).length))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const getPageTitle = () => {
    if (pathname.startsWith('/dashboard/tasks')) return 'Cari Tugas'
    if (pathname.startsWith('/dashboard/workspace')) return 'Workspace'
    if (pathname.startsWith('/dashboard/submissions')) return 'Hasil Kerja'
    if (pathname.startsWith('/dashboard/wallet')) return 'Dompet'
    if (pathname.startsWith('/dashboard/topup')) return 'Top Up Saldo'
    if (pathname.startsWith('/dashboard/withdraw')) return 'Tarik Dana'
    if (pathname.startsWith('/dashboard/profile')) return 'Profil Saya'
    if (pathname.startsWith('/dashboard/notifications')) return 'Notifikasi'
    if (pathname.startsWith('/dashboard/missions')) return 'Misi Harian'
    if (pathname.startsWith('/dashboard/achievements')) return 'Pencapaian'
    if (pathname.startsWith('/dashboard/referral')) return 'Program Referral'
    if (pathname.startsWith('/dashboard/my-tasks')) return 'Tugas Saya'
    if (pathname.startsWith('/admin')) return 'Admin Panel'
    return 'Dashboard'
  }

  return (
    <>
      <style>{`
        /* Koin muncul mengecil (0) -> tumbuh (1) sambil menggelinding -> mengecil (0) sebelum keluar */
        @keyframes rollLeftRight {
          0%   { transform: translateX(0px) rotate(0deg)    scale(0); }
          15%  { transform: translateX(20px) rotate(180deg)  scale(1); }
          85%  { transform: translateX(70px) rotate(800deg)  scale(1); }
          100% { transform: translateX(90px) rotate(960deg) scale(0); }
        }
        .coin-rolling {
          animation: rollLeftRight 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
      `}</style>

      <header className="h-14 bg-slate-950/90 backdrop-blur-md border-b border-white/5 shadow-sm fixed top-0 left-0 right-0 z-[250] flex items-center">
        <div className="flex items-center justify-between w-full px-4 md:px-6">

          {/* Left Area */}
          <div className="flex items-center">
            {/* Desktop: Logo area (matches sidebar width) */}
            <div className={`hidden md:flex items-center border-r border-emerald-500/15 h-14 px-4 shrink-0 transition-all duration-200 gap-3 ${isCollapsed ? 'w-[72px] justify-center' : 'w-[240px]'}`}>
              {/* Desktop Sidebar Toggle Button */}
              <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="p-1.5 rounded-lg transition-colors cursor-pointer text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/40 shrink-0"
                title="Toggle Sidebar"
              >
                <Menu size={20} strokeWidth={2} />
              </button>

              <Link 
                href="/dashboard" 
                className={cn(
                  "flex items-center gap-2.5 no-underline transition-all duration-200", 
                  isCollapsed ? "opacity-0 w-0 overflow-hidden pointer-events-none" : "opacity-100"
                )}
              >
                <div className="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center shrink-0">
                  <img src="/api/system/logo" alt="Logo" className="w-full h-full object-contain" />
                </div>
                {!isCollapsed && (
                  <div className="truncate">
                    <div className="text-[14px] font-extrabold leading-none text-white truncate">CuanFlix</div>
                    <div className="text-[9px] font-semibold text-slate-500 mt-0.5 truncate">Penghasilan Online</div>
                  </div>
                )}
              </Link>
            </div>

            {/* Mobile Toggle + Mobile Logo + Page Title */}
            <div className="flex items-center gap-3.5 pl-2 md:pl-6">
              {/* Mobile Sidebar Toggle Button */}
              <button
                onClick={() => setIsMobileOpen(!isMobileOpen)}
                className="md:hidden p-2 rounded-lg transition-colors cursor-pointer text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/40"
                title="Toggle Sidebar"
              >
                <Menu size={20} strokeWidth={2} />
              </button>

              {/* ── Mobile logo area ── */}
              <div className="md:hidden relative w-[130px] h-8 flex items-center overflow-visible">

                {/* STATE: belum scroll → logo + tulisan normal dengan animasi transisi keluar */}
                <Link 
                  href="/dashboard" 
                  className="flex items-center gap-2 no-underline absolute left-0 top-1/2 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  style={{
                    opacity: scrolled ? 0 : 1,
                    transform: scrolled 
                      ? 'translateY(-50%) scale(0.4) rotate(-12deg) translateX(-25px)' 
                      : 'translateY(-50%) scale(1) rotate(0deg) translateX(0)',
                    pointerEvents: scrolled ? 'none' : 'auto',
                  }}
                >
                  <div className="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center shrink-0">
                    <img src="/api/system/logo" alt="Logo" className="w-full h-full object-contain" />
                  </div>
                  <span className="text-[15px] font-extrabold text-white">CuanFlix</span>
                </Link>

                {/* STATE: sudah scroll → koin CSS menggelinding dengan animasi transisi masuk */}
                <Link 
                  href="/dashboard" 
                  className="no-underline absolute left-0 top-1/2 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  style={{
                    opacity: scrolled ? 1 : 0,
                    transform: scrolled 
                      ? 'translateY(-50%) scale(1) translateX(0)' 
                      : 'translateY(-50%) scale(0.4) translateX(25px)',
                    pointerEvents: scrolled ? 'auto' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 120,
                      height: 32,
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      className="coin-rolling"
                      style={{
                        position: 'absolute',
                        width: 30,
                        height: 30,
                        borderRadius: '8px',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        transformOrigin: 'center center',
                      }}
                    >
                      <img src="/api/system/logo" alt="Logo" className="w-full h-full object-contain" />
                    </div>
                  </div>
                </Link>
              </div>

              {/* Desktop: page title */}
              <div className="hidden md:block text-[15px] font-black text-white -tracking-[0.3px]">
                {getPageTitle()}
              </div>
            </div>
          </div>


          <div className="flex items-center gap-2">
            {/* Bell */}
            <Link href="/dashboard/notifications"
                  className="relative p-2 no-underline transition-colors text-slate-400 hover:text-emerald-400">
              <IconNotif size={19} />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 text-white text-[9px] font-bold min-w-[16px] h-4 flex items-center justify-center rounded-full px-1 bg-red-500/100/100/100/100/100/100">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>

            {/* Avatar */}
            <Link href="/dashboard/profile"
                  className="flex items-center gap-2 no-underline transition-colors text-white hover:text-emerald-400">
              <div className="w-6 h-6 rounded-lg overflow-hidden flex items-center justify-center text-white text-[10px] font-extrabold shrink-0 bg-gradient-to-br from-emerald-500 to-emerald-600">
                {session?.user?.avatar ? (
                  <img 
                    src={session.user.avatar} 
                    alt={session.user.name || "User"} 
                    className="w-full h-full object-cover" 
                  />
                ) : (
                  session?.user?.name?.[0]?.toUpperCase() || 'U'
                )}
              </div>
              <span className="text-[12px] font-bold text-white hidden sm:inline">
                {session?.user?.name?.split(' ')[0]}
              </span>
            </Link>
          </div>

        </div>
      </header>
    </>
  )
}
