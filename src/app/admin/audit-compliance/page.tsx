"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { 
  ShieldAlert, RefreshCw, Search, Calendar, 
  Mail, User, Key, Globe, Laptop, AlertTriangle 
} from "lucide-react"

interface FraudLog {
  id: string
  email: string
  name: string | null
  referralCode: string | null
  ip: string | null
  userAgent: string | null
  deviceId: string | null
  deviceFingerprint: string | null
  reason: string
  createdAt: string
}

export default function AdminAntiFraudPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [logs, setLogs] = useState<FraudLog[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (status === "unauthenticated" || (session && session.user.role !== "ADMIN")) {
      router.push("/dashboard")
      return
    }

    if (status === "authenticated") {
      fetchLogs()
    }
  }, [status, session, router])

  async function fetchLogs() {
    try {
      setLoading(true)
      const res = await fetch("/api/admin/audit-compliance/logs")
      if (!res.ok) throw new Error("Gagal memuat log")
      const data = await res.json()
      setLogs(data)
    } catch (err) {
      console.error(err)
      toast.error("Gagal memuat log pencegahan fraud")
    } finally {
      setLoading(false)
    }
  }

  const filteredLogs = logs.filter(log => 
    log.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.name && log.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    log.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.referralCode && log.referralCode.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const getReasonLabel = (reason: string) => {
    switch(reason) {
      case "SAME_DEVICE_ID":
        return { text: "Device ID Identik", color: "bg-red-500/100/100/100/100/10 text-red-400 border-red-500/20" }
      case "SAME_FINGERPRINT":
        return { text: "Sidik Jari Browser Identik", color: "bg-orange-50 text-orange-600 border-orange-100" }
      case "SHARED_IP_BLOCKED":
        return { text: "Pendaftaran Multi-Akun IP", color: "bg-amber-500/100/100/100/100/10 text-amber-400 border-amber-500/20" }
      default:
        return { text: reason, color: "bg-slate-900 text-slate-600 border-white/5" }
    }
  }

  if (loading || status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <RefreshCw size={28} className="text-emerald-400 animate-spin" />
        <p className="text-sm font-semibold text-emerald-200">Memuat log anti-fraud...</p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-5xl mx-auto pb-20 animate-fade-in select-none" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');`}</style>
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <ShieldAlert size={24} className="text-red-500 animate-pulse" />
            Anti-Fraud Log Monitor
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Pantau semua aktivitas registrasi mencurigakan / self-referral yang berhasil diblokir sistem.
          </p>
        </div>
        <button 
          onClick={fetchLogs}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-900 text-slate-600 border border-white/5 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95"
        >
          <RefreshCw size={12} />
          Refresh Log
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-red-500/100/100/100/100/10 flex items-center justify-center text-red-500">
            <ShieldAlert size={20} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Total Diblokir</p>
            <p className="text-lg font-black text-slate-200">{logs.length}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center text-orange-500">
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Fingerprint Match</p>
            <p className="text-lg font-black text-slate-200">
              {logs.filter(l => l.reason === "SAME_FINGERPRINT").length}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-blue-500/100/100/100/100/10 flex items-center justify-center text-blue-500">
            <Laptop size={20} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Device ID Match</p>
            <p className="text-lg font-black text-slate-200">
              {logs.filter(l => l.reason === "SAME_DEVICE_ID").length}
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative w-full md:flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text"
            placeholder="Cari berdasarkan email, nama, kode referral atau alasan..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-white/5 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-slate-900 transition-all text-slate-200"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900 border border-white/5 rounded-lg shadow-sm overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <ShieldAlert size={40} className="text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-300">Tidak ada log kecurangan</p>
            <p className="text-xs text-slate-400 font-semibold mt-1">
              {searchTerm ? "Silakan coba kata kunci lain." : "Belum ada percobaan pendaftaran ganda yang terdeteksi."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/80 border-b border-white/5">
                  <th className="px-5 py-3 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Waktu</th>
                  <th className="px-5 py-3 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Pengguna</th>
                  <th className="px-5 py-3 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Kode Ref</th>
                  <th className="px-5 py-3 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Pemicu Blokir</th>
                  <th className="px-5 py-3 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Perangkat & IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredLogs.map((log) => {
                  const badge = getReasonLabel(log.reason)
                  return (
                    <tr key={log.id} className="hover:bg-slate-900/45 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                          <Calendar size={12} className="text-slate-400" />
                          {new Date(log.createdAt).toLocaleString("id-ID", {
                            day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
                          })}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-xs font-black text-slate-200">{log.name || "Anonim"}</span>
                          <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 mt-0.5">
                            <Mail size={10} />
                            {log.email}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-700 rounded-md text-slate-300 border border-white/5 flex items-center gap-1 w-max">
                          <Key size={10} className="text-slate-400" />
                          {log.referralCode || "-"}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${badge.color}`}>
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                            <Globe size={10} className="text-slate-400" />
                            {log.ip || "Unknown"}
                          </span>
                          <span 
                            className="text-[9px] font-semibold text-slate-400 truncate max-w-[200px]"
                            title={log.userAgent || ""}
                          >
                            {log.userAgent || "Unknown Browser"}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
