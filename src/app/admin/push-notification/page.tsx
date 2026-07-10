"use client"

import { useState } from "react"
import toast from "react-hot-toast"
import { Send, AlertTriangle, Coins, Image as ImageIcon, MessageSquare, User, Users } from "lucide-react"

export default function AdminPushNotificationPage() {
  const [targetType, setTargetType] = useState<"all" | "user">("all")
  const [targetUserId, setTargetUserId] = useState("")
  
  // Feature toggles
  const [enableText, setEnableText] = useState(true)
  const [enableImage, setEnableImage] = useState(false)
  const [enableBonus, setEnableBonus] = useState(false)

  // Field values
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [bonusAmount, setBonusAmount] = useState("")

  // Image Upload addition
  const [imageSource, setImageSource] = useState<"upload" | "url">("upload")
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState<string>("")

  const [loading, setLoading] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("File yang diunggah harus berupa gambar!")
        return
      }
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Ukuran gambar maksimal adalah 2MB!")
        return
      }
      setImageFile(file)
      const url = URL.createObjectURL(file)
      setFilePreview(url)
    } else {
      setImageFile(null)
      setFilePreview("")
    }
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()

    if (targetType === "user" && !targetUserId.trim()) {
      toast.error("User ID target harus diisi!")
      return
    }

    if (!enableText && !enableImage && !enableBonus) {
      toast.error("Pilih minimal satu tipe konten untuk dikirim (Pesan, Gambar, atau Bonus)!")
      return
    }

    if (enableText && (!title.trim() || !body.trim())) {
      toast.error("Judul dan isi pesan harus diisi jika fitur Pesan diaktifkan!")
      return
    }

    if (enableImage) {
      if (imageSource === "upload" && !imageFile) {
        toast.error("Pilih file gambar terlebih dahulu jika fitur Gambar diaktifkan!")
        return
      }
      if (imageSource === "url" && !imageUrl.trim()) {
        toast.error("URL Gambar harus diisi jika fitur Gambar diaktifkan!")
        return
      }
    }

    if (enableBonus && (!bonusAmount || parseFloat(bonusAmount) <= 0)) {
      toast.error("Nominal bonus harus berupa angka positif!")
      return
    }

    setLoading(true)

    try {
      const formData = new FormData()
      formData.append("targetType", targetType)
      if (targetType === "user") {
        formData.append("targetUserId", targetUserId.trim())
      }
      if (enableText) {
        formData.append("title", title.trim())
        formData.append("body", body.trim())
      }
      if (enableImage) {
        formData.append("imageSource", imageSource)
        if (imageSource === "upload" && imageFile) {
          formData.append("imageFile", imageFile)
        } else if (imageSource === "url") {
          formData.append("imageUrl", imageUrl.trim())
        }
      }
      if (enableBonus) {
        formData.append("bonusAmount", bonusAmount)
      }

      const res = await fetch("/api/admin/push-notification", {
        method: "POST",
        body: formData
      })

      const data = await res.json()

      if (res.ok) {
        toast.success(data.message || "Notifikasi berhasil dikirim!")
        // Clear fields on success
        if (enableText) {
          setTitle("")
          setBody("")
        }
        if (enableImage) {
          setImageFile(null)
          setFilePreview("")
          setImageUrl("")
        }
        if (enableBonus) setBonusAmount("")
      } else {
        toast.error(data.message || "Gagal mengirim notifikasi.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan jaringan.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-3xl mx-auto pb-20 animate-fade-in select-none">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-extrabold text-white tracking-tight">Kirim Kampanye Notifikasi (Push Notification)</h1>
        <p className="text-[13px] text-slate-400 mt-1 font-medium">
          Kirim notifikasi web push secara fleksibel ke member CuanFlix. Anda dapat mengirim teks, gambar banner promo, bonus saldo, atau ketiganya sekaligus.
        </p>
      </div>

      <form onSubmit={handleSend} className="space-y-6">
        {/* CARD 1: TARGET PENERIMA */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm">
          <h2 className="text-[12px] font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider mb-4">
            Target Penerima Notifikasi
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            {/* Target Semua */}
            <label className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all ${targetType === "all" ? "bg-emerald-500/100/100/100/100/10/40 border-emerald-500 shadow-sm" : "bg-slate-900/30 border-white/5 hover:border-white/5"}`}>
              <input
                type="radio"
                name="targetType"
                checked={targetType === "all"}
                onChange={() => setTargetType("all")}
                className="w-4 h-4 text-emerald-400 border-white/5 focus:ring-emerald-500"
              />
              <div className="flex items-center gap-2">
                <Users size={16} className={targetType === "all" ? "text-emerald-400" : "text-slate-500"} />
                <div>
                  <p className="text-[12px] font-extrabold text-white">Semua Pengguna</p>
                  <p className="text-[10px] text-slate-500 font-medium">Kirim ke semua browser terdaftar</p>
                </div>
              </div>
            </label>

            {/* Target ID Spesifik */}
            <label className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all ${targetType === "user" ? "bg-emerald-500/100/100/100/100/10/40 border-emerald-500 shadow-sm" : "bg-slate-900/30 border-white/5 hover:border-white/5"}`}>
              <input
                type="radio"
                name="targetType"
                checked={targetType === "user"}
                onChange={() => setTargetType("user")}
                className="w-4 h-4 text-emerald-400 border-white/5 focus:ring-emerald-500"
              />
              <div className="flex items-center gap-2">
                <User size={16} className={targetType === "user" ? "text-emerald-400" : "text-slate-500"} />
                <div>
                  <p className="text-[12px] font-extrabold text-white">User ID Tertentu</p>
                  <p className="text-[10px] text-slate-500 font-medium">Kirim spesifik ke satu member</p>
                </div>
              </div>
            </label>
          </div>

          {targetType === "user" && (
            <div className="animate-slide-up">
              <label className="block text-[11px] font-extrabold text-white mb-1.5 uppercase">User ID Target</label>
              <input
                type="text"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                placeholder="Masukkan User ID member (misal: cjxxxxxxxxx)"
                className="w-full px-3 py-2 text-[12px] rounded-lg border border-white/5 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-medium"
              />
            </div>
          )}
        </div>

        {/* CARD 2: PILIHAN KONTEN */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm space-y-5">
          <h2 className="text-[12px] font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider mb-2">
            Isi Kampanye Notifikasi
          </h2>

          {/* OPSI 1: PESAN TEKS */}
          <div className="border border-white/5 rounded-lg p-4 space-y-4">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={enableText}
                onChange={(e) => setEnableText(e.target.checked)}
                className="w-4 h-4 text-emerald-400 border-white/5 rounded focus:ring-emerald-500"
              />
              <span className="flex items-center gap-1.5 text-[12px] font-extrabold text-white">
                <MessageSquare size={15} className="text-emerald-400" />
                Kirim Pesan Teks
              </span>
            </label>

            {enableText && (
              <div className="space-y-3 pl-6 animate-slide-up">
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Judul Notifikasi</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Masukkan judul (misal: Info CuanFlix!)"
                    className="w-full px-3 py-2 text-[12px] rounded-lg border border-white/5 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Isi Pesan</label>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Tulis pesan lengkap yang ingin disampaikan ke pengguna..."
                    rows={3}
                    className="w-full px-3 py-2 text-[12px] rounded-lg border border-white/5 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-medium"
                  />
                </div>
              </div>
            )}
          </div>

          {/* OPSI 2: GAMBAR BANNER */}
          <div className="border border-white/5 rounded-lg p-4 space-y-4">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={enableImage}
                onChange={(e) => setEnableImage(e.target.checked)}
                className="w-4 h-4 text-emerald-400 border-white/5 rounded focus:ring-emerald-500"
              />
              <span className="flex items-center gap-1.5 text-[12px] font-extrabold text-white">
                <ImageIcon size={15} className="text-emerald-400" />
                Kirim Gambar / Banner Promo
              </span>
            </label>

            {enableImage && (
              <div className="space-y-3 pl-6 animate-slide-up">
                {/* Image Source Selection */}
                <div className="flex items-center gap-4 mb-3">
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-slate-300">
                    <input
                      type="radio"
                      name="imageSource"
                      checked={imageSource === "upload"}
                      onChange={() => setImageSource("upload")}
                      className="w-3.5 h-3.5 text-emerald-400 border-white/5 focus:ring-emerald-500"
                    />
                    Upload File Gambar
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-slate-300">
                    <input
                      type="radio"
                      name="imageSource"
                      checked={imageSource === "url"}
                      onChange={() => setImageSource("url")}
                      className="w-3.5 h-3.5 text-emerald-400 border-white/5 focus:ring-emerald-500"
                    />
                    Tempel URL Gambar
                  </label>
                </div>

                {imageSource === "upload" ? (
                  <div key="upload-container">
                    <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Pilih File Gambar</label>
                    <input
                      key="file-input"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="w-full text-[12px] text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-[11px] file:font-extrabold file:bg-emerald-500/100/100/100/100/10 file:text-emerald-400 hover:file:bg-emerald-500/100/100/100/100/15 cursor-pointer"
                    />
                    <p className="text-[9px] text-slate-500 font-semibold mt-1">
                      Mendukung format PNG, JPG, JPEG, WEBP, atau GIF (Maksimal 2MB)
                    </p>
                  </div>
                ) : (
                  <div key="url-container">
                    <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">URL Gambar</label>
                    <input
                      key="url-input"
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Masukkan tautan gambar (https://...)"
                      className="w-full px-3 py-2 text-[12px] rounded-lg border border-white/5 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-medium"
                    />
                  </div>
                )}

                {((imageSource === "upload" && filePreview) || (imageSource === "url" && imageUrl.trim())) && (
                  <div className="mt-2 bg-slate-900 border border-white/5 rounded-lg p-3 flex flex-col items-center justify-center min-h-[100px]">
                    <span className="text-[9px] font-extrabold text-slate-500 mb-2 uppercase">Live Preview Gambar</span>
                    <img
                      src={imageSource === "upload" ? filePreview : imageUrl}
                      alt="Banner Preview"
                      className="max-h-32 max-w-full rounded-lg object-contain border border-white/5 shadow-sm"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://placehold.co/600x300?text=Gambar+Tidak+Valid"
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* OPSI 3: BONUS SALDO */}
          <div className="border border-white/5 rounded-lg p-4 space-y-4">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={enableBonus}
                onChange={(e) => setEnableBonus(e.target.checked)}
                className="w-4 h-4 text-emerald-400 border-white/5 rounded focus:ring-emerald-500"
              />
              <span className="flex items-center gap-1.5 text-[12px] font-extrabold text-white">
                <Coins size={15} className="text-emerald-400" />
                Kirim Bonus Saldo
              </span>
            </label>

            {enableBonus && (
              <div className="space-y-3 pl-6 animate-slide-up">
                <div>
                   <label className="block text-[10px] font-extrabold text-slate-400 mb-1 uppercase">Nominal Bonus ($)</label>
                   <input
                     type="number"
                     value={bonusAmount}
                     onChange={(e) => setBonusAmount(e.target.value)}
                     placeholder="Masukkan nominal saldo (misal: 5000 untuk $5.00)"
                     className="w-full px-3 py-2 text-[12px] rounded-lg border border-white/5 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-extrabold"
                  />
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">
                    *Saldo target akan otomatis ditambahkan secara real-time dan dicatat dalam riwayat mutasi keuangan mereka.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SEND BUTTON */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 bg-emerald-500/100/100/100/100/100 hover:bg-emerald-600 text-white font-extrabold text-[13px] rounded-lg transition-all shadow-md shadow-emerald-500/20 disabled:opacity-50 cursor-pointer border-none"
          >
            <Send size={14} className={loading ? "animate-pulse" : ""} />
            {loading ? "Sedang Mengirim..." : "Kirim Kampanye Notifikasi"}
          </button>
        </div>
      </form>
    </div>
  )
}
