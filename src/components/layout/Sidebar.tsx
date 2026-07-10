"use client"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import { useEffect, useState, useRef } from "react"
import toast from "react-hot-toast"
import { 
  LayoutDashboard, Briefcase, FolderKanban, Send,
  Wallet, CreditCard, Coins, Target, Trophy, Users,
  User, ShieldAlert, LogOut, ChevronRight, MessageSquare, Shield,
  ShoppingBag, Building, Gamepad2, Activity, Settings,
  Crown, Dices, Key, Play, Tv, Layers, Download, Share2
} from "lucide-react"
import { useSidebar } from "@/components/providers/SidebarProvider"
import { cn } from "@/lib/utils"

const mainNav = [
  { href: '/dashboard',                     icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/dashboard/game',                 icon: Gamepad2,        label: 'Game Zone' },
  { href: '/dashboard/game/quantum-vault',   icon: Layers,          label: 'Quantum Vault Collector' },
  { href: '/dashboard/tasks?category=FOLLOW_INSTAGRAM', icon: Share2,        label: 'Sosial Media' },
  { href: '/dashboard/watch-video',         icon: Play,            label: 'Tonton Video' },
  { href: '/dashboard/marketplace',         icon: ShoppingBag,     label: 'Marketplace' },
  { href: '/dashboard/tasks?category=INSTALL_APP',      icon: Download,        label: 'Aplikasi' },
  { href: '/dashboard/referral',             icon: Send,            label: 'Share Link' },
]
const memberCommNav = [
  { href: '/dashboard/chat',       icon: MessageSquare, label: 'Obrolan Global' },
  { href: '/dashboard/chat-admin', icon: Shield,        label: 'Chat Admin' },
]
const financeNav = [
  { href: '/dashboard/wallet',   icon: Wallet,   label: 'Dompet' },
  { href: '/dashboard/topup',    icon: CreditCard, label: 'Top Up' },
  { href: '/dashboard/withdraw', icon: Coins,    label: 'Withdraw' },
  { href: '/dashboard/vip',      icon: Crown,    label: 'VIP Pass' },
]
const gameNav = [
  { href: '/dashboard/game?tab=leaderboard', icon: Crown, label: 'Papan Peringkat' },
  { href: '/dashboard/missions',     icon: Target,  label: 'Misi Harian' },
  { href: '/dashboard/achievements', icon: Trophy,  label: 'Achievement' },
]
const otherNav = [
  { href: '/dashboard/jobs',          icon: Building,     label: 'Info Loker' },
  { href: '/dashboard/workspace',     icon: Briefcase,    label: 'Workspace' },
  { href: '/dashboard/submissions',   icon: Send,         label: 'Hasil Kerja' },
]
const accountNav = [
  { href: '/dashboard/my-tasks',      icon: FolderKanban, label: 'Tugas Saya' },
  { href: '/dashboard/profile',       icon: User,         label: 'Profil' },
  { href: '/dashboard/marketplace/accounts', icon: Users, label: 'Pasar Akun' },
]

const adminNav = [
  { href: '/admin',                icon: LayoutDashboard, label: 'Admin Home' },
  { href: '/admin/watch-video',    icon: Tv,              label: 'Manajemen Film' },
  { href: '/admin/sys-ops-control',           icon: Gamepad2,        label: 'Game Config' },
  { href: '/admin/ulartangga-chats', icon: MessageSquare, label: 'Chat Ular Tangga' },
  { href: '/admin/daemon-monitor',  icon: Activity,        label: 'Monitor Bot' },
  { href: '/admin/directory-service', icon: Users,           label: 'Users' },
  { href: '/admin/queue-manager',  icon: Briefcase,       label: 'Tugas' },
  { href: '/admin/ingress-verification', icon: CreditCard,      label: 'Top Up' },
  { href: '/admin/egress-processing', icon: Coins,           label: 'Withdraw' },
  { href: '/admin/ticket-resolution', icon: ShieldAlert,     label: 'Banding' },
  { href: '/dashboard/chat-admin?tab=unlocks', icon: Key,             label: 'Buka Kunci' },
  { href: '/admin/audit-compliance', icon: ShieldAlert,     label: 'Anti-Fraud' },
  { href: '/admin/dispatch-control', icon: Target,          label: 'Misi' },
  { href: '/admin/node-registry',  icon: ShoppingBag,     label: 'Marketplace' },
  { href: '/admin/scheduler-jobs', icon: Building,        label: 'Info Loker' },
  { href: '/admin/settings',       icon: Settings,        label: 'Pengaturan Logo' },
  { href: '/admin/push-notification', icon: Send,         label: 'Kirim Notifikasi' },
]
const adminCommNav = [
  { href: '/dashboard/chat',       icon: MessageSquare, label: 'Obrolan Global' },
  { href: '/dashboard/chat-admin', icon: Shield,        label: 'Chat Admin' },
]
const adminAccountNav = [
  { href: '/dashboard/profile',       icon: User,         label: 'Profil' },
]

function NavGroup({ 
  title, 
  items, 
  pathname, 
  isCollapsed,
  counts,
  onLinkClick
}: { 
  title: string; 
  items: any[]; 
  pathname: string; 
  isCollapsed: boolean;
  counts: any;
  onLinkClick?: () => void;
}) {
  const searchParams = useSearchParams()
  const tabVal = searchParams.get('tab')

  const getBadgeCount = (href: string) => {
    if (href === '/admin/ticket-resolution') return counts.pendingAppeals
    if (href === '/admin/queue-manager') return counts.pendingTasks
    if (href === '/admin/ingress-verification') return counts.pendingTopups
    if (href === '/admin/egress-processing') return counts.pendingWithdrawals
    if (href === '/dashboard/chat-admin') return counts.chatAdmin
    return 0
  }

  return (
    <div className="flex flex-col gap-0.5">
      {!isCollapsed && (
        <div className="text-[9px] font-extrabold tracking-widest text-emerald-300/40 uppercase pt-4 pb-1.5 px-3">
          {title}
        </div>
      )}
      {items.map(item => {
        const Icon = item.icon
        
        // Differentiate active state based on search query parameters if query parameter exists
        const [itemPath, itemQuery] = item.href.split('?')
        const active = itemQuery
          ? pathname === itemPath && tabVal === itemQuery.split('=')[1]
          : (pathname === item.href && (item.href !== '/dashboard/chat-admin' || !tabVal)) || 
            (item.href !== '/dashboard' && pathname.startsWith(item.href) && !pathname.startsWith('/dashboard/game') && (item.href !== '/dashboard/chat-admin' || !tabVal)) || 
            (item.href === '/dashboard/game' && pathname === '/dashboard/game' && !tabVal)

        const badgeCount = getBadgeCount(item.href)
        
        return (
          <Link 
            key={item.href} 
            href={item.href}
            onClick={onLinkClick}
            className={cn(
              "flex items-center rounded-lg font-semibold text-[13px] transition-all cursor-pointer group relative",
              isCollapsed ? "justify-center p-2.5 mx-1" : "p-2.5 px-3 gap-3",
              active 
                ? "bg-emerald-500/100/100/100/100/100/10 text-emerald-400 font-bold border border-emerald-500/15" 
                : "text-slate-400 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/40 hover:text-emerald-400"
            )}
          >
            <Icon 
              size={15} 
              strokeWidth={active ? 2.5 : 1.8} 
              className={cn(
                "shrink-0 transition-colors",
                active ? "text-emerald-400" : "text-slate-500 group-hover:text-emerald-400"
              )} 
            />
            {!isCollapsed && <span>{item.label}</span>}
            
            {badgeCount > 0 && (
              isCollapsed ? (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500/100/100/100/100/100/100 border border-white animate-pulse" />
              ) : (
                <span className="ml-auto w-2 h-2 rounded-full bg-red-500/100/100/100/100/100/100 animate-pulse shrink-0" />
              )
            )}
          </Link>
        )
      })}
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session } = useSession()
  const { isCollapsed, isMobileOpen, setIsMobileOpen } = useSidebar()
  const prevCountsRef = useRef<any>(null)
  const closeMobile = () => setIsMobileOpen(false)
  
  const [counts, setCounts] = useState({
    notifications: 0,
    chatAdmin: 0,
    pendingAppeals: 0,
    pendingTasks: 0,
    pendingTopups: 0,
    pendingWithdrawals: 0,
  })

  const userId = session?.user?.id
  const [profile, setProfile] = useState<{ isVip: boolean } | null>(null)

  useEffect(() => {
    if (!userId) return
    fetch('/api/user/profile')
      .then(r => r.json())
      .then(data => setProfile(data))
      .catch(() => {})
  }, [userId])

  useEffect(() => {
    if (!userId) return

    function fetchCounts() {
      fetch("/api/user/unread-counts")
        .then(r => r.json())
        .then(data => {
          if (data && typeof data === "object") {
            const newCounts = {
              notifications: data.notifications || 0,
              chatAdmin: data.chatAdmin || 0,
              pendingAppeals: data.pendingAppeals || 0,
              pendingTasks: data.pendingTasks || 0,
              pendingTopups: data.pendingTopups || 0,
              pendingWithdrawals: data.pendingWithdrawals || 0,
            }

            // Real-Time Clickable Web Notifications for Admin
            if (prevCountsRef.current && session?.user?.role === 'ADMIN') {
              const prev = prevCountsRef.current

              if (newCounts.pendingTopups > prev.pendingTopups) {
                toast((t) => (
                  <div 
                    onClick={() => { toast.dismiss(t.id); router.push('/admin/ingress-verification'); }}
                    className="cursor-pointer flex flex-col gap-1 p-1"
                  >
                    <span className="font-extrabold text-xs text-slate-100 flex items-center gap-1.5">
                      💳 Top Up Baru Masuk!
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                      Ada member baru saja mengirimkan bukti top-up. Ketuk di sini untuk memeriksa.
                    </span>
                  </div>
                ), { duration: 9000, icon: '💳' })
              }

              if (newCounts.pendingWithdrawals > prev.pendingWithdrawals) {
                toast((t) => (
                  <div 
                    onClick={() => { toast.dismiss(t.id); router.push('/admin/egress-processing'); }}
                    className="cursor-pointer flex flex-col gap-1 p-1"
                  >
                    <span className="font-extrabold text-xs text-slate-100 flex items-center gap-1.5">
                      💸 Tarik Dana Baru!
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                      Ada member baru saja mengajukan penarikan dana. Ketuk di sini untuk memproses.
                    </span>
                  </div>
                ), { duration: 9000, icon: '💸' })
              }

              if (newCounts.pendingTasks > prev.pendingTasks) {
                toast((t) => (
                  <div 
                    onClick={() => { toast.dismiss(t.id); router.push('/admin/queue-manager'); }}
                    className="cursor-pointer flex flex-col gap-1 p-1"
                  >
                    <span className="font-extrabold text-xs text-slate-100 flex items-center gap-1.5">
                      📝 Tugas Baru Butuh Review!
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                      Ada tugas promosi baru masuk yang perlu disetujui. Ketuk di sini untuk review.
                    </span>
                  </div>
                ), { duration: 9000, icon: '📝' })
              }

              if (newCounts.pendingAppeals > prev.pendingAppeals) {
                toast((t) => (
                  <div 
                    onClick={() => { toast.dismiss(t.id); router.push('/admin/ticket-resolution'); }}
                    className="cursor-pointer flex flex-col gap-1 p-1"
                  >
                    <span className="font-extrabold text-xs text-slate-100 flex items-center gap-1.5">
                      ⚖️ Banding Baru Diajukan!
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                      Ada perselisihan tugas baru diajukan oleh worker. Ketuk di sini untuk meninjau.
                    </span>
                  </div>
                ), { duration: 9000, icon: '⚖️' })
              }
            }

            setCounts(newCounts)
            prevCountsRef.current = newCounts
          }
        })
        .catch(() => {})
    }

    fetchCounts()
    const interval = setInterval(fetchCounts, 10000)
    return () => clearInterval(interval)
  }, [userId, router])

  const sidebarClasses = cn(
    "fixed top-14 bottom-0 left-0 bg-slate-950 border-r border-white/5 flex flex-col z-[200] shadow-sm transition-all duration-200 overflow-y-auto overflow-x-hidden",
    isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
    isCollapsed ? "md:w-[72px]" : "md:w-[240px]",
    "w-[240px]"
  )

  return (
    <aside className={sidebarClasses}>
      {/* User card */}
      {session?.user && (
        <div className={cn("px-3 pt-3 flex-shrink-0", isCollapsed ? "flex justify-center" : "")}>
          <Link 
            href="/dashboard/profile" 
            className={cn(
              "flex items-center rounded-lg no-underline transition-all shadow-[0_2px_8px_rgba(16,185,129,0.03)] bg-emerald-500/100/100/100/100/100/10 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/15/50",
              isCollapsed ? "p-2.5 justify-center w-9 h-9" : "p-2.5 gap-2.5 w-full"
            )}
            onClick={closeMobile}
          >
            <div className="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center text-white text-xs font-extrabold shrink-0 bg-gradient-to-br from-emerald-500 to-emerald-600">
              {session.user.avatar ? (
                <img 
                  src={session.user.avatar} 
                  alt={session.user.name || "User"} 
                  className="w-full h-full object-cover" 
                />
              ) : (
                session.user.name?.[0]?.toUpperCase() || 'U'
              )}
            </div>
            {!isCollapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-bold truncate text-white">{session.user.name}</div>
                  <div className="text-[9px] font-semibold text-slate-400 mt-0.5 flex items-center gap-1">
                    {session.user.role === 'ADMIN' ? (
                      'Admin'
                    ) : profile?.isVip ? (
                      <span className="text-amber-500 font-extrabold flex items-center gap-0.5">
                        <Crown size={9} className="fill-amber-500 text-amber-500 shrink-0" /> VIP Member
                      </span>
                    ) : (
                      'Member'
                    )}
                  </div>
                </div>
                <ChevronRight size={13} className="text-emerald-400 shrink-0" />
              </>
            )}
          </Link>
        </div>
      )}

      {/* Nav */}
      <nav className="p-3 flex flex-col gap-1.5 flex-1">
        {session?.user?.role === 'ADMIN' ? (
          <>
            <NavGroup title="Admin Panel" items={adminNav} pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
            <NavGroup title="Komunikasi" items={adminCommNav} pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
            <NavGroup title="Akun"       items={adminAccountNav} pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
          </>
        ) : (
          <>
            <NavGroup title="Utama"      items={mainNav}    pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
            <NavGroup title="Komunikasi" items={memberCommNav} pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
            <NavGroup title="Keuangan"   items={financeNav} pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
            <NavGroup title="Gamifikasi" items={gameNav}    pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
            <NavGroup title="Lainnya"    items={otherNav}   pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
            <NavGroup title="Akun"       items={accountNav} pathname={pathname} isCollapsed={isCollapsed} counts={counts} onLinkClick={closeMobile} />
          </>
        )}
        
        <div className={cn("h-px bg-emerald-500/100/100/100/100/100/15/50 my-2 mx-1", isCollapsed ? "hidden" : "")} />
        
        <button
          onClick={() => { signOut({ callbackUrl: '/login' }); closeMobile() }}
          className={cn(
            "flex items-center rounded-lg font-semibold text-[13px] transition-all cursor-pointer text-red-500 hover:bg-red-500/100/100/100/100/100/100/100/100/100/100/100/10 hover:text-red-400 group",
            isCollapsed ? "justify-center p-2.5 mx-1" : "p-2.5 px-3 gap-3"
          )}
        >
          <LogOut size={15} strokeWidth={1.8} className="shrink-0 text-red-400 group-hover:text-red-400" />
          {!isCollapsed && <span>Keluar</span>}
        </button>
      </nav>
    </aside>
  )
}

