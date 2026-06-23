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
    <div className="bg-white min-h-screen p-2 rounded-3xl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 select-none">
        <div>
          <h1 className="text-lg font-extrabold text-[#0f172a] tracking-tight flex items-center gap-2">
            <Bell size={24} className="text-[#0f172a]" />
            <span>Notifikasi</span>
          </h1>
          <p className="text-sm text-[#6b7280] mt-1">Aktivitas terbaru dan pemberitahuan sistem Anda.</p>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button 
            onClick={markAllAsRead} 
            className="inline-flex items-center gap-1 px-3 py-2 border border-emerald-100/40 rounded-xl text-xs font-bold text-[#6b7280] hover:text-[#0f172a] hover:bg-[#f8fafc] bg-white transition-colors cursor-pointer shadow-sm select-none"
          >
            <Check size={14} />
            <span>Tandai Semua Dibaca</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3 select-none">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-20 rounded-2xl bg-[#f8fafc]/40"></div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white border border-emerald-100/40 rounded-2xl p-12 text-center select-none shadow-sm max-w-md mx-auto">
          <div className="text-[#6b7280] flex justify-center mb-4">
            <Bell size={48} />
          </div>
          <h3 className="text-base font-bold text-[#0f172a] mb-1">Tidak ada notifikasi</h3>
          <p className="text-sm text-[#6b7280]">Semua bersih! Anda tidak memiliki notifikasi baru.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => handleNotificationClick(n)}
              className={`border rounded-2xl p-4 flex gap-4 items-center shadow-sm hover:shadow-lg hover:shadow-md select-none transition-all cursor-pointer hover:-translate-y-0.5 ${
                n.isRead 
                  ? "bg-white border-emerald-100/40" 
                  : "bg-emerald-50/15 border-emerald-200/50"
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  n.isRead 
                    ? "bg-[#f8fafc] text-[#6b7280]" 
                    : "bg-[#e2e8f0] text-[#059669]"
                }`}
              >
                {getNotificationIcon(n.type)}
              </div>

              <div className="flex-1 min-w-0">
                <p className={`text-xs text-[#0f172a] truncate ${n.isRead ? "font-semibold" : "font-black"}`}>
                  {n.title}
                </p>
                <p className="text-[11px] text-[#6b7280] mt-0.5 leading-normal">{n.message}</p>
                <p className="text-[10px] text-[#9ca3af] mt-2 font-medium">{formatDateTime(n.createdAt)}</p>
              </div>

              {!n.isRead && (
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full shrink-0 self-center" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
