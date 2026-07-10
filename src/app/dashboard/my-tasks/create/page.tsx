"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import toast from "react-hot-toast"
import { useSession } from "next-auth/react"
import { formatCurrency } from "@/lib/utils"
import { 
  ArrowLeft, Wallet, AlertCircle, Camera, Tv, 
  MessageCircle, Globe, AppWindow, ClipboardList, PlayCircle,
  FileText, DollarSign, Users, Calendar, CheckCircle2, ExternalLink,
  ThumbsUp, UploadCloud
} from "lucide-react"

const CATEGORIES = [
  { value: "FOLLOW_INSTAGRAM", label: "Follow Instagram", icon: Camera, color: "from-emerald-500 to-teal-600", desc: "Dapatkan pengikut organik untuk akun Instagram bisnis Anda." },
  { value: "FOLLOW_TIKTOK", label: "Follow TikTok", icon: PlayCircle, color: "from-emerald-500 to-teal-600", desc: "Tingkatkan popularitas akun TikTok dengan followers riil." },
  { value: "SUBSCRIBE_YOUTUBE", label: "Subscribe YouTube", icon: Tv, color: "from-emerald-500 to-teal-600", desc: "Tambah basis pelanggan channel YouTube Anda dengan aman." },
  { value: "LIKE_POST", label: "Like Post", icon: ThumbsUp, color: "from-emerald-500 to-teal-600", desc: "Tingkatkan interaksi postingan sosial media pilihan Anda." },
  { value: "SHARE_LINK", label: "Share Link", icon: ExternalLink, color: "from-emerald-500 to-teal-600", desc: "Sebarkan link tautan promosi Anda ke khalayak luas." },
  { value: "JOIN_TELEGRAM", label: "Join Telegram", icon: MessageCircle, color: "from-emerald-500 to-teal-600", desc: "Besarkan komunitas grup atau channel Telegram Anda." },
  { value: "JOIN_WHATSAPP", label: "Join WhatsApp", icon: MessageCircle, color: "from-emerald-500 to-teal-600", desc: "Ajak member baru bergabung ke grup WhatsApp Anda." },
  { value: "INSTALL_APP", label: "Install Aplikasi", icon: AppWindow, color: "from-emerald-500 to-teal-600", desc: "Dapatkan unduhan baru untuk aplikasi Android atau iOS." },
  { value: "VISIT_WEBSITE", label: "Kunjungi Website", icon: Globe, color: "from-emerald-500 to-teal-600", desc: "Tingkatkan trafik dan kunjungan halaman situs web Anda." },
  { value: "SURVEY", label: "Survey", icon: ClipboardList, color: "from-emerald-500 to-teal-600", desc: "Dapatkan umpan balik & data kuesioner dari audiens nyata." },
  { value: "WATCH_VIDEO", label: "Tonton Video", icon: PlayCircle, color: "from-emerald-500 to-teal-600", desc: "Tingkatkan view durasi tonton video promosi Anda." },
  { value: "OTHER", label: "Kategori Lainnya", icon: AppWindow, color: "from-emerald-500 to-teal-600", desc: "Buat kategori promosi Anda sendiri." },
]

