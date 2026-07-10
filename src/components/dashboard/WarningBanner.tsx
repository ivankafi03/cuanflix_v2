"use client"

import React, { useState } from "react"
import { ShieldAlert, X } from "lucide-react"

interface Warning {
  id: string
  title: string
  message: string
  createdAt: Date | string
}

interface Props {
  initialWarnings: Warning[]
}

export function WarningBanner({ initialWarnings }: Props) {
  const [warnings, setWarnings] = useState(initialWarnings)

  const handleDismiss = async (id: string) => {
    try {
      const res = await fetch("/api/user/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      })
      if (res.ok) {
        setWarnings((prev) => prev.filter((w) => w.id !== id))
      }
    } catch (e) {
      console.error("Gagal menutup peringatan:", e)
    }
  }

  if (warnings.length === 0) return null

  return (
    <div className="flex flex-col gap-3 mb-6 animate-fade-in w-full select-none">
      {warnings.map((warning) => (
        <div 
          key={warning.id}
          className="relative overflow-hidden bg-gradient-to-r from-red-950/90 to-red-900/90 border border-red-500/30 rounded-lg p-4 text-white shadow-[0_8px_32px_rgba(239,68,68,0.15)] backdrop-blur-md flex gap-3.5 items-start"
        >
          {/* Glowing Red Background Decoration */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/100/100/100/100/100/100/10 rounded-full blur-2xl pointer-events-none" />

          <div className="p-2 bg-red-500/100/100/100/100/100/100/20 text-red-400 rounded-lg shrink-0">
            <ShieldAlert size={20} strokeWidth={2.2} />
          </div>

          <div className="flex-1 min-w-0 pr-8">
            <h4 className="text-xs font-black tracking-wide uppercase text-red-300 mb-0.5">
              {warning.title || "Peringatan Moderasi"}
            </h4>
            <p className="text-xs text-red-100 font-semibold leading-relaxed">
              {warning.message}
            </p>
          </div>

          <button
            onClick={() => handleDismiss(warning.id)}
            className="absolute top-3 right-3 w-7 h-7 rounded-full hover:bg-red-500/100/100/100/100/100/100/100/100/100/100/100/100/20 text-red-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
            title="Tutup Peringatan"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
