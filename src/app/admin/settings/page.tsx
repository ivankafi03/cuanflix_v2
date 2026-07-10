"use client"

import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { Upload, Image as ImageIcon, ShieldAlert, Sparkles, RefreshCw, FileImage } from "lucide-react"

export default function AdminSettingsPage() {
  const [logo, setLogo] = useState<string>("/api/system/logo")
  const [favicon, setFavicon] = useState<string>("/api/system/favicon")
  
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [faviconFile, setFaviconFile] = useState<File | null>(null)
  
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const [timestamp, setTimestamp] = useState<number>(Date.now())

  // Validation settings
  const LOGO_MIN_KB = 5
  const LOGO_MAX_MB = 2
  const FAVICON_MIN_KB = 1
  const FAVICON_MAX_MB = 1

  useEffect(() => {
    // Bust cache by adding timestamp
    setLogo(`/api/system/logo?t=${timestamp}`)
    setFavicon(`/api/system/favicon?t=${timestamp}`)
  }, [timestamp])

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Pre-validation on client side
    const sizeInKB = file.size / 1024
    const sizeInMB = file.size / (1024 * 1024)

    if (sizeInKB < LOGO_MIN_KB) {
      toast.error(`File logo terlalu kecil! Minimal ukuran adalah ${LOGO_MIN_KB} KB.`)
      return
    }

    if (sizeInMB > LOGO_MAX_MB) {
      toast.error(`File logo terlalu besar! Maksimal ukuran adalah ${LOGO_MAX_MB} MB.`)
      return
    }

    const allowedTypes = ["image/png", "image/svg+xml", "image/jpeg", "image/jpg"]
    const isSvg = file.name.endsWith(".svg")
    if (!allowedTypes.includes(file.type) && !isSvg) {
      toast.error("Format logo tidak didukung! Gunakan PNG, SVG, atau JPG/JPEG.")
      return
    }

    setLogoFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setLogoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleFaviconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Pre-validation on client side
    const sizeInKB = file.size / 1024
    const sizeInMB = file.size / (1024 * 1024)

    if (sizeInKB < FAVICON_MIN_KB) {
      toast.error(`File favicon terlalu kecil! Minimal ukuran adalah ${FAVICON_MIN_KB} KB.`)
      return
    }

    if (sizeInMB > FAVICON_MAX_MB) {
      toast.error(`File favicon terlalu besar! Maksimal ukuran adalah ${FAVICON_MAX_MB} MB.`)
      return
    }

    const allowedTypes = ["image/x-icon", "image/png", "image/vnd.microsoft.icon"]
    const isIcoOrPng = file.name.endsWith(".ico") || file.name.endsWith(".png")
    if (!allowedTypes.includes(file.type) && !isIcoOrPng) {
      toast.error("Format favicon tidak didukung! Gunakan ICO atau PNG.")
      return
    }

    setFaviconFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setFaviconPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    if (!logoFile && !faviconFile) {
      toast.error("Tidak ada file logo atau favicon baru yang dipilih untuk diunggah.")
      return
    }

    setLoading(true)
    const formData = new FormData()
    if (logoFile) formData.append("logo", logoFile)
    if (faviconFile) formData.append("favicon", faviconFile)

    try {
      const res = await fetch("/api/admin/system-settings", {
        method: "POST",
        body: formData,
      })

      const data = await res.json()

      if (res.ok) {
        toast.success("Pengaturan logo/favicon berhasil diperbarui!")
        
        // Reset previews and files
        setLogoFile(null)
        setFaviconFile(null)
        setLogoPreview(null)
        setFaviconPreview(null)
        
        // Reload system images by changing timestamp
        setTimestamp(Date.now())
      } else {
        toast.error(data.message || "Gagal memperbarui pengaturan logo/favicon.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan jaringan saat mengunggah file.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20 animate-fade-in select-none">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-extrabold text-white tracking-tight">Pengaturan Logo & Favicon</h1>
        <p className="text-[13px] text-slate-400 mt-1 font-medium">
          Kelola aset visual utama CuanFlix. Perubahan yang disimpan akan langsung diterapkan ke seluruh halaman website.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* LOGO CONFIGURATION CARD */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm bg-batik flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-[12px] font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider">
                🖼️ Logo Platform Utama
              </h2>
              <span className="text-[9px] font-extrabold bg-emerald-500/100/100/100/100/10 text-emerald-400 px-2 py-0.5 rounded-lg border border-emerald-500/15">
                RECOMMENDED
              </span>
            </div>

            {/* Preview Box */}
            <div className="bg-slate-900/50 border border-emerald-500/10 rounded-lg p-4 mb-5 flex flex-col items-center justify-center min-h-[160px] relative overflow-hidden">
              {logoPreview ? (
                <div className="text-center">
                  <img src={logoPreview} alt="Logo Preview" className="max-h-24 max-w-full object-contain mb-2 rounded-lg" />
                  <span className="text-[10px] text-emerald-400 font-extrabold bg-emerald-500/100/100/100/100/10 px-2 py-0.5 rounded-md">Pratinjau Baru</span>
                </div>
              ) : (
                <div className="text-center">
                  <img src={logo} alt="Current Logo" className="max-h-24 max-w-full object-contain mb-2" />
                  <span className="text-[10px] text-slate-500 font-bold">Logo Aktif Saat Ini</span>
                </div>
              )}
            </div>

            {/* Specifications Guidelines */}
            <div className="bg-emerald-500/100/100/100/100/10/30 border border-emerald-500/10 rounded-lg p-4 text-[11px] leading-relaxed text-slate-300 mb-5">
              <h4 className="font-extrabold text-white mb-2 flex items-center gap-1"><Sparkles size={12} className="text-emerald-400" /> Panduan Ukuran & Format Logo:</h4>
              <ul className="list-disc pl-4 space-y-1 font-semibold text-slate-400">
                <li><span className="text-slate-200">Format:</span> PNG (Latar transparan) atau SVG. JPG diperbolehkan namun tidak disarankan.</li>
                <li><span className="text-slate-200">Resolusi:</span> Rekomendasi rasio square/kotak <span className="text-emerald-400">512 x 512 piksel</span> (minimal 128x128px).</li>
                <li><span className="text-slate-200">Ukuran File:</span> Minimal <span className="text-emerald-400">5 KB</span>, Maksimal <span className="text-emerald-400">2 MB</span>.</li>
                <li><span className="text-slate-200">Alasan:</span> Menjaga kualitas gambar agar tidak blur di perangkat layar Retina/High-DPI sekaligus memastikan load page tetap cepat.</li>
              </ul>
            </div>
          </div>

          {/* Upload Button Input */}
          <div className="relative">
            <input
              type="file"
              id="logo-upload-input"
              accept=".png,.svg,.jpg,.jpeg"
              onChange={handleLogoChange}
              className="hidden"
            />
            <label
              htmlFor="logo-upload-input"
              className="w-full h-11 border border-white/5 rounded-lg hover:border-emerald-300 bg-slate-900 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/10/20 cursor-pointer flex items-center justify-center gap-2 text-[12px] font-extrabold text-white transition-colors shadow-sm"
            >
              <Upload size={14} className="text-emerald-400" />
              <span>{logoFile ? "Ubah Logo Terpilih" : "Pilih File Logo"}</span>
            </label>
            {logoFile && (
              <p className="text-[10px] text-emerald-400 font-semibold mt-1.5 text-center truncate">
                Terpilih: {logoFile.name} ({(logoFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
        </div>

        {/* FAVICON CONFIGURATION CARD */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm bg-batik flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-[12px] font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider">
                🎯 Icon Favicon Browser
              </h2>
              <span className="text-[9px] font-extrabold bg-blue-500/100/100/100/100/10 text-blue-400 px-2 py-0.5 rounded-lg border border-blue-500/20/30">
                REQUIRED
              </span>
            </div>

            {/* Preview Box */}
            <div className="bg-slate-900/50 border border-emerald-500/10 rounded-lg p-4 mb-5 flex flex-col items-center justify-center min-h-[160px] relative overflow-hidden">
              {faviconPreview ? (
                <div className="text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-lg border border-emerald-500/15 p-2.5 bg-slate-900 shadow-sm flex items-center justify-center mb-2">
                    <img src={faviconPreview} alt="Favicon Preview" className="w-full h-full object-contain" />
                  </div>
                  <span className="text-[10px] text-emerald-400 font-extrabold bg-emerald-500/100/100/100/100/10 px-2 py-0.5 rounded-md">Pratinjau Baru</span>
                </div>
              ) : (
                <div className="text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-lg border border-emerald-500/15 p-2.5 bg-slate-900 shadow-sm flex items-center justify-center mb-2">
                    <img src={favicon} alt="Current Favicon" className="w-full h-full object-contain" />
                  </div>
                  <span className="text-[10px] text-slate-500 font-bold">Favicon Aktif Saat Ini</span>
                </div>
              )}
            </div>

            {/* Specifications Guidelines */}
            <div className="bg-emerald-500/100/100/100/100/10/30 border border-emerald-500/10 rounded-lg p-4 text-[11px] leading-relaxed text-slate-300 mb-5">
              <h4 className="font-extrabold text-white mb-2 flex items-center gap-1"><Sparkles size={12} className="text-emerald-400" /> Panduan Ukuran & Format Favicon:</h4>
              <ul className="list-disc pl-4 space-y-1 font-semibold text-slate-400">
                <li><span className="text-slate-200">Format:</span> Format `.ico` (standar) atau `.png` transparan.</li>
                <li><span className="text-slate-200">Resolusi:</span> Rekomendasi square <span className="text-emerald-400">32 x 32 piksel</span> atau <span className="text-emerald-400">64 x 64 piksel</span>.</li>
                <li><span className="text-slate-200">Ukuran File:</span> Minimal <span className="text-emerald-400">1 KB</span>, Maksimal <span className="text-emerald-400">1 MB</span>.</li>
                <li><span className="text-slate-200">Alasan:</span> Favicon tampil di tab browser dalam resolusi sangat kecil (biasanya 16x16px), sehingga file harus berukuran kecil agar termuat secara instan.</li>
              </ul>
            </div>
          </div>

          {/* Upload Button Input */}
          <div className="relative">
            <input
              type="file"
              id="favicon-upload-input"
              accept=".ico,.png"
              onChange={handleFaviconChange}
              className="hidden"
            />
            <label
              htmlFor="favicon-upload-input"
              className="w-full h-11 border border-white/5 rounded-lg hover:border-emerald-300 bg-slate-900 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/10/20 cursor-pointer flex items-center justify-center gap-2 text-[12px] font-extrabold text-white transition-colors shadow-sm"
            >
              <Upload size={14} className="text-emerald-400" />
              <span>{faviconFile ? "Ubah Favicon Terpilih" : "Pilih File Favicon"}</span>
            </label>
            {faviconFile && (
              <p className="text-[10px] text-emerald-400 font-semibold mt-1.5 text-center truncate">
                Terpilih: {faviconFile.name} ({(faviconFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
        </div>

      </div>

      {/* Warning Box */}
      {(logoFile || faviconFile) && (
        <div className="bg-amber-500/100/100/100/100/10 border border-amber-500/20/40 rounded-lg p-4 text-[12px] leading-relaxed text-amber-800 mt-6 flex items-start gap-3 animate-fade-in">
          <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="font-extrabold block mb-0.5">Konfirmasi Perubahan</strong>
            <p className="font-semibold text-amber-900/80">
              Anda telah memilih aset visual baru. Setelah disimpan, logo/favicon yang baru akan langsung aktif dan menggantikan versi lama di seluruh website. Pengguna lain mungkin perlu me-refresh halaman (atau menghapus cache browser) untuk melihat pembaruan.
            </p>
          </div>
        </div>
      )}

      {/* Save Action Bar */}
      <div className="mt-8 flex justify-end gap-3">
        {(logoFile || faviconFile) && (
          <button
            onClick={() => {
              setLogoFile(null)
              setFaviconFile(null)
              setLogoPreview(null)
              setFaviconPreview(null)
            }}
            disabled={loading}
            className="px-5 h-11 text-[12px] font-extrabold rounded-lg border border-white/5 bg-slate-900 hover:bg-slate-900 text-slate-300 transition-colors cursor-pointer flex items-center justify-center"
          >
            Batal
          </button>
        )}
        <button
          onClick={handleSave}
          disabled={loading || (!logoFile && !faviconFile)}
          className="px-6 h-11 text-[12px] font-extrabold rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white hover:shadow-md transition-all shadow-sm cursor-pointer border-none flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <RefreshCw size={14} className="animate-spin" />
              <span>Mengunggah...</span>
            </>
          ) : (
            <>
              <span>Simpan Perubahan</span>
            </>
          )}
        </button>
      </div>

    </div>
  )
}