export default function CreateTaskPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [isCategoryOpen, setIsCategoryOpen] = useState(false)
  const [balance, setBalance] = useState(0)

  const [form, setForm] = useState({
    title: "",
    category: "FOLLOW_INSTAGRAM",
    customCategory: "",
    targetUrl: "",
    instructions: "",
    totalSlots: 100,
    pricePerWorker: 0.5,
    deadline: "",
    imageUrl: "",
  })

  // Load user balance
  useEffect(() => {
    fetch("/api/user")
      .then((r) => r.json())
      .then((data) => {
        if (data.balance !== undefined) {
          setBalance(Number(data.balance))
        }
      })
      .catch(() => {})
  }, [])

  const isAdmin = session?.user?.role === "ADMIN"

  // Auto-calculated budget values
  const baseBudget = form.totalSlots * Math.round(form.pricePerWorker * 1000)
  const platformFee = baseBudget * 0.1 // 10% Platform Fee
  const totalDeducted = baseBudget + platformFee
  
  // Admin has infinite balance bypass
  const hasEnoughBalance = isAdmin || balance >= totalDeducted

  const currentCategory = CATEGORIES.find(c => c.value === form.category) || CATEGORIES[0]

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 2MB")
      return
    }

    setUploading(true)
    const formData = new FormData()
    formData.append("file", file)

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()

      if (res.ok) {
        setForm(prev => ({ ...prev, imageUrl: data.url }))
        toast.success("Gambar berhasil diunggah!")
      } else {
        toast.error(data.message || "Gagal mengunggah gambar")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan jaringan")
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const finalCategory = form.category === "OTHER" ? form.customCategory.trim() : form.category;
    if (form.category === "OTHER" && !finalCategory) {
      toast.error("Harap isi nama kategori custom Anda!");
      return
    }

    if (!form.title || !form.targetUrl || !form.instructions || !form.deadline) {
      toast.error("Harap isi semua field yang wajib!")
      return
    }

    if (form.totalSlots < 1) {
      toast.error("Total slot minimal 1!")
      return
    }

    if (form.pricePerWorker < 0.1) {
      toast.error("Bayaran minimal $0.10 per worker!")
      return
    }

    if (!hasEnoughBalance) {
      toast.error("Saldo Anda tidak cukup. Harap top up terlebih dahulu!")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          category: finalCategory,
          totalSlots: Number(form.totalSlots),
          pricePerWorker: Math.round(Number(form.pricePerWorker) * 1000),
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal membuat tugas")
      } else {
        toast.success("Tugas berhasil dibuat! Menunggu review admin.")
        router.push("/dashboard/my-tasks")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full pb-28 lg:pb-16 px-1">
      {/* ── TOP HEADER SECTION ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-8 gap-4 select-none">
        <div className="w-full md:w-auto">
          <Link 
            href="/dashboard/my-tasks" 
            className="text-xs font-bold text-emerald-400/80 hover:text-emerald-300 transition-all inline-flex items-center gap-1.5 no-underline mb-2 group"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>Kembali ke Tugas Saya</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-white -tracking-[0.5px] flex items-center gap-2">
            Pasang Promosi Baru
          </h1>
          <p className="text-slate-400 text-xs mt-1 leading-relaxed">Buat tugas promosi sosial media untuk dikerjakan ribuan worker aktif</p>
        </div>

        {/* Balance Card */}
        <div className="w-full md:w-auto bg-gradient-to-r from-emerald-50 via-teal-50/30 to-white border border-emerald-500/20/60 rounded-lg px-4 py-3 md:px-5 md:py-3 shadow-sm flex items-center gap-3 justify-between md:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Wallet size={18} />
            </div>
            <div>
              <p className="text-[#64748b] text-[9px] font-extrabold uppercase tracking-wider">
                {isAdmin ? "Hak Akses Admin" : "Saldo Utama Anda"}
              </p>
              <p className="text-sm md:text-base font-black text-[#059669] tracking-tight">
                {isAdmin ? "Tanpa Batas (Bebas)" : formatCurrency(balance)}
              </p>
            </div>
          </div>
          {!isAdmin && balance < totalDeducted && (
            <Link href="/dashboard/topup" className="text-xs font-black text-emerald-400 bg-emerald-500/100/100/100/100/100/15/60 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/15 px-3 py-1.5 rounded-lg transition-all md:hidden">
              Isi Saldo
            </Link>
          )}
        </div>
      </div>

      {/* ── MAIN CONTENT GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 lg:gap-4 items-start">
        
        {/* Form Column */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg sm:rounded-lg p-4 sm:p-4 md:p-4 shadow-sm flex flex-col gap-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            
            {/* Input Judul */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5 select-none" htmlFor="title">
                <FileText size={14} className="text-emerald-400" />
                Judul Tugas Promosi <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Contoh: Follow IG @cuanflix.v2 & like 3 post terbaru"
                className="w-full px-4 h-12 bg-slate-900/60 border border-white/5 hover:border-emerald-300 focus:border-emerald-600 focus:bg-slate-900 rounded-lg focus:outline-none transition-all font-semibold text-white text-sm"
                required
              />
            </div>

            {/* Input Kategori Tugas (Custom Dropdown) */}
            <div className="flex flex-col gap-2 relative z-55">
              <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5 select-none">
                <AppWindow size={14} className="text-emerald-400" />
                Kategori Tugas <span className="text-rose-500">*</span>
              </label>
              
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                  className={`w-full px-4 pr-10 h-12 flex items-center justify-between bg-slate-900/60 border ${isCategoryOpen ? 'border-emerald-500 ring-4 ring-emerald-500/10 bg-slate-900' : 'border-white/5 hover:border-emerald-300'} focus:outline-none rounded-lg transition-all font-semibold text-white text-sm cursor-pointer`}
                >
                  <span className="truncate">{currentCategory.label}</span>
                  <div className={`text-emerald-400 transition-transform duration-300 ${isCategoryOpen ? 'rotate-180' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </button>
                
                {/* Dropdown Menu Overlay */}
                {isCategoryOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setIsCategoryOpen(false)}
                    />
                    <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-white/5 rounded-lg shadow-[0_12px_40px_rgba(16,185,129,0.15)] z-50 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200">
                      <div className="max-h-[280px] overflow-y-auto p-1.5 flex flex-col gap-1">
                        {CATEGORIES.map(cat => {
                          const IconComp = cat.icon
                          const isSelected = form.category === cat.value
                          return (
                            <button
                              key={cat.value}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, category: cat.value })
                                setIsCategoryOpen(false)
                              }}
                              className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-lg transition-all text-left group ${
                                isSelected 
                                  ? 'bg-emerald-500/100/100/100/100/100/10/80 text-white font-bold ring-1 ring-emerald-500/20' 
                                  : 'hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/40 text-slate-300 font-semibold hover:text-emerald-200'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors mt-0.5 ${isSelected ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-700 text-slate-400 group-hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/15 group-hover:text-emerald-400'}`}>
                                <IconComp size={15} />
                              </div>
                              <div className="flex flex-col min-w-0 flex-1">
                                <span className="text-xs font-bold tracking-tight text-white">{cat.label}</span>
                                <span className="text-[10px] font-medium text-slate-500 mt-0.5 leading-tight pr-2 break-words">{cat.desc}</span>
                              </div>
                              {isSelected && (
                                <div className="ml-auto text-emerald-400 shrink-0 self-center">
                                  <CheckCircle2 size={16} className="stroke-[3]" />
                                </div>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
              
              {/* Custom Category Input */}
              {form.category === "OTHER" && (
                <div className="mt-2 p-4 bg-emerald-500/100/100/100/100/100/10/50 rounded-lg border border-emerald-200 animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="text-xs font-bold text-white mb-2 block" htmlFor="customCategory">
                    Nama Kategori Custom <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="customCategory"
                    value={form.customCategory}
                    onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                    placeholder="Contoh: Download Ebook"
                    className="w-full px-4 h-12 bg-slate-900 border border-emerald-300 focus:border-emerald-600 rounded-lg focus:outline-none transition-all font-semibold text-white text-sm shadow-sm"
                    required
                  />
                </div>
              )}
            </div>

            {/* URL Target & Deadline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Input URL Target */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5 select-none" htmlFor="targetUrl">
                  <ExternalLink size={14} className="text-emerald-400" />
                  Link URL Target <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  id="targetUrl"
                  value={form.targetUrl}
                  onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                  placeholder="Contoh: https://instagram.com/cuanflix.v2"
                  className="w-full px-4 h-12 bg-slate-900/60 border border-white/5 hover:border-emerald-300 focus:border-emerald-600 focus:bg-slate-900 rounded-lg focus:outline-none transition-all font-semibold text-white text-sm"
                  required
                />
              </div>

              {/* Input Batas Waktu */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5 select-none" htmlFor="deadline">
                  <Calendar size={14} className="text-emerald-400" />
                  Batas Waktu (Deadline) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  id="deadline"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  className="w-full px-4 h-12 bg-slate-900/60 border border-white/5 hover:border-emerald-300 focus:border-emerald-600 focus:bg-slate-900 rounded-lg text-sm font-bold text-white focus:outline-none transition-all cursor-pointer"
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>
            </div>

            {/* Foto Promosi */}
            <div className="flex flex-col gap-2 select-none">
              <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5">
                <Camera size={14} className="text-emerald-400" />
                Foto Promosi / Bukti (Opsional)
              </label>
              
              {form.imageUrl ? (
                <div className="relative w-full h-40 bg-slate-900 rounded-lg overflow-hidden border border-white/5 group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <button type="button" onClick={() => setForm(prev => ({ ...prev, imageUrl: "" }))} className="px-4 py-2 bg-rose-500 text-white rounded-lg text-xs font-bold hover:bg-rose-600 transition-colors">
                      Hapus Foto
                    </button>
                  </div>
                </div>
              ) : (
                <label className="w-full h-32 bg-slate-900/60 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/30 border-2 border-dashed border-white/5 hover:border-emerald-400 rounded-lg flex flex-col items-center justify-center gap-2 transition-all cursor-pointer">
                  {uploading ? (
                    <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-full bg-emerald-500/100/100/100/100/100/15/50 flex items-center justify-center text-emerald-400 mb-1">
                        <UploadCloud size={18} />
                      </div>
                      <div className="text-center px-4">
                        <p className="text-xs font-bold text-white">Klik untuk unggah foto</p>
                        <p className="text-[10px] text-slate-500 font-semibold mt-1 uppercase tracking-wider">Maks. 2MB (JPG/PNG)</p>
                      </div>
                    </>
                  )}
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                </label>
              )}
            </div>

            {/* Input Instruksi Detail */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5 select-none" htmlFor="instructions">
                <ClipboardList size={14} className="text-emerald-400" />
                Langkah Instruksi Detail untuk Worker <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="instructions"
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                placeholder="Tulis instruksi langkah demi langkah secara jelas.&#10;Contoh:&#10;1. Klik link target tugas&#10;2. Follow akun IG tersebut&#10;3. Like 3 foto terbaru&#10;4. Kirim bukti screenshot profil yang sudah follow & like!"
                className="w-full px-4 py-3.5 bg-slate-900/60 border border-white/5 hover:border-emerald-300 focus:border-emerald-600 focus:bg-slate-900 rounded-lg focus:outline-none transition-all resize-none font-medium text-white text-sm"
                rows={5}
                required
              />
            </div>

            {/* Jumlah Slot & Bayaran */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 select-none">
              
              {/* Total Slot */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5" htmlFor="totalSlots">
                  <Users size={14} className="text-emerald-400" />
                  Kuota Slot Pekerja (Worker)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    id="totalSlots"
                    value={form.totalSlots}
                    onChange={(e) => setForm({ ...form, totalSlots: Math.max(1, parseInt(e.target.value) || 0) })}
                    className="w-full pl-4 pr-16 h-12 bg-slate-900/60 border border-white/5 hover:border-emerald-300 focus:border-emerald-600 focus:bg-slate-900 rounded-lg text-sm font-black text-white focus:outline-none transition-all"
                    min={1}
                    required
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 font-extrabold text-[10px]">Worker</span>
                </div>
              </div>

              {/* Bayaran per Worker */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-white uppercase tracking-wider pl-1 flex items-center gap-1.5" htmlFor="pricePerWorker">
                  <DollarSign size={14} className="text-emerald-400" />
                  Bayaran per Pekerja
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300 font-black text-sm">$</span>
                  <input
                    type="number"
                    id="pricePerWorker"
                    value={form.pricePerWorker}
                    onChange={(e) => setForm({ ...form, pricePerWorker: Math.max(0.1, parseFloat(e.target.value) || 0) })}
                    className="w-full pl-10 pr-4 h-12 bg-slate-900/60 border border-white/5 hover:border-emerald-300 focus:border-emerald-600 focus:bg-slate-900 rounded-lg text-sm font-black text-white focus:outline-none transition-all"
                    min={0.1}
                    step={0.01}
                    required
                  />
                </div>
              </div>
            </div>

          </form>
        </div>

        {/* ── PRICING SUMMARY & LIVE PREVIEW ── */}
        <div className="flex flex-col gap-4">
          
          {/* Card Rincian Biaya */}
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg sm:rounded-lg p-4 sm:p-4 shadow-sm">
            <h3 className="text-xs font-black mb-4 text-white uppercase tracking-wider select-none flex items-center gap-1.5">
              <DollarSign size={15} className="text-emerald-400" />
              Rincian Pembiayaan
            </h3>

            <div className="flex flex-col gap-3.5 text-xs select-none">
              <div className="flex justify-between items-center font-semibold">
                <span className="text-[#64748b]">Base Budget ({form.totalSlots} × {formatCurrency(form.pricePerWorker * 1000)}):</span>
                <span className="font-bold text-white">{formatCurrency(baseBudget)}</span>
              </div>
              <div className="flex justify-between items-center font-semibold">
                <span className="text-[#64748b]">Platform Fee (10%):</span>
                <span className="font-bold text-white">{formatCurrency(platformFee)}</span>
              </div>

              <div className="w-full border-t border-emerald-500/15 my-1" />

              <div className="flex justify-between items-center text-sm font-black text-white">
                <span>Total Escrow:</span>
                <span className="text-emerald-400 tracking-tight">{formatCurrency(totalDeducted)}</span>
              </div>
            </div>

            <div className="w-full border-t border-emerald-500/15 my-4" />

            {/* Status Saldo */}
            <div className={`rounded-lg p-3.5 text-xs text-center mb-4 select-none border font-bold ${
              hasEnoughBalance 
                ? "bg-emerald-500/100/100/100/100/100/100/[0.06] text-emerald-400 border-emerald-500/10" 
                : "bg-red-500/100/100/100/100/100/100/[0.06] text-red-400 border-red-500/10"
            }`}>
              {isAdmin ? (
                <div className="flex items-center justify-center gap-1.5 text-emerald-400">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  <span>Akses Admin Aktif (Bebas Pasang Tugas)</span>
                </div>
              ) : hasEnoughBalance ? (
                <div className="flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  <span>Saldo Anda Mencukupi</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2 items-center">
                  <div className="flex items-center gap-1.5">
                    <AlertCircle size={15} className="text-red-500" />
                    <span>Saldo Utama Tidak Cukup</span>
                  </div>
                  <Link href="/dashboard/topup" className="text-red-400 hover:text-red-800 underline no-underline font-extrabold text-[10px] block mt-0.5">
                    Isi Saldo Sekarang →
                  </Link>
                </div>
              )}
            </div>

            {/* Tombol Buat */}
            <button
              onClick={handleSubmit}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-slate-400 text-white font-black rounded-lg transition-all text-xs border-none cursor-pointer h-12 shadow-sm shadow-emerald-600/10 hover:-translate-y-0.5 select-none"
              disabled={loading || !hasEnoughBalance}
            >
              <CheckCircle2 size={14} />
              <span>{loading ? "Memproses Pembuatan..." : "Pasang Tugas & Bayar"}</span>
            </button>

            <p className="text-[#94a3b8] text-[9px] text-center mt-4 leading-normal select-none font-medium">
              Dana escrow akan dikunci dengan aman di sistem. Anda hanya membayar untuk hasil kerja worker yang disetujui.
            </p>
          </div>

          {/* ── LIVE PREVIEW CARD (PREMIUM) ── */}
          <div className="bg-emerald-950 text-white rounded-lg sm:rounded-lg p-4 sm:p-4 shadow-sm border border-emerald-900 overflow-hidden relative select-none">
            {/* Background Accent */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between mb-4">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-900/60 px-2.5 py-1 rounded-lg">
                Live Preview Tugas
              </span>
              <span className="text-[10px] text-emerald-400 font-extrabold">Tampilan Worker</span>
            </div>

            {/* Preview Box */}
            <div className="bg-emerald-900/40 border border-emerald-800/40 rounded-lg p-4 flex flex-col gap-3">
              <div className="flex justify-between items-start gap-2">
                <h4 className="text-xs font-black text-white leading-snug break-words max-w-[70%]">
                  {form.title || "Judul Promosi Anda..."}
                </h4>
                <div className="w-7 h-7 rounded-lg bg-emerald-900 border border-emerald-800 text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
                  {(() => {
                    const IconComp = currentCategory.icon
                    return <IconComp size={14} />
                  })()}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[9px] text-emerald-300 font-bold">
                <span className="bg-emerald-800/80 px-2 py-0.5 rounded-lg whitespace-nowrap overflow-hidden text-ellipsis max-w-[120px]">
                  {form.category === "OTHER" && form.customCategory.trim() !== "" ? form.customCategory : currentCategory.label}
                </span>
                <span>•</span>
                <span>Batas Waktu: {form.deadline ? form.deadline.split("-").reverse().join("/") : "--/--/----"}</span>
              </div>

              <div className="border-t border-emerald-800/40 my-1" />

              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[8px] text-emerald-400 uppercase tracking-wider font-bold">Bayaran</p>
                  <p className="text-xs font-black text-amber-400">{formatCurrency(form.pricePerWorker * 1000)}</p>
                </div>
                <div>
                  <p className="text-[8px] text-emerald-400 uppercase tracking-wider font-bold text-right">Kuota Slot</p>
                  <p className="text-xs font-black text-right text-emerald-100">{form.totalSlots} Worker</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Sticky Bottom Bar for Mobile */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-emerald-500/20/60 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] px-4 py-3.5 z-40 flex items-center justify-between gap-4 animate-in slide-in-from-bottom duration-300">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">Total Escrow</span>
          <span className="text-base font-black text-emerald-400 leading-tight">
            {formatCurrency(totalDeducted)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          className="flex-1 max-w-[200px] h-11 inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-slate-400 text-white font-black rounded-lg transition-all text-xs border-none cursor-pointer shadow-sm select-none"
          disabled={loading || !hasEnoughBalance}
        >
          <CheckCircle2 size={14} />
          <span>{loading ? "Memproses..." : !hasEnoughBalance ? "Saldo Kurang" : "Pasang & Bayar"}</span>
        </button>
      </div>
    </div>
  )
}
