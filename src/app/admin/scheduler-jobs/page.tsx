"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { 
  Building, Percent, ShieldCheck, RefreshCw, ToggleLeft, ToggleRight, 
  Search, Loader2, DollarSign, Briefcase, Check, X, MapPin
} from "lucide-react"

const JOB_TYPES = [
  { value: 'ALL', label: 'Semua Tipe' },
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'PART_TIME', label: 'Part Time' },
  { value: 'FREELANCE', label: 'Freelance' },
  { value: 'INTERN', label: 'Magang' }
]

const jobTypeStyles: Record<string, string> = {
  FULL_TIME: 'bg-emerald-500/100/100/100/100/10 text-emerald-400 border-emerald-500/15',
  PART_TIME: 'bg-blue-500/100/100/100/100/10 text-blue-400 border-blue-500/20/30',
  FREELANCE: 'bg-purple-50 text-purple-600 border-purple-100/30',
  INTERN: 'bg-amber-500/100/100/100/100/10 text-amber-400 border-amber-500/20/30'
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState('ALL')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Config State
  const [feeAmount, setFeeAmount] = useState(10000)
  const [feeInput, setFeeInput] = useState("10000")
  const [savingFee, setSavingFee] = useState(false)
  const [submittingAction, setSubmittingAction] = useState<string | null>(null)

  useEffect(() => {
    loadConfig()
  }, [])

  useEffect(() => {
    loadJobs()
  }, [type, page])

  async function loadConfig() {
    try {
      const res = await fetch("/api/admin/scheduler-jobs/config")
      const data = await res.json()
      if (typeof data.feeAmount === "number") {
        setFeeAmount(data.feeAmount)
        setFeeInput(String(data.feeAmount / 1000))
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function loadJobs() {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        type,
        page: String(page),
        limit: '20'
      })
      const res = await fetch(`/api/admin/scheduler-jobs?${params}`)
      const data = await res.json()
      if (res.ok) {
        setJobs(data.jobs || [])
        setTotal(data.total || 0)
        setPages(data.pages || 1)
      }
    } catch (e) {
      console.error(e)
      toast.error("Gagal memuat loker untuk moderasi")
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveFee() {
    const feeVal = parseFloat(feeInput)
    if (isNaN(feeVal) || feeVal < 0) {
      toast.error("Biaya posting harus bernilai positif")
      return
    }
    
    setSavingFee(true)
    try {
      const res = await fetch("/api/admin/scheduler-jobs/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeAmount: Math.round(feeVal * 1000) })
      })
      const data = await res.json()
      if (res.ok) {
        setFeeAmount(data.feeAmount)
        toast.success("Biaya posting loker berhasil diperbarui!")
      } else {
        toast.error(data.message || "Gagal memperbarui biaya")
      }
    } catch (e) {
      console.error(e)
      toast.error("Terjadi kesalahan server")
    } finally {
      setSavingFee(false)
    }
  }

  async function handleToggleStatus(jobId: string, currentStatus: boolean) {
    setSubmittingAction(jobId)
    try {
      const res = await fetch(`/api/admin/scheduler-jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(currentStatus ? "Loker dinonaktifkan!" : "Loker diaktifkan kembali!")
        setJobs(jobs.map(j => j.id === jobId ? { ...j, isActive: !currentStatus } : j))
      } else {
        toast.error(data.message || "Tindakan gagal")
      }
    } catch (e) {
      console.error(e)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setSubmittingAction(null)
    }
  }

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-extrabold text-slate-200 tracking-tight">Moderasi Info Loker</h1>
          <p className="text-sm text-slate-400 mt-1">Kelola biaya pemasangan lowongan kerja dan lakukan moderasi iklan loker aktif.</p>
        </div>
        <button
          onClick={() => { loadConfig(); loadJobs(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/5 bg-slate-900 hover:bg-slate-900 text-xs font-bold text-slate-300 transition-all cursor-pointer shrink-0"
        >
          <RefreshCw size={13} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Grid: Config */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 select-none">
        
        {/* Loker Fee Setting */}
        <div className="md:col-span-2 bg-slate-900 border border-emerald-500/15 p-4 rounded-lg shadow-sm flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/100/100/100/100/10 text-emerald-400 border border-emerald-500/10 text-[9.5px] font-extrabold tracking-wide uppercase mb-3.5">
              <DollarSign size={11} /> Biaya Pemasangan Lowongan
            </span>
            <h2 className="text-sm font-extrabold text-slate-200 mb-1">Tarif Flat per Posting</h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Atur biaya flat (USD) yang harus dibayar member untuk mempublikasikan satu lowongan pekerjaan di platform. Biaya ini langsung dipotong dari saldo wallet mereka saat publikasi.
            </p>
          </div>
          
          <div className="flex gap-3 items-center max-w-md pt-2 border-t border-gray-50">
            <div className="relative flex-1">
              <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-extrabold">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={feeInput}
                onChange={e => setFeeInput(e.target.value)}
                className="w-full pl-8 pr-3 py-2 border border-white/5 rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            
            <button
              onClick={handleSaveFee}
              disabled={savingFee}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
            >
              {savingFee ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Simpan Biaya</span>
              )}
            </button>
          </div>
        </div>

        {/* Info Card Summary */}
        <div className="bg-gradient-to-br from-emerald-950 to-emerald-900 border border-emerald-950 p-4 rounded-lg shadow-sm text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/100/100/100/100/100/10 rounded-full blur-2xl pointer-events-none" />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 text-emerald-300 border border-white/5 text-[9px] font-extrabold uppercase tracking-wider mb-3">
              <ShieldCheck size={11} /> Moderasi Karir
            </div>
            <h3 className="text-xs font-extrabold text-emerald-100 mb-1">Status Lowongan Kerja</h3>
            <p className="text-[11px] text-emerald-200/70 leading-relaxed">
              Semua info loker yang melanggar aturan, berbau penipuan, atau tidak aktif lagi dapat langsung dinonaktifkan secara instan oleh admin dari panel di bawah ini.
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-emerald-900 flex justify-between items-center text-xs font-extrabold">
            <span className="text-emerald-300">Total Lowongan</span>
            <span className="text-base text-white">{total} Loker</span>
          </div>
        </div>

      </div>

      {/* Main Content: Jobs Table */}
      <div className="bg-slate-900 border border-emerald-500/15 rounded-lg shadow-sm overflow-hidden">
        
        {/* Table Controls */}
        <div className="p-4 border-b border-white/5 flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-900/50 select-none">
          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
            {JOB_TYPES.map(jt => (
              <button
                key={jt.value}
                onClick={() => { setType(jt.value); setPage(1) }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  type === jt.value
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 border border-white/5 text-slate-400 hover:text-emerald-400'
                }`}
              >
                {jt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Listings Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col justify-center items-center py-16 gap-3">
              <Loader2 size={32} className="animate-spin text-emerald-400" />
              <span className="text-xs font-bold text-slate-400">Memproses data loker...</span>
            </div>
          ) : jobs.length === 0 ? (
            <div className="text-center py-16">
              <Building size={48} className="text-gray-300 mx-auto mb-3 stroke-[1.5]" />
              <h3 className="text-sm font-bold text-white">Tidak Ada Loker Ditemukan</h3>
              <p className="text-xs text-slate-400 mt-0.5">Belum ada lowongan pekerjaan aktif terdaftar di tema ini.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs select-none">
              <thead>
                <tr className="bg-slate-900 text-slate-500 font-extrabold uppercase border-b border-white/5">
                  <th className="p-4 font-extrabold">Pekerjaan</th>
                  <th className="p-4 font-extrabold">Tipe</th>
                  <th className="p-4 font-extrabold">Lokasi</th>
                  <th className="p-4 font-extrabold">Estimasi Gaji</th>
                  <th className="p-4 font-extrabold">Pembuat Loker</th>
                  <th className="p-4 font-extrabold text-center">Biaya Posting</th>
                  <th className="p-4 font-extrabold">Status</th>
                  <th className="p-4 font-extrabold text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {jobs.map(job => {
                  const isJobActive = job.isActive
                  const styleClass = jobTypeStyles[job.type] || jobTypeStyles.FULL_TIME
                  return (
                    <tr key={job.id} className="hover:bg-slate-900/50 font-semibold text-slate-300 transition-colors">
                      {/* Job title & company */}
                      <td className="p-4 min-w-52">
                        <div className="flex gap-3 items-center">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-700 flex items-center justify-center shrink-0 border border-white/5">
                            {job.logoUrl ? (
                              <img src={job.logoUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Building size={18} className="text-emerald-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="block font-bold text-white truncate max-w-44 leading-snug">{job.title}</span>
                            <span className="block text-[9.5px] text-slate-500 font-bold truncate max-w-44 mt-0.5">{job.company}</span>
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="p-4 min-w-28">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[9px] font-extrabold ${styleClass}`}>
                          {JOB_TYPES.find(j => j.value === job.type)?.label || job.type}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="p-4 min-w-28">
                        <div className="flex items-center gap-1.5 max-w-32">
                          <MapPin size={12} className="text-slate-500 shrink-0" />
                          <span className="truncate">{job.location}</span>
                        </div>
                      </td>

                      {/* Salary */}
                      <td className="p-4 min-w-44">
                        <span className="font-extrabold text-white block">
                          {job.salaryMin && job.salaryMax 
                            ? `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)}`
                            : job.salaryMin 
                              ? `>= ${formatCurrency(job.salaryMin)}`
                              : 'Negosiasi / Kompetitif'
                          }
                        </span>
                      </td>

                      {/* Creator */}
                      <td className="p-4 min-w-44">
                        <span className="block text-white truncate max-w-36 leading-normal font-bold">{job.creator?.name}</span>
                        <span className="block text-[10px] text-slate-500 truncate max-w-36 mt-0.5 font-bold">{job.creator?.email}</span>
                      </td>

                      {/* Fee Paid */}
                      <td className="p-4 text-center text-white font-bold">
                        {formatCurrency(Number(job.feePaid))}
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${
                          isJobActive 
                            ? 'bg-emerald-500/100/100/100/100/10 text-emerald-400 border-emerald-500/15' 
                            : 'bg-red-500/100/100/100/100/10 text-red-400 border-red-500/20'
                        }`}>
                          {isJobActive ? 'AKTIF' : 'NONAKTIF'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleToggleStatus(job.id, isJobActive)}
                          disabled={submittingAction === job.id}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all border shadow-sm cursor-pointer ${
                            isJobActive
                              ? 'bg-red-500/100/100/100/100/10 text-red-400 border-red-500/20 hover:bg-red-600 hover:text-white'
                              : 'bg-emerald-500/100/100/100/100/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          {submittingAction === job.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : isJobActive ? (
                            <>
                              <X size={12} />
                              <span>Nonaktifkan</span>
                            </>
                          ) : (
                            <>
                              <Check size={12} />
                              <span>Aktifkan</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="p-4 border-t border-white/5 flex justify-center gap-2 select-none">
            {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-8 h-8 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                  page === p
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-900 border-white/5 text-slate-400 hover:text-emerald-400'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}

      </div>
    </>
  )
}
