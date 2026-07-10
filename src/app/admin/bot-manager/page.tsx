"use client"

import { useState, useEffect, useCallback } from "react"
import toast from "react-hot-toast"
import {
  Bot, Power, Clock, Users, Trash2, RefreshCw, Loader2,
  ChevronLeft, ChevronRight, ToggleLeft, ToggleRight,
  UserPlus, ShieldCheck, Coins, Briefcase, Plus, Save
} from "lucide-react"

interface BotConfig {
  enabled: boolean
  intervalMin: number
  intervalMax: number
  eventRegister: boolean
  eventVip: boolean
  eventWithdraw: boolean
  eventTask: boolean
  customNames: string
  botCount: number
}

interface BotRow {
  id: string
  name: string
  botPersona: string | null
  xp: number
  level: { name: string } | null
  createdAt: string
}

export default function BotManagerPage() {
  const [config, setConfig] = useState<BotConfig | null>(null)
  const [loadingConfig, setLoadingConfig] = useState(true)
  const [savingConfig, setSavingConfig] = useState(false)

  const [bots, setBots] = useState<BotRow[]>([])
  const [loadingBots, setLoadingBots] = useState(true)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [generateCount, setGenerateCount] = useState("10")
  const [generating, setGenerating] = useState(false)
  const [deletingAll, setDeletingAll] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const loadConfig = useCallback(async () => {
    setLoadingConfig(true)
    try {
      const res = await fetch("/api/admin/bot-manager/config")
      const data = await res.json()
      setConfig(data)
    } catch {
      toast.error("Gagal memuat konfigurasi bot")
    } finally {
      setLoadingConfig(false)
    }
  }, [])

  const loadBots = useCallback(async () => {
    setLoadingBots(true)
    try {
      const res = await fetch(`/api/admin/bot-manager/bots?page=${page}`)
      const data = await res.json()
      setBots(data.bots || [])
      setPages(data.pages || 1)
      setTotal(data.total || 0)
    } catch {
      toast.error("Gagal memuat daftar bot")
    } finally {
      setLoadingBots(false)
    }
  }, [page])

  useEffect(() => { loadConfig() }, [loadConfig])
  useEffect(() => { loadBots() }, [loadBots])

  async function saveConfig() {
    if (!config) return
    setSavingConfig(true)
    try {
      const res = await fetch("/api/admin/bot-manager/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })
      if (res.ok) {
        toast.success("Konfigurasi bot berhasil disimpan")
      } else {
        toast.error("Gagal menyimpan konfigurasi")
      }
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan")
    } finally {
      setSavingConfig(false)
    }
  }

  async function generateBots() {
    const count = Math.max(1, Math.min(500, parseInt(generateCount) || 10))
    setGenerating(true)
    try {
      const res = await fetch("/api/admin/bot-manager/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count,
          customNames: config?.customNames || "",
        }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success(`${data.created} akun bot berhasil dibuat. Total: ${data.totalBots} bot`)
        setConfig(prev => prev ? { ...prev, botCount: data.totalBots } : prev)
        loadBots()
      } else {
        toast.error("Gagal membuat bot")
      }
    } catch {
      toast.error("Terjadi kesalahan")
    } finally {
      setGenerating(false)
    }
  }

  async function deleteAllBots() {
    if (!confirm("Yakin ingin menghapus semua akun bot? Tindakan ini tidak bisa dibatalkan.")) return
    setDeletingAll(true)
    try {
      const res = await fetch("/api/admin/bot-manager/bots", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deleteAll: true }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success(`${data.deleted} akun bot berhasil dihapus`)
        setConfig(prev => prev ? { ...prev, botCount: 0 } : prev)
        setBots([])
        setTotal(0)
        setSelectedIds(new Set())
      } else {
        toast.error("Gagal menghapus bot")
      }
    } catch {
      toast.error("Terjadi kesalahan")
    } finally {
      setDeletingAll(false)
    }
  }

  async function deleteSelected() {
    if (selectedIds.size === 0) return
    if (!confirm(`Hapus ${selectedIds.size} bot yang dipilih?`)) return
    try {
      const res = await fetch("/api/admin/bot-manager/bots", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success(`${data.deleted} bot dihapus`)
        setSelectedIds(new Set())
        setConfig(prev => prev ? { ...prev, botCount: Math.max(0, (prev.botCount || 0) - data.deleted) } : prev)
        loadBots()
      }
    } catch {
      toast.error("Terjadi kesalahan")
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (loadingConfig) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    )
  }

  if (!config) return null

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-24">

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-violet-500/100/100/100/100/100/10 flex items-center justify-center text-violet-500">
          <Bot size={20} />
        </div>
        <div>
          <h1 className="text-lg font-black text-slate-100 dark:text-white tracking-wide uppercase">
            Bot Manager
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            Kelola akun bot dan simulasi aktivitas platform untuk meningkatkan kepercayaan pengguna baru.
          </p>
        </div>
      </div>

      {/* Status Banner */}
      <div className={`flex items-center justify-between p-4 rounded-lg border ${
        config.enabled
          ? "bg-emerald-500/100/100/100/100/10 dark:bg-emerald-500/100/100/100/100/100/10 border-emerald-200 dark:border-emerald-500/20"
          : "bg-slate-900 dark:bg-slate-900/40 border-white/5 dark:border-slate-800"
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${config.enabled ? "bg-emerald-500/100/100/100/100/100 animate-pulse" : "bg-slate-400"}`} />
          <div>
            <p className={`text-sm font-black ${config.enabled ? "text-emerald-400 dark:text-emerald-400" : "text-slate-600 dark:text-slate-400"}`}>
              Simulasi Aktivitas {config.enabled ? "Aktif" : "Nonaktif"}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-500 font-semibold">
              {config.botCount} akun bot tersedia di database
            </p>
          </div>
        </div>
        <button
          onClick={() => setConfig(prev => prev ? { ...prev, enabled: !prev.enabled } : prev)}
          className="flex items-center gap-2 cursor-pointer"
        >
          {config.enabled
            ? <ToggleRight size={32} className="text-emerald-500" />
            : <ToggleLeft size={32} className="text-slate-400" />
          }
        </button>
      </div>

      {/* Config Panel */}
      <div className="bg-slate-900 dark:bg-slate-900/60 border border-white/5 dark:border-slate-800 rounded-lg p-4 space-y-5">
        <div className="flex items-center gap-2 border-b border-white/5 dark:border-slate-800 pb-4">
          <Clock size={16} className="text-slate-500" />
          <h2 className="text-sm font-black text-slate-100 dark:text-white uppercase tracking-wider">
            Pengaturan Interval Notifikasi
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest block mb-1.5">
              Jeda Minimum (detik)
            </label>
            <input
              type="number"
              min={10}
              value={config.intervalMin}
              onChange={e => setConfig(prev => prev ? { ...prev, intervalMin: parseInt(e.target.value) || 60 } : prev)}
              className="w-full bg-slate-900 dark:bg-slate-950 border border-white/5 dark:border-slate-800 rounded-lg px-3 py-2.5 text-sm font-bold text-slate-100 dark:text-white outline-none focus:border-violet-400 dark:focus:border-violet-500 transition-colors"
            />
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest block mb-1.5">
              Jeda Maksimum (detik)
            </label>
            <input
              type="number"
              min={20}
              value={config.intervalMax}
              onChange={e => setConfig(prev => prev ? { ...prev, intervalMax: parseInt(e.target.value) || 180 } : prev)}
              className="w-full bg-slate-900 dark:bg-slate-950 border border-white/5 dark:border-slate-800 rounded-lg px-3 py-2.5 text-sm font-bold text-slate-100 dark:text-white outline-none focus:border-violet-400 dark:focus:border-violet-500 transition-colors"
            />
          </div>
        </div>

        {/* Event Toggles */}
        <div className="border-t border-white/5 dark:border-slate-800 pt-4">
          <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3">
            Jenis Aktivitas yang Disimulasikan
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { key: "eventRegister", icon: UserPlus, label: "Pendaftaran Anggota Baru" },
              { key: "eventVip", icon: ShieldCheck, label: "Pembelian VIP Pass" },
              { key: "eventWithdraw", icon: Coins, label: "Penarikan Saldo Berhasil" },
              { key: "eventTask", icon: Briefcase, label: "Penyelesaian Tugas" },
            ].map(({ key, icon: Icon, label }) => {
              const isOn = config[key as keyof BotConfig] as boolean
              return (
                <button
                  key={key}
                  onClick={() => setConfig(prev => prev ? { ...prev, [key]: !isOn } : prev)}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-all text-left ${
                    isOn
                      ? "bg-violet-500/100/100/100/100/10 dark:bg-violet-500/100/100/100/100/100/10 border-violet-200 dark:border-violet-500/20"
                      : "bg-slate-900 dark:bg-slate-900 border-white/5 dark:border-slate-800"
                  }`}
                >
                  <Icon size={14} className={isOn ? "text-violet-500" : "text-slate-400"} />
                  <span className={`text-[11px] font-extrabold ${isOn ? "text-violet-400 dark:text-violet-400" : "text-slate-500 dark:text-slate-400"}`}>
                    {label}
                  </span>
                  <div className="ml-auto">
                    {isOn
                      ? <ToggleRight size={18} className="text-violet-500" />
                      : <ToggleLeft size={18} className="text-slate-400" />
                    }
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Custom names */}
        <div className="border-t border-white/5 dark:border-slate-800 pt-4">
          <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest block mb-1.5">
            Daftar Nama Kustom (opsional, pisah koma)
          </label>
          <textarea
            rows={3}
            value={config.customNames}
            placeholder="Contoh: Budi Santoso, Rini Wulandari, Agus Prasetya"
            onChange={e => setConfig(prev => prev ? { ...prev, customNames: e.target.value } : prev)}
            className="w-full bg-slate-900 dark:bg-slate-950 border border-white/5 dark:border-slate-800 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-100 dark:text-white outline-none focus:border-violet-400 dark:focus:border-violet-500 transition-colors resize-none"
          />
          <p className="text-[9px] text-slate-400 font-semibold mt-1">
            Jika diisi, nama kustom akan digunakan secara acak (40% probabilitas) saat generate bot baru.
          </p>
        </div>

        <button
          onClick={saveConfig}
          disabled={savingConfig}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-black uppercase tracking-wider transition-all disabled:opacity-60 cursor-pointer"
        >
          {savingConfig ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {savingConfig ? "Menyimpan..." : "Simpan Konfigurasi"}
        </button>
      </div>

      {/* Generator Panel */}
      <div className="bg-slate-900 dark:bg-slate-900/60 border border-white/5 dark:border-slate-800 rounded-lg p-4 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/5 dark:border-slate-800 pb-4">
          <Plus size={16} className="text-slate-500" />
          <h2 className="text-sm font-black text-slate-100 dark:text-white uppercase tracking-wider">
            Generator Akun Bot
          </h2>
          <span className="ml-auto text-[10px] font-black text-violet-500 bg-violet-500/100/100/100/100/10 dark:bg-violet-500/100/100/100/100/100/10 border border-violet-200 dark:border-violet-500/20 px-2 py-0.5 rounded-full">
            {total} bot aktif
          </span>
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest block mb-1.5">
              Jumlah Bot yang Dibuat
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={generateCount}
              onChange={e => setGenerateCount(e.target.value)}
              className="w-full bg-slate-900 dark:bg-slate-950 border border-white/5 dark:border-slate-800 rounded-lg px-3 py-2.5 text-sm font-bold text-slate-100 dark:text-white outline-none focus:border-violet-400 dark:focus:border-violet-500 transition-colors"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={generateBots}
              disabled={generating}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black uppercase tracking-wider transition-all disabled:opacity-60 cursor-pointer"
            >
              {generating ? <Loader2 size={14} className="animate-spin" /> : <Bot size={14} />}
              {generating ? "Membuat..." : "Buat Bot"}
            </button>
          </div>
        </div>

        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
          Bot akan dibuat dengan nama Indonesia acak dari bank 200+ nama yang sudah dikurasi. Maksimal 500 bot per generate. Akun bot tidak bisa login dan tidak terlihat di daftar member asli.
        </p>
      </div>

      {/* Bot List */}
      <div className="bg-slate-900 dark:bg-slate-900/60 border border-white/5 dark:border-slate-800 rounded-lg p-4 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/5 dark:border-slate-800 pb-4">
          <Users size={16} className="text-slate-500" />
          <h2 className="text-sm font-black text-slate-100 dark:text-white uppercase tracking-wider">
            Daftar Akun Bot
          </h2>
          <div className="ml-auto flex items-center gap-2">
            {selectedIds.size > 0 && (
              <button
                onClick={deleteSelected}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/100/100/100/100/10 dark:bg-red-500/100/100/100/100/100/10 border border-red-200 dark:border-red-500/20 text-red-400 dark:text-red-400 text-[10px] font-black uppercase cursor-pointer hover:bg-red-500/100/100/100/100/100/100/100/100/15 dark:hover:bg-red-500/100/100/100/100/100/100/100/100/100/100/20 transition-all"
              >
                <Trash2 size={11} /> Hapus ({selectedIds.size})
              </button>
            )}
            <button
              onClick={loadBots}
              disabled={loadingBots}
              className="p-1.5 rounded-lg border border-white/5 dark:border-slate-800 text-slate-500 hover:bg-slate-900 dark:hover:bg-slate-900 cursor-pointer transition-all"
            >
              <RefreshCw size={13} className={loadingBots ? "animate-spin" : ""} />
            </button>
            {total > 0 && (
              <button
                onClick={deleteAllBots}
                disabled={deletingAll}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-black uppercase cursor-pointer transition-all disabled:opacity-60"
              >
                {deletingAll ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />}
                Hapus Semua
              </button>
            )}
          </div>
        </div>

        {loadingBots ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
          </div>
        ) : bots.length === 0 ? (
          <p className="text-center py-10 text-[12px] text-slate-400 dark:text-slate-500 font-bold">
            Belum ada akun bot. Gunakan generator di atas untuk membuat bot baru.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/5 dark:border-slate-800">
                    <th className="text-left py-2 px-2 text-[9px] font-black text-slate-400 uppercase tracking-widest w-8">
                      <input
                        type="checkbox"
                        className="cursor-pointer"
                        checked={selectedIds.size === bots.length && bots.length > 0}
                        onChange={e => {
                          if (e.target.checked) {
                            setSelectedIds(new Set(bots.map(b => b.id)))
                          } else {
                            setSelectedIds(new Set())
                          }
                        }}
                      />
                    </th>
                    <th className="text-left py-2 px-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Nama</th>
                    <th className="text-left py-2 px-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Persona</th>
                    <th className="text-left py-2 px-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">XP</th>
                    <th className="text-left py-2 px-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Level</th>
                    <th className="text-left py-2 px-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Dibuat</th>
                  </tr>
                </thead>
                <tbody>
                  {bots.map(bot => (
                    <tr
                      key={bot.id}
                      className={`border-b border-white/5 dark:border-slate-900 hover:bg-slate-900 dark:hover:bg-slate-900/40 transition-colors ${selectedIds.has(bot.id) ? "bg-violet-500/100/100/100/100/10/50 dark:bg-violet-500/100/100/100/100/100/5" : ""}`}
                    >
                      <td className="py-2.5 px-2">
                        <input
                          type="checkbox"
                          className="cursor-pointer"
                          checked={selectedIds.has(bot.id)}
                          onChange={() => toggleSelect(bot.id)}
                        />
                      </td>
                      <td className="py-2.5 px-2 font-bold text-slate-100 dark:text-slate-100">{bot.name}</td>
                      <td className="py-2.5 px-2 font-mono text-[10px] text-slate-500 dark:text-slate-400">{bot.botPersona || "-"}</td>
                      <td className="py-2.5 px-2 font-bold text-emerald-400 dark:text-emerald-400">{bot.xp.toLocaleString()}</td>
                      <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300 font-semibold">{bot.level?.name || "-"}</td>
                      <td className="py-2.5 px-2 text-slate-400 dark:text-slate-500 font-semibold">
                        {new Date(bot.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-[10px] text-slate-400 font-semibold">{total} bot total</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="p-1.5 rounded-lg border border-white/5 dark:border-slate-800 text-slate-500 hover:bg-slate-900 dark:hover:bg-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-[10px] font-black text-slate-600 dark:text-slate-300">{page} / {pages}</span>
                  <button
                    onClick={() => setPage(p => Math.min(pages, p + 1))}
                    disabled={page >= pages}
                    className="p-1.5 rounded-lg border border-white/5 dark:border-slate-800 text-slate-500 hover:bg-slate-900 dark:hover:bg-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
