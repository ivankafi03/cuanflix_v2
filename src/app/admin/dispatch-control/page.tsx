"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { Target, Plus, Trash2, Check, X, ShieldAlert, Sparkles, CheckSquare, Coins, Eye, Star } from "lucide-react"

const MISSION_TYPES = [
  { value: "complete_tasks", label: "Selesaikan Tugas (Member)" },
  { value: "login", label: "Login Harian (Member)" },
  { value: "create_task", label: "Buat Tugas Baru (Advertiser)" },
]

export default function AdminMissionsPage() {
  const [missions, setMissions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form State
  const [form, setForm] = useState({
    title: "",
    description: "",
    targetValue: 1,
    bonusAmount: 1,
    bonusXp: 10,
    missionType: "complete_tasks",
  })

  useEffect(() => {
    loadMissions()
  }, [])

  async function loadMissions() {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/dispatch-control")
      const data = await res.json()
      if (Array.isArray(data)) {
        setMissions(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || !form.description.trim()) {
      toast.error("Harap isi Judul dan Deskripsi!")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/dispatch-control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          bonusAmount: Math.round(Number(form.bonusAmount) * 1000)
        }),
      })

      const data = await res.json()

      if (res.ok) {
        toast.success("Misi baru berhasil dibuat!")
        setShowModal(false)
        setForm({
          title: "",
          description: "",
          targetValue: 1,
          bonusAmount: 1,
          bonusXp: 10,
          missionType: "complete_tasks",
        })
        loadMissions()
      } else {
        toast.error(data.message || "Gagal membuat misi")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleStatus(missionId: string, currentStatus: boolean) {
    try {
      const res = await fetch(`/api/admin/dispatch-control/${missionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      })

      const data = await res.json()

      if (res.ok) {
        toast.success(!currentStatus ? "Misi diaktifkan!" : "Misi dinonaktifkan!")
        setMissions(missions.map(m => m.id === missionId ? { ...m, isActive: !currentStatus } : m))
      } else {
        toast.error(data.message || "Gagal mengubah status")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    }
  }

  async function handleDelete(missionId: string) {
    if (!confirm("Apakah Anda yakin ingin menghapus misi ini? Semua data pengerjaan member untuk misi ini juga akan dihapus.")) {
      return
    }

    try {
      const res = await fetch(`/api/admin/dispatch-control/${missionId}`, {
        method: "DELETE",
      })

      const data = await res.json()

      if (res.ok) {
        toast.success("Misi berhasil dihapus!")
        setMissions(missions.filter(m => m.id !== missionId))
      } else {
        toast.error(data.message || "Gagal menghapus misi")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 select-none">
        <div>
          <h1 className="text-xl font-extrabold text-emerald-950 tracking-tight flex items-center gap-2">
            <Target size={22} className="text-emerald-600 animate-pulse" />
            <span>Kelola Misi Harian</span>
          </h1>
          <p className="text-[13px] text-gray-500 mt-1 font-medium">
            Buat, aktifkan, dan nonaktifkan misi harian yang memberikan bonus saldo ke member secara otomatis.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 rounded-xl font-bold text-[13px] text-white bg-gradient-to-br from-emerald-500 to-emerald-600 hover:shadow-md hover:shadow-emerald-500/10 transition-all flex items-center gap-1.5 border-none cursor-pointer select-none"
        >
          <Plus size={15} />
          <span>Buat Misi Baru</span>
        </button>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="flex flex-col gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-[100px] rounded-2xl"></div>
          ))}
        </div>
      ) : missions.length === 0 ? (
        <div className="bg-white border border-emerald-100/40 rounded-2xl p-16 text-center bg-batik shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-2xl mx-auto mb-4">
            <Target size={24} />
          </div>
          <h3 className="text-[16px] font-extrabold text-emerald-950 mb-1.5">Tidak Ada Misi Harian</h3>
          <p className="text-[13px] text-gray-500 font-medium">Klik tombol "Buat Misi Baru" di atas untuk menambahkan misi baru.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {missions.map((mission) => {
            const typeLabel = MISSION_TYPES.find(t => t.value === mission.missionType)?.label || mission.missionType
            return (
              <div 
                key={mission.id} 
                className={`bg-white border rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-batik transition-all duration-200 ${
                  mission.isActive ? "border-emerald-100/40" : "border-gray-200/55 opacity-75"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5 select-none">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold border ${
                      mission.missionType === "complete_tasks" ? "bg-violet-50 text-violet-600 border-violet-100/30" :
                      mission.missionType === "login" ? "bg-blue-50 text-blue-600 border-blue-100/30" :
                      "bg-amber-50 text-amber-600 border-amber-100/30"
                    }`}>
                      {typeLabel}
                    </span>
                    {!mission.isActive && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-gray-100 text-gray-500 border border-gray-200/40">
                        Nonaktif
                      </span>
                    )}
                  </div>
                  <h3 className="text-[14px] font-extrabold text-emerald-950 leading-snug">{mission.title}</h3>
                  <p className="text-[11px] text-gray-400 font-semibold mt-1 leading-normal max-w-xl">{mission.description}</p>
                  
                  <div className="flex items-center gap-4 mt-3 select-none text-[10.5px] font-bold text-gray-500">
                    <span>Target: <strong className="text-emerald-950">{mission.targetValue}x</strong></span>
                    <span>Bonus: <strong className="text-emerald-600">{formatCurrency(Number(mission.bonusAmount))}</strong></span>
                    <span>XP: <strong className="text-violet-600">+{mission.bonusXp} XP</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:self-center shrink-0 w-full sm:w-auto justify-end select-none">
                  <button
                    onClick={() => handleToggleStatus(mission.id, mission.isActive)}
                    className={`px-3 py-1.5 text-[11px] font-extrabold rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                      mission.isActive 
                        ? "bg-white hover:bg-red-50 border-red-200 text-red-600" 
                        : "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-none hover:shadow-md"
                    }`}
                  >
                    {mission.isActive ? (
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
                  <button
                    onClick={() => handleDelete(mission.id)}
                    className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                    title="Hapus Misi"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal - Create Mission */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-[4px] z-[500] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-emerald-100/40 rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl select-none relative animate-scale-up">
            <h3 className="text-base font-extrabold text-emerald-950 mb-1 flex items-center gap-2">
              <Sparkles size={16} className="text-emerald-600" />
              <span>Buat Misi Harian Baru</span>
            </h3>
            <p className="text-[11px] text-gray-400 font-semibold mb-6">Misi yang dibuat akan langsung tayang pada halaman utama member.</p>

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider pl-1">Judul Misi (Wajib)</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Contoh: Selesaikan 10 Tugas"
                  className="w-full px-4 py-2.5 bg-emerald-50/40 text-emerald-950 placeholder-gray-400 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-600 text-xs h-10 transition-all font-semibold"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider pl-1">Deskripsi Detail (Wajib)</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Contoh: Kerjakan dan selesaikan 10 tugas hari ini untuk klaim bonus."
                  className="w-full px-4 py-3 bg-emerald-50/40 text-emerald-950 placeholder-gray-400 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-600 text-xs transition-all resize-none font-semibold"
                  rows={3}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider pl-1">Tipe Pemicu Misi (Trigger Type)</label>
                <select
                  value={form.missionType}
                  onChange={(e) => setForm({ ...form, missionType: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-white border border-emerald-100 rounded-2xl text-xs font-semibold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {MISSION_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-extrabold text-gray-500 uppercase tracking-wider pl-1">Target Kuantitas</label>
                  <input
                    type="number"
                    value={form.targetValue}
                    onChange={(e) => setForm({ ...form, targetValue: Math.max(1, parseInt(e.target.value) || 0) })}
                    className="w-full px-3 py-2.5 bg-white border border-emerald-100 rounded-2xl text-xs font-bold text-emerald-950 text-center focus:outline-none"
                    min={1}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5 col-span-2">
                  <label className="text-[9px] font-extrabold text-gray-500 uppercase tracking-wider pl-1">Bonus Saldo ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.bonusAmount}
                    onChange={(e) => setForm({ ...form, bonusAmount: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className="w-full px-4 py-2.5 bg-white border border-emerald-100 rounded-2xl text-xs font-bold text-emerald-950 focus:outline-none"
                    min={0}
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider pl-1">Bonus XP</label>
                <input
                  type="number"
                  value={form.bonusXp}
                  onChange={(e) => setForm({ ...form, bonusXp: Math.max(0, parseInt(e.target.value) || 0) })}
                  className="w-full px-4 py-2.5 bg-white border border-emerald-100 rounded-2xl text-xs font-bold text-emerald-950 focus:outline-none animate-all"
                  min={0}
                  required
                />
              </div>

              <div className="flex gap-2 justify-end mt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-[11px] font-extrabold rounded-xl border border-emerald-100 bg-white hover:bg-emerald-50 text-gray-600 transition-colors cursor-pointer border-none"
                  disabled={submitting}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-[11px] font-extrabold rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:shadow-md transition-all shadow-sm cursor-pointer border-none"
                  disabled={submitting}
                >
                  {submitting ? "Membuat..." : "Simpan Misi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
