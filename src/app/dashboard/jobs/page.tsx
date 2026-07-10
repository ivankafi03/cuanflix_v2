"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { formatCurrency, cn } from "@/lib/utils"
import { 
  Building, Search, PlusCircle, MapPin, Briefcase, DollarSign,
  Clock, X, Upload, Loader2, Sparkles, Info, ArrowRight, BookOpen
} from "lucide-react"
import toast from "react-hot-toast"

const JOB_TYPES = [
  { value: 'ALL', label: 'Semua Tipe' },
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'PART_TIME', label: 'Part Time' },
  { value: 'FREELANCE', label: 'Freelance' },
  { value: 'INTERN', label: 'Magang' }
]

const jobTypeStyles: Record<string, { bg: string, text: string, border: string }> = {
  FULL_TIME: { bg: 'bg-emerald-500/100/100/100/100/100/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  PART_TIME: { bg: 'bg-blue-500/100/100/100/100/100/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  FREELANCE: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100' },
  INTERN: { bg: 'bg-amber-500/100/100/100/100/100/10', text: 'text-amber-400', border: 'border-amber-500/20' }
}

export default function JobsPage() {
  const router = useRouter()
  const { data: session } = useSession()

  const [jobs, setJobs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [postingFee, setPostingFee] = useState(10000)
  const [userBalance, setUserBalance] = useState(0)

  // Post Job Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [newJob, setNewJob] = useState({
    title: '',
    company: '',
    logoUrl: '',
    location: '',
    type: 'FULL_TIME',
    salaryMin: '',
    salaryMax: '',
    description: '',
    requirements: '',
    contactInfo: ''
  })

  useEffect(() => {
    loadJobs()
  }, [type, page])

  useEffect(() => {
    // Load config and user balance
    fetch('/api/jobs/config')
      .then(res => res.json())
      .then(data => setPostingFee(data.feeAmount ?? 10000))
      .catch(() => {})

    fetch('/api/user/profile')
      .then(res => res.json())
      .then(data => {
        if (data?.user?.balance) {
          setUserBalance(Number(data.user.balance))
        }
      })
      .catch(() => {})
  }, [isModalOpen])

  async function loadJobs() {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        type,
        page: String(page),
        limit: '12',
        ...(search ? { search } : {})
      })
      const res = await fetch(`/api/jobs?${params}`)
      const data = await res.json()
      setJobs(data.jobs || [])
      setTotal(data.total || 0)
      setPages(data.pages || 1)
    } catch (e) {
      console.error(e)
      toast.error('Gagal memuat lowongan kerja')
    } finally {
      setLoading(false)
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPage(1)
    loadJobs()
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingLogo(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
      const data = await res.json()
      if (res.ok && data.url) {
        setNewJob(prev => ({ ...prev, logoUrl: data.url }))
        toast.success('Logo perusahaan berhasil diunggah')
      } else {
        toast.error(data.message || 'Gagal mengunggah logo')
      }
    } catch (err) {
      console.error(err)
      toast.error('Terjadi kesalahan saat mengunggah logo')
    } finally {
      setUploadingLogo(false)
    }
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)

    const payload = {
      title: newJob.title,
      company: newJob.company,
      logoUrl: newJob.logoUrl || undefined,
      location: newJob.location,
      type: newJob.type,
      salaryMin: newJob.salaryMin ? parseFloat(newJob.salaryMin) : null,
      salaryMax: newJob.salaryMax ? parseFloat(newJob.salaryMax) : null,
      description: newJob.description,
      requirements: newJob.requirements,
      contactInfo: newJob.contactInfo
    }

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Lowongan kerja berhasil diposting!')
        setIsModalOpen(false)
        setNewJob({
          title: '',
          company: '',
          logoUrl: '',
          location: '',
          type: 'FULL_TIME',
          salaryMin: '',
          salaryMax: '',
          description: '',
          requirements: '',
          contactInfo: ''
        })
        loadJobs()
      } else {
        if (data.errors) {
          const errs = Object.values(data.errors).flat().join(', ')
          toast.error(errs)
        } else {
          toast.error(data.message || 'Gagal memasang lowongan')
        }
      }
    } catch (err) {
      console.error(err)
      toast.error('Kesalahan server')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {/* Premium Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 rounded-lg p-4 sm:p-4 mb-6 shadow-md border border-emerald-900/50">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-teal-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/100/100/100/100/100/100/10 text-emerald-300 border border-emerald-500/20 text-[10px] font-extrabold uppercase tracking-wider mb-3">
              <Sparkles size={11} /> CuanFlix Careers
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-none mb-2">
              Info Lowongan Kerja
            </h1>
            <p className="text-emerald-200/70 text-xs sm:text-sm font-medium leading-relaxed max-w-xl">
              Temukan peluang karir ideal Anda, atau pasang lowongan bisnis/usaha Anda sendiri. Biaya pasang lowongan flat sebesar {formatCurrency(postingFee)} per loker.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <div className="bg-white/5 border border-white/5 rounded-lg p-3 px-4 backdrop-blur-sm">
              <span className="block text-[9px] text-emerald-300 font-extrabold tracking-wider uppercase mb-0.5">Saldo Anda</span>
              <span className="text-base font-black text-white">{formatCurrency(userBalance)}</span>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center justify-center gap-2 p-3 px-5 rounded-lg font-extrabold text-xs bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/10 hover:brightness-105 active:scale-95 transition-all cursor-pointer"
            >
              <PlusCircle size={14} /> Pasang Loker
            </button>
          </div>
        </div>
      </div>

      {/* Filter Panel */}
      <div className="flex flex-col lg:flex-row gap-4 mb-6 justify-between items-stretch lg:items-center bg-slate-900 p-4 rounded-lg border border-emerald-500/15 shadow-sm">
        <div className="flex gap-1.5 overflow-x-auto pb-1.5 lg:pb-0 scrollbar-none select-none">
          {JOB_TYPES.map(jt => (
            <button
              key={jt.value}
              onClick={() => { setType(jt.value); setPage(1) }}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-all border shrink-0",
                type === jt.value
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-slate-900 border-white/5 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40"
              )}
            >
              {jt.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="relative w-full lg:max-w-xs">
          <input
            type="text"
            placeholder="Cari posisi, perusahaan, atau lokasi..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-900 border border-white/5 rounded-lg font-medium focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition-all"
          />
          <Search className="absolute left-3 top-2.5 text-slate-500" size={13} />
        </form>
      </div>

      {/* Jobs Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 flex flex-col gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="skeleton w-12 h-12 rounded-lg"></div>
                <div className="flex-1 flex flex-col gap-2">
                  <div className="skeleton w-2/3 h-4 rounded"></div>
                  <div className="skeleton w-1/2 h-3 rounded"></div>
                </div>
              </div>
              <div className="skeleton w-full h-8 rounded-lg mt-1"></div>
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 bg-slate-900 border border-emerald-500/15 rounded-lg shadow-sm">
          <div className="text-slate-500 flex justify-center mb-4">
            <Building size={48} className="stroke-[1.5]" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">Belum Ada Lowongan</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Tidak ada info lowongan aktif untuk tipe pekerjaan ini. Jadilah yang pertama memasang lowongan kerja di platform kami!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs.map(job => {
            const style = jobTypeStyles[job.type] || jobTypeStyles.FULL_TIME
            return (
              <div 
                key={job.id}
                className="group relative flex flex-col bg-slate-900 rounded-lg shadow-sm border border-emerald-500/15 hover:border-emerald-500/40/60 hover:shadow-md transition-all duration-300 p-4 overflow-hidden justify-between"
              >
                <div>
                  {/* Job Header */}
                  <div className="flex items-start gap-3.5 mb-3.5">
                    {/* Logo */}
                    <div className="w-12 h-12 rounded-lg border border-white/5 bg-slate-900 overflow-hidden flex items-center justify-center shrink-0">
                      {job.logoUrl ? (
                        <img src={job.logoUrl} alt={job.company} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-emerald-500/100/100/100/100/100/10 flex items-center justify-center text-emerald-400 font-extrabold text-lg">
                          {job.company[0].toUpperCase()}
                        </div>
                      )}
                    </div>
                    
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-black text-white leading-snug line-clamp-1 group-hover:text-emerald-400 transition-colors">
                        {job.title}
                      </h3>
                      <span className="block text-[11px] text-slate-400 font-bold mt-0.5 truncate">{job.company}</span>
                    </div>
                  </div>

                  {/* Metadata Row */}
                  <div className="flex flex-col gap-2 mb-4 text-[11px] font-semibold text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-slate-500 shrink-0" />
                      <span className="truncate">{job.location}</span>
                    </div>
                    
                    <div className="flex items-center gap-1.5">
                      <DollarSign size={13} className="text-slate-500 shrink-0" />
                      <span>
                        {job.salaryMin && job.salaryMax 
                          ? `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)}`
                          : job.salaryMin 
                            ? `>= ${formatCurrency(job.salaryMin)}`
                            : 'Gaji Kompetitif / Negosiasi'
                        }
                      </span>
                    </div>
                  </div>
                </div>

                {/* Job Footer Card */}
                <div className="flex items-center justify-between pt-3.5 border-t border-emerald-50 mt-auto">
                  <span className={cn("inline-block text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border", style.bg, style.text, style.border)}>
                    {JOB_TYPES.find(j => j.value === job.type)?.label || job.type}
                  </span>
                  
                  <Link 
                    href={`/dashboard/jobs/${job.id}`}
                    className="flex items-center gap-1 text-[10.5px] font-extrabold text-emerald-400 hover:text-emerald-400 transition-colors no-underline cursor-pointer"
                  >
                    <span>Detail Karir</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={cn(
                "w-9 h-9 rounded-lg border text-xs font-bold cursor-pointer transition-colors",
                page === p
                  ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                  : "bg-slate-900 border-white/5 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40"
              )}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Modal - Post Job */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-slate-900 w-full max-w-xl rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-emerald-500/15">
            {/* Header */}
            <div className="p-4 px-5 bg-gradient-to-r from-emerald-950 to-emerald-900 border-b border-emerald-900/10 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Building size={15} /> Pasang Lowongan Kerja
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-emerald-200 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateJob} className="p-4 max-h-[80vh] overflow-y-auto">
              <div className="flex flex-col gap-4">
                
                {/* Title & Company */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Posisi / Pekerjaan</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Frontend React Developer"
                      value={newJob.title}
                      onChange={e => setNewJob(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Perusahaan / Toko</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: PT Digital Karya Utama"
                      value={newJob.company}
                      onChange={e => setNewJob(prev => ({ ...prev, company: e.target.value }))}
                      className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Location & Job Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Lokasi Kerja</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Jakarta Selatan / Remote"
                      value={newJob.location}
                      onChange={e => setNewJob(prev => ({ ...prev, location: e.target.value }))}
                      className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Tipe Pekerjaan</label>
                    <select
                      value={newJob.type}
                      onChange={e => setNewJob(prev => ({ ...prev, type: e.target.value }))}
                      className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-bold text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                    >
                      {JOB_TYPES.slice(1).map(jt => (
                        <option key={jt.value} value={jt.value}>{jt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Salary Min & Max */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Gaji Min ($ - Opsional)</label>
                    <input
                      type="number"
                      placeholder="Gaji Minimal"
                      value={newJob.salaryMin}
                      onChange={e => setNewJob(prev => ({ ...prev, salaryMin: e.target.value }))}
                      className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Gaji Max ($ - Opsional)</label>
                    <input
                      type="number"
                      placeholder="Gaji Maksimal"
                      value={newJob.salaryMax}
                      onChange={e => setNewJob(prev => ({ ...prev, salaryMax: e.target.value }))}
                      className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Logo Upload */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Logo Perusahaan (Opsional)</label>
                  <div className="flex gap-3 items-center">
                    <div className="w-14 h-14 rounded-lg border border-white/5 overflow-hidden flex items-center justify-center bg-slate-900 flex-shrink-0">
                      {newJob.logoUrl ? (
                        <img src={newJob.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                      ) : (
                        <Building size={20} className="text-gray-300" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <label className="flex items-center justify-center gap-2 p-2 px-3 border border-white/5 border-dashed rounded-lg cursor-pointer hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10 hover:text-emerald-400 hover:border-emerald-500/40 transition-all font-bold text-[11px] text-slate-300">
                        {uploadingLogo ? (
                          <>
                            <Loader2 size={13} className="animate-spin text-emerald-400" />
                            <span>Mengunggah...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={13} />
                            <span>Pilih File Logo</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          disabled={uploadingLogo}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Deskripsi Pekerjaan</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Tuliskan deskripsi lengkap pekerjaan, peran, tugas, dan fasilitas..."
                    value={newJob.description}
                    onChange={e => setNewJob(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all resize-none"
                  />
                </div>

                {/* Requirements */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Persyaratan Pelamar</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Tuliskan keahlian, pengalaman, pendidikan, dan kualifikasi yang dicari..."
                    value={newJob.requirements}
                    onChange={e => setNewJob(prev => ({ ...prev, requirements: e.target.value }))}
                    className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all resize-none"
                  />
                </div>

                {/* Contact Info */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Kontak & Cara Mendaftar</label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Contoh: Kirim CV terbaru ke email hrd@company.com atau WhatsApp 0812-xxxx"
                    value={newJob.contactInfo}
                    onChange={e => setNewJob(prev => ({ ...prev, contactInfo: e.target.value }))}
                    className="w-full border border-white/5 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all resize-none"
                  />
                </div>

                {/* Notice Fee Info */}
                <div className="p-3 bg-emerald-500/100/100/100/100/100/10 rounded-lg border border-white/5 flex gap-2 items-start">
                  <Info size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-emerald-300 font-semibold leading-relaxed">
                    Tindakan ini akan memotong saldo wallet Anda sebesar **{formatCurrency(postingFee)}** secara flat sebagai biaya platform untuk publikasi lowongan kerja secara global.
                  </p>
                </div>

              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 justify-end mt-6 border-t border-white/5 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-white/5 text-xs font-bold text-slate-400 hover:bg-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || uploadingLogo || userBalance < postingFee}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg font-extrabold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-md disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Pasang Loker</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
