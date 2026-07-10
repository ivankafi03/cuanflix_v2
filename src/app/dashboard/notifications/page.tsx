"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { formatDateTime } from "@/lib/utils"
import { 
  Bell, 
  CreditCard, 
  Download, 
  CheckCircle2, 
  XCircle, 
  TrendingUp, 
  Award, 
  Target, 
  Inbox, 
  FileText, 
  Check 
} from "lucide-react"

export default function NotificationsPage() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNotifications()
  }, [])

  async function loadNotifications() {
    setLoading(true)
    try {
      const res = await fetch("/api/user/notifications")
      const data = await res.json()
      if (Array.isArray(data)) {
        setNotifications(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function markAllAsRead() {
    try {
      const res = await fetch("/api/user/notifications", { method: "PATCH" })
      if (res.ok) {
        setNotifications(notifications.map((n) => ({ ...n, isRead: true })))
        toast.success("Semua notifikasi ditandai dibaca!")
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleNotificationClick(n: any) {
    if (!n.isRead) {
      try {
        await fetch("/api/user/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: n.id }),
        })
        setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, isRead: true } : item))
      } catch (e) {
        console.error(e)
      }
    }

    const target = n.redirectUrl || "/dashboard"
    router.push(target)
    router.refresh()
  }

  function getNotificationIcon(type: string) {
    const icons: Record<string, React.ComponentType<any>> = {
      topup: CreditCard,
      withdraw: Download,
      task_approved: CheckCircle2,
      task_rejected: XCircle,
      level_up: TrendingUp,
      achievement: Award,
      mission_completed: Target,
      submission_received: Inbox,
      task_created: FileText,
    }
    const IconComponent = icons[type] || Bell
    return <IconComponent size={20} />
  }

  return (
    <div className="bg-slate-900 min-h-screen p-2 rounded-lg">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 select-none">
        <div>
          <h1 className="text-lg font-extrabold text-slate-200 tracking-tight flex items-center gap-2">
            <Bell size={24} className="text-slate-200" />
            <span>Notifikasi</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">Aktivitas terbaru dan pemberitahuan sistem Anda.</p>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button 
            onClick={markAllAsRead} 
            className="inline-flex items-center gap-1 px-3 py-2 border border-emerald-500/15 rounded-lg text-xs font-bold text-slate-400 hover:text-slate-200 hover:bg-slate-900 bg-slate-900 transition-colors cursor-pointer shadow-sm select-none"
          >
            <Check size={14} />
            <span>Tandai Semua Dibaca</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3 select-none">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-20 rounded-lg bg-slate-900/40"></div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-12 text-center select-none shadow-sm max-w-md mx-auto">
          <div className="text-slate-400 flex justify-center mb-4">
            <Bell size={48} />
          </div>
          <h3 className="text-base font-bold text-slate-200 mb-1">Tidak ada notifikasi</h3>
          <p className="text-sm text-slate-400">Semua bersih! Anda tidak memiliki notifikasi baru.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => handleNotificationClick(n)}
              className={`border rounded-lg p-4 flex gap-4 items-center shadow-sm hover:shadow-lg hover:shadow-md select-none transition-all cursor-pointer hover:-translate-y-0.5 ${
                n.isRead 
                  ? "bg-slate-900 border-emerald-500/15" 
                  : "bg-emerald-500/100/100/100/100/100/10/15 border-emerald-200/50"
              }`}
            >
              <div
                className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                  n.isRead 
                    ? "bg-slate-900 text-slate-400" 
                    : "bg-slate-900 text-[#059669]"
                }`}
              >
                {getNotificationIcon(n.type)}
              </div>

              <div className="flex-1 min-w-0">
                <p className={`text-xs text-slate-200 truncate ${n.isRead ? "font-semibold" : "font-black"}`}>
                  {n.title}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">{n.message}</p>
                <p className="text-[10px] text-[#9ca3af] mt-2 font-medium">{formatDateTime(n.createdAt)}</p>
              </div>

              {!n.isRead && (
                <div className="w-2.5 h-2.5 bg-red-500/100/100/100/100/100/100 rounded-full shrink-0 self-center" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
