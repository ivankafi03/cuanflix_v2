"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { Scale } from "lucide-react"

interface Props {
  submissionId: string
}

export function AppealForm({ submissionId }: Props) {
  const [reason, setReason] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!reason.trim()) {
      toast.error("Harap isi alasan banding Anda!")
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/submissions/${submissionId}/appeal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal mengirim banding")
      } else {
        toast.success("Banding berhasil diajukan!")
        router.refresh()
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-3.5">
      <div className="flex flex-col gap-1.5">
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Jelaskan mengapa penolakan ini keliru, berikan bukti teks jika diperlukan..."
          className="w-full px-3.5 py-2.5 bg-slate-900 text-slate-200 placeholder-[#9ca3af] border border-white/5 rounded-none focus:outline-none focus:ring-2 focus:ring-[#0f172a] text-xs transition-all resize-none"
          rows={3}
          required
        />
      </div>
      <button 
        type="submit" 
        className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 bg-[#0f172a] hover:bg-neutral-800 text-white font-extrabold rounded-none transition-colors text-xs border-none cursor-pointer h-10 shadow-sm" 
        disabled={loading}
      >
        <Scale size={14} />
        <span>{loading ? "Mengirim..." : "Ajukan Banding Sekarang"}</span>
      </button>
    </form>
  )
}
