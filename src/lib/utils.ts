import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | string | any): string {
  const num = typeof amount === "string" ? parseFloat(amount) : Number(amount)
  const usdAmount = num / 1000
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(usdAmount)
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date))
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date))
}

export function generateReferralCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let code = "CF"
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

export function getTaskCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    FOLLOW_INSTAGRAM: "Sosial Media",
    FOLLOW_TIKTOK: "Sosial Media",
    SUBSCRIBE_YOUTUBE: "Menonton Video",
    LIKE_POST: "Sosial Media",
    SHARE_LINK: "Artikel & Blog",
    JOIN_TELEGRAM: "Grup & Komunitas",
    JOIN_WHATSAPP: "Grup & Komunitas",
    INSTALL_APP: "Unduh Aplikasi",
    VISIT_WEBSITE: "Artikel & Blog",
    SURVEY: "Survei & Riset",
    WATCH_VIDEO: "Menonton Video",
  }
  return labels[category] || category
}

export function getTaskCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    FOLLOW_INSTAGRAM:  "IG",
    FOLLOW_TIKTOK:     "TT",
    SUBSCRIBE_YOUTUBE: "YT",
    LIKE_POST:         "LIKE",
    SHARE_LINK:        "BLOG",
    JOIN_TELEGRAM:     "TG",
    JOIN_WHATSAPP:     "WA",
    INSTALL_APP:       "APP",
    VISIT_WEBSITE:     "WEB",
    SURVEY:            "SURVEY",
    WATCH_VIDEO:       "VID",
  }
  return icons[category] || "TASK"
}

export function getWorkerRepLabel(rep: string): string {
  const labels: Record<string, string> = {
    NEWBIE: "Pemula",
    ACTIVE: "Aktif",
    PROFESSIONAL: "Profesional",
    MASTER: "Master",
  }
  return labels[rep] || rep
}

export function getAdvertiserRepLabel(rep: string): string {
  const labels: Record<string, string> = {
    EXCELLENT: "Sangat Baik",
    GOOD: "Baik",
    NORMAL: "Normal",
    RISKY: "Berisiko",
  }
  return labels[rep] || rep
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: "text-yellow-600",
    PENDING_REVIEW: "text-yellow-600",
    APPROVED: "text-green-600",
    ACTIVE: "text-green-600",
    COMPLETED: "text-blue-600",
    REJECTED: "text-red-600",
    CANCELLED: "text-gray-600",
    PROCESSING: "text-purple-600",
    DRAFT: "text-gray-600",
    APPEALING: "text-orange-600",
  }
  return colors[status] || "text-gray-600"
}

export function timeAgo(date: Date | string): string {
  const now = new Date()
  const past = new Date(date)
  const diffMs = now.getTime() - past.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return "Baru saja"
  if (diffMins < 60) return `${diffMins} menit lalu`
  if (diffHours < 24) return `${diffHours} jam lalu`
  if (diffDays < 30) return `${diffDays} hari lalu`
  return formatDate(date)
}
