"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { Send } from "lucide-react"

interface Props {
  taskId: string
}

export function SubmitProofForm({ taskId }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [note, setNote] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      toast.error("Harap unggah screenshot bukti pengerjaan!")
      return
    }

    setLoading(true)
    const formData = new FormData()
    formData.append("screenshot", file)
    formData.append("note", note)

    try {
      const res = await fetch(`/api/tasks/${taskId}/submit`, {
        method: "POST",
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal mengirim bukti")
      } else {
        toast.success("Bukti berhasil dikirim!")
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-[#6b7280] uppercase tracking-wider pl-1" htmlFor="screenshot">
          Screenshot Bukti (Wajib)
        </label>
        <input
          type="file"
          id="screenshot"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="w-full px-3 py-2 bg-[#f8fafc] text-[#0f172a] border border-[#e2e8f0] rounded-none text-xs focus:outline-none focus:ring-2 focus:ring-[#059669]"
          required
        />
        <p className="text-[#9ca3af] text-[10px] pl-1">
          Format gambar yang didukung: JPG, PNG, WebP. Maks 5MB.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-[#6b7280] uppercase tracking-wider pl-1" htmlFor="note">
          Catatan Tambahan (Opsional)
        </label>
        <textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Tulis username media sosial Anda atau info tambahan untuk advertiser..."
          className="w-full px-3.5 py-2.5 bg-[#f8fafc] text-[#0f172a] placeholder-[#9ca3af] border-none rounded-none focus:outline-none focus:ring-2 focus:ring-[#0f172a] text-xs transition-all resize-none"
          rows={3}
        />
      </div>

      <button 
        type="submit" 
        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#0f172a] hover:bg-neutral-800 text-white font-extrabold rounded-none transition-colors text-xs border-none cursor-pointer h-11"
        disabled={loading}
      >
        <Send size={14} />
        <span>{loading ? "Mengirim..." : "Kirim Bukti Pengerjaan"}</span>
      </button>
    </form>
  )
}
