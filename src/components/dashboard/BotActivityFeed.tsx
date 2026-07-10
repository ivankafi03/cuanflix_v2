"use client"

import { useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { ArrowDownToLine, ShieldCheck, UserCheck, Briefcase } from "lucide-react"

type ActivityType = "REGISTER" | "VIP_BUY" | "WITHDRAW" | "TASK_DONE"

interface Activity {
  type: ActivityType
  message: string
  displayName: string
  amount?: number | null
}

const TYPE_CONFIG: Record<ActivityType, { icon: React.ElementType; color: string; label: string }> = {
  REGISTER: {
    icon: UserCheck,
    color: "text-emerald-500",
    label: "Anggota Baru",
  },
  VIP_BUY: {
    icon: ShieldCheck,
    color: "text-violet-500",
    label: "VIP Pass",
  },
  WITHDRAW: {
    icon: ArrowDownToLine,
    color: "text-amber-500",
    label: "Penarikan",
  },
  TASK_DONE: {
    icon: Briefcase,
    color: "text-sky-500",
    label: "Tugas Selesai",
  },
}

let globalIntervalMin = 60
let globalIntervalMax = 180
let configFetched = false

async function fetchBotConfig() {
  if (configFetched) return
  try {
    const res = await fetch("/api/user/bot-activity")
    // We actually fetch the config separately to get intervals
    // Use a dedicated lightweight endpoint approach - just rely on the activity endpoint
    configFetched = true
  } catch {
    // silent
  }
}

export default function BotActivityFeed() {
  const { data: session } = useSession()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const configRef = useRef({ min: 60, max: 180 })

  const scheduleNext = (activity: Activity | null) => {
    const delay = (configRef.current.min + Math.random() * (configRef.current.max - configRef.current.min)) * 1000

    timerRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/user/bot-activity")
        const data = await res.json()

        if (data?.intervalMin) configRef.current.min = data.intervalMin
        if (data?.intervalMax) configRef.current.max = data.intervalMax

        if (data?.activity) {
          showActivityToast(data.activity as Activity)
        }
      } catch {
        // silent
      }
      scheduleNext(null)
    }, delay)
  }

  function showActivityToast(activity: Activity) {
    const typeConf = TYPE_CONFIG[activity.type]
    const Icon = typeConf?.icon

    toast.custom(
      (t) => (
        <div
          className={`flex items-start gap-3 bg-slate-900 dark:bg-slate-900 border border-white/5 dark:border-slate-800 rounded-lg shadow-xl shadow-black/5 dark:shadow-black/20 p-3.5 pr-4 max-w-[300px] transition-all duration-300 ${
            t.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          {Icon && (
            <div className={`w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-900 flex items-center justify-center shrink-0 ${typeConf.color}`}>
              <Icon size={16} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-0.5">
              {typeConf?.label || "Aktivitas"}
            </p>
            <p className="text-[11px] font-semibold text-slate-300 dark:text-slate-200 leading-snug">
              {activity.message}
            </p>
          </div>
        </div>
      ),
      {
        duration: 6000,
        position: "bottom-right",
      }
    )
  }

  useEffect(() => {
    if (!session) return

    // Start the cycle with an initial random delay
    const initialDelay = (30 + Math.random() * 60) * 1000
    timerRef.current = setTimeout(() => {
      fetch("/api/user/bot-activity")
        .then(r => r.json())
        .then(data => {
          if (data?.intervalMin) configRef.current.min = data.intervalMin
          if (data?.intervalMax) configRef.current.max = data.intervalMax
          if (data?.activity) showActivityToast(data.activity as Activity)
          scheduleNext(null)
        })
        .catch(() => scheduleNext(null))
    }, initialDelay)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  return null
}
