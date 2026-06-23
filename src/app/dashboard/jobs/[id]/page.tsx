"use client"
import { use, useState, useEffect } from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { formatCurrency, cn } from "@/lib/utils"
import { 
  ArrowLeft, Building, MapPin, DollarSign, 
  Clock, Clipboard, ShieldCheck, CheckCircle2,
  Loader2, Send, FileText, Phone, Mail, Globe,
  Users, XCircle, Eye
} from "lucide-react"
import toast from "react-hot-toast"

const JOB_TYPES = [
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'PART_TIME', label: 'Part Time' },
  { value: 'FREELANCE', label: 'Freelance' },
  { value: 'INTERN', label: 'Magang' }
]

const jobTypeStyles: Record<string, { bg: string, text: string, border: string }> = {
  FULL_TIME: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
  PART_TIME: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100' },
  FREELANCE: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100' },
  INTERN: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' }
}

const statusConfig: Record<string, { label: string, bg: string, text: string, border: string }> = {
  PENDING:  { label: "Menunggu Tinjauan", bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-100" },
  REVIEWED: { label: "Sedang Ditinjau",  bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-100" },
  ACCEPTED: { label: "Diterima ✅",      bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-100" },
  REJECTED: { label: "Tidak Lolos",      bg: "bg-red-50",     text: "text-red-700",     border: "border-red-100" },
}

export default function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session } = useSession()

  const [job, setJob] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [myApplication, setMyApplication] = useState<any>(null)
  const [applicants, setApplicants] = useState<any[]>([])
  const [showApplicants, setShowApplicants] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  // Form state
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", coverLetter: "", cvUrl: "", portfolioUrl: "" })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { loadJob() }, [id])

  async function loadJob() {
    setLoading(true)
    try {
      const [jobRes, appRes] = await Promise.all([
        fetch(`/api/jobs/${id}`),
        fetch(`/api/jobs/${id}/apply`)
      ])
      if (jobRes.ok) setJob(await jobRes.json())
      if (appRes.ok) { const d = await appRes.json(); setMyApplication(d.application) }
    } catch (e) { toast.error("Gagal memuat data") }
    finally { setLoading(false) }
  }

  async function loadApplicants() {
    const res = await fetch(`/api/jobs/${id}/applicants`)
    if (res.ok) { const d = await res.json(); setApplicants(d.applications) }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch(`/api/jobs/${id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      })
      const data = await res.json()
      if (res.ok) {
        toast.success("Lamaran berhasil dikirim! 🎉")
        loadJob()
      } else {
        toast.error(data.message || "Gagal mengirim lamaran")
      }
    } catch { toast.error("Kesalahan koneksi") }
    finally { setSubmitting(false) }
  }

  async function updateStatus(applicationId: string, status: string) {
    setUpdatingId(applicationId)
    try {
      const res = await fetch(`/api/jobs/${id}/applicants`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, status })
      })
      const data = await res.json()
      if (res.ok) { toast.success("Status diperbarui!"); loadApplicants() }
      else toast.error(data.message)
    } catch { toast.error("Kesalahan koneksi") }
    finally { setUpdatingId(null) }
  }

  const isOwner = session?.user?.id === job?.creatorId || session?.user?.role === "ADMIN"

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <Loader2 size={32} className="animate-spin text-emerald-600" />
      <span className="text-xs font-bold text-gray-500">Memuat rincian lowongan...</span>
    </div>
  )

  if (!job) return (
    <div className="text-center py-16 px-4 max-w-md mx-auto">
      <Building size={64} className="mx-auto text-gray-300 mb-4 stroke-[1.5]" />
      <h3 className="text-base font-bold text-emerald-950 mb-2">Loker Tidak Ditemukan</h3>
      <Link href="/dashboard/jobs" className="inline-flex items-center gap-2 px-4 py-2 border border-emerald-100/40 rounded-xl text-xs font-bold text-emerald-950 bg-white no-underline">
        <ArrowLeft size={14} /> Kembali ke Info Loker
      </Link>
    </div>
  )

  const style = jobTypeStyles[job.type] || jobTypeStyles.FULL_TIME

  return (
    <>
      <div className="mb-6">
        <Link href="/dashboard/jobs" className="text-xs font-bold text-gray-500 hover:text-emerald-950 transition-colors flex items-center gap-1.5 no-underline">
          <ArrowLeft size={14} /> Kembali ke Info Loker
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* ── LEFT: Job Details ── */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          
          {/* Header Card */}
          <div className="bg-white border border-emerald-100/40 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-emerald-50 mb-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl border border-gray-100 bg-gray-50 overflow-hidden flex items-center justify-center shrink-0">
                  {job.logoUrl ? (
                    <img src={job.logoUrl} alt={job.company} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-emerald-50 flex items-center justify-center text-emerald-700 font-extrabold text-xl">
                      {job.company[0].toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <span className={cn("inline-block text-[9.5px] font-extrabold px-2.5 py-0.5 rounded-full border mb-1.5", style.bg, style.text, style.border)}>
                    {JOB_TYPES.find(j => j.value === job.type)?.label || job.type}
                  </span>
                  <h1 className="text-base sm:text-lg font-black text-emerald-950 leading-snug">{job.title}</h1>
                  <span className="block text-xs font-bold text-gray-500 mt-1">{job.company}</span>
                </div>
              </div>

              {/* Owner: View Applicants Button */}
              {isOwner && (
                <button
                  onClick={() => { setShowApplicants(!showApplicants); if (!showApplicants) loadApplicants() }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer shrink-0"
                >
                  <Users size={14} />
                  {showApplicants ? "Sembunyikan" : "Lihat Pelamar"}
                </button>
              )}
            </div>

            {/* Quick Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              {[
                { icon: MapPin, label: "Lokasi", value: job.location },
                { icon: DollarSign, label: "Estimasi Gaji", value: job.salaryMin && job.salaryMax ? `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)}` : job.salaryMin ? `>= ${formatCurrency(job.salaryMin)}` : "Kompetitif / Nego" },
                { icon: Clock, label: "Diposting", value: new Date(job.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) }
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="p-3.5 bg-gray-50 border border-gray-200/60 rounded-xl flex items-center gap-3">
                  <Icon size={15} className="text-emerald-600 shrink-0" />
                  <div>
                    <span className="block text-[8px] text-gray-400 font-extrabold tracking-wider uppercase">{label}</span>
                    <span className="text-xs font-bold text-emerald-950 block">{value}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Description & Requirements */}
            {[
              { icon: Building, title: "Deskripsi Pekerjaan", content: job.description },
              { icon: Clipboard, title: "Persyaratan Pelamar", content: job.requirements },
            ].map(({ icon: Icon, title, content }) => (
              <div key={title} className="mb-4">
                <h3 className="text-xs font-extrabold text-emerald-950 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Icon size={14} /> {title}
                </h3>
                <div className="bg-gray-50/50 border border-gray-200/60 rounded-xl p-4 text-xs font-semibold text-gray-600 leading-relaxed whitespace-pre-wrap">
                  {content}
                </div>
              </div>
            ))}

            <div className="p-4 bg-emerald-50/50 border border-emerald-100/40 rounded-xl flex gap-3 items-start">
              <ShieldCheck className="text-emerald-600 shrink-0 mt-0.5" size={16} />
              <p className="text-[10px] text-emerald-800 font-medium leading-relaxed">
                Platform kami memverifikasi bahwa pengunggah info loker ini telah membayar biaya platform secara resmi.
              </p>
            </div>
          </div>

          {/* ── APPLICANT TRACKING PANEL (Owner only) ── */}
          {isOwner && showApplicants && (
            <div className="bg-white border border-emerald-100/40 rounded-2xl p-6 shadow-sm">
              <h2 className="text-sm font-black text-emerald-950 mb-4 flex items-center gap-2">
                <Users size={16} className="text-emerald-600" />
                Daftar Pelamar ({applicants.length})
              </h2>

              {applicants.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <Users size={36} className="mx-auto mb-3 stroke-[1.5]" />
                  <p className="text-xs font-bold">Belum ada pelamar</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {applicants.map(app => {
                    const sc = statusConfig[app.status] || statusConfig.PENDING
                    return (
                      <div key={app.id} className="border border-emerald-100/40 rounded-xl p-4 flex flex-col gap-3">
                        {/* Applicant Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-black text-sm shrink-0">
                              {app.fullName[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="text-xs font-black text-emerald-950">{app.fullName}</p>
                              <p className="text-[10px] text-gray-500 font-semibold">{app.email} · {app.phone}</p>
                            </div>
                          </div>
                          <span className={cn("text-[9px] font-extrabold px-2 py-0.5 rounded-full border shrink-0", sc.bg, sc.text, sc.border)}>
                            {sc.label}
                          </span>
                        </div>

                        {/* Cover Letter */}
                        <div className="bg-gray-50 rounded-xl p-3 text-[11px] text-gray-600 font-medium leading-relaxed line-clamp-3">
                          {app.coverLetter}
                        </div>

                        {/* Links */}
                        {(app.cvUrl || app.portfolioUrl) && (
                          <div className="flex gap-2 flex-wrap">
                            {app.cvUrl && (
                              <a href={app.cvUrl} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 no-underline border border-emerald-100 px-2.5 py-1 rounded-lg bg-emerald-50">
                                <FileText size={11} /> Lihat CV
                              </a>
                            )}
                            {app.portfolioUrl && (
                              <a href={app.portfolioUrl} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 no-underline border border-blue-100 px-2.5 py-1 rounded-lg bg-blue-50">
                                <Globe size={11} /> Portfolio
                              </a>
                            )}
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex gap-2 flex-wrap pt-1 border-t border-emerald-50">
                          {["REVIEWED", "ACCEPTED", "REJECTED"].map(s => (
                            <button
                              key={s}
                              disabled={app.status === s || updatingId === app.id}
                              onClick={() => updateStatus(app.id, s)}
                              className={cn(
                                "flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer border disabled:opacity-40",
                                s === "ACCEPTED" ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700" :
                                s === "REJECTED" ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100" :
                                "bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100"
                              )}
                            >
                              {updatingId === app.id ? <Loader2 size={10} className="animate-spin" /> :
                                s === "ACCEPTED" ? <CheckCircle2 size={10} /> :
                                s === "REJECTED" ? <XCircle size={10} /> :
                                <Eye size={10} />
                              }
                              {s === "ACCEPTED" ? "Terima" : s === "REJECTED" ? "Tolak" : "Tinjau"}
                            </button>
                          ))}
                          <span className="text-[9px] text-gray-400 font-semibold ml-auto self-center">
                            {new Date(app.appliedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT: Apply / Status Box ── */}
        <div className="flex flex-col gap-4">

          {myApplication ? (
            /* Status Lamaran Saya */
            <div className="bg-white border border-emerald-100/40 rounded-2xl p-5 shadow-sm">
              <h3 className="text-xs font-extrabold text-emerald-950 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Send size={13} /> Status Lamaran Anda
              </h3>
              {(() => {
                const sc = statusConfig[myApplication.status] || statusConfig.PENDING
                return (
                  <div className={cn("rounded-xl p-4 border text-center", sc.bg, sc.border)}>
                    <p className={cn("text-sm font-black", sc.text)}>{sc.label}</p>
                    <p className="text-[10px] text-gray-500 mt-1 font-semibold">
                      Dikirim: {new Date(myApplication.appliedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                    {myApplication.adminNote && (
                      <p className="text-[10px] text-gray-600 mt-2 font-semibold bg-white/60 rounded-lg p-2">
                        💬 {myApplication.adminNote}
                      </p>
                    )}
                  </div>
                )
              })()}
            </div>
          ) : !isOwner ? (
            /* Form Lamaran */
            <div className="bg-white border border-emerald-100/40 rounded-2xl p-5 shadow-sm">
              <h3 className="text-xs font-extrabold text-emerald-950 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Send size={13} /> Kirim Lamaran
              </h3>
              <form onSubmit={handleApply} className="flex flex-col gap-3">
                {[
                  { key: "fullName", label: "Nama Lengkap", placeholder: "Nama sesuai KTP", icon: null, type: "text", required: true },
                  { key: "email", label: "Email", placeholder: "email@anda.com", icon: null, type: "email", required: true },
                  { key: "phone", label: "No. WhatsApp / Telepon", placeholder: "08xx-xxxx-xxxx", icon: null, type: "text", required: true },
                  { key: "cvUrl", label: "Link CV / Resume (Opsional)", placeholder: "https://drive.google.com/...", icon: null, type: "url", required: false },
                  { key: "portfolioUrl", label: "Link Portfolio (Opsional)", placeholder: "https://portfolio.anda.com", icon: null, type: "url", required: false },
                ].map(field => (
                  <div key={field.key}>
                    <label className="block text-[10px] font-bold text-emerald-950 mb-1">{field.label}</label>
                    <input
                      type={field.type}
                      required={field.required}
                      placeholder={field.placeholder}
                      value={(form as any)[field.key]}
                      onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-[10px] font-bold text-emerald-950 mb-1">Surat Lamaran / Cover Letter <span className="text-red-500">*</span></label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Ceritakan motivasi Anda, pengalaman relevan, dan mengapa Anda cocok untuk posisi ini..."
                    value={form.coverLetter}
                    onChange={e => setForm(prev => ({ ...prev, coverLetter: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  {submitting ? "Mengirim..." : "Kirim Lamaran Sekarang"}
                </button>
              </form>
            </div>
          ) : (
            /* Owner Info Box */
            <div className="bg-white border border-emerald-100/40 rounded-2xl p-5 shadow-sm">
              <div className="text-center py-4">
                <Building size={32} className="mx-auto text-emerald-400 mb-3" />
                <p className="text-xs font-bold text-gray-500">Ini adalah loker yang Anda posting.</p>
                <p className="text-[10px] text-gray-400 mt-1">Klik "Lihat Pelamar" di atas untuk kelola lamaran masuk.</p>
              </div>
            </div>
          )}

          {/* Contact Info */}
          <div className="bg-white border border-emerald-100/40 rounded-2xl p-5 shadow-sm">
            <h3 className="text-[10px] font-extrabold text-emerald-950 uppercase tracking-wider mb-3">Kontak Langsung</h3>
            <p className="text-[11px] text-gray-600 font-semibold leading-relaxed whitespace-pre-wrap">{job.contactInfo}</p>
          </div>
        </div>
      </div>
    </>
  )
}
