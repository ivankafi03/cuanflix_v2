"use client"
import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { User, Mail, Lock, Camera, Edit3, X, Upload } from "lucide-react"

export function ProfileForm({ initialUser }: { initialUser: any }) {
  const router = useRouter()
  const { update: updateSession } = useSession()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  
  const [form, setForm] = useState({
    name: initialUser.name || "",
    email: initialUser.email || "",
    password: ""
  })
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>(
    initialUser.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"
  )

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    
    try {
      const formData = new FormData()
      formData.append("name", form.name)
      formData.append("email", form.email)
      
      if (form.password.trim()) {
        formData.append("password", form.password)
      }
      
      if (selectedFile) {
        formData.append("avatarFile", selectedFile)
      }

      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        body: formData
      })
      
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.message || "Gagal memperbarui profil")
      } else {
        toast.success("Profil berhasil diperbarui!")
        setForm(p => ({ ...p, password: "" }))
        setEditing(false)
        setSelectedFile(null)
        // Force refresh the NextAuth session so avatar/name update immediately
        await updateSession()
        router.refresh()
      }
    } catch {
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setLoading(false)
    }
  }

  const labelStyle = { 
    fontSize: '10px', 
    fontWeight: 700, 
    color: '#94a3b8', 
    textTransform: 'uppercase' as const, 
    letterSpacing: '0.8px', 
    marginBottom: '5px', 
    display: 'block', 
    paddingLeft: '4px' 
  }

  return (
    <div className="bg-slate-900 border border-white/5 rounded-t-md rounded-b-none md:rounded-md p-4 flex flex-col gap-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div 
            onClick={() => editing && fileInputRef.current?.click()}
            className={`relative w-20 h-20 rounded-full border-2 border-[#059669]/30 overflow-hidden shrink-0 select-none ${
              editing ? "cursor-pointer hover:opacity-90" : ""
            }`}
          >
            <img 
              src={previewUrl} 
              alt={form.name} 
              className="w-full h-full object-cover"
            />
            {editing && (
              <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white text-[9px] font-extrabold gap-1">
                <Camera size={16} />
                <span>Ubah</span>
              </div>
            )}
          </div>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />

          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h2 className="text-lg font-extrabold text-white">{form.name}</h2>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                initialUser.role === "ADMIN" ? "bg-red-500/100/100/100/10 text-red-400" : "bg-slate-900 text-[#059669]"
              }`}>
                {initialUser.role === "ADMIN" ? "Admin" : "Member"}
              </span>
            </div>
            <p className="text-xs text-slate-400">{form.email}</p>
            {initialUser.level && initialUser.role !== "ADMIN" && (
              <div className="mt-2 inline-block bg-amber-500/100/100/100/10 text-amber-500 border border-amber-500/20 rounded-full px-3 py-0.5 text-[10px] font-bold tracking-wide">
                {initialUser.level.name}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={() => {
            setEditing(!editing)
            if (!editing) {
              // Reset file preview if entering edit mode
              setPreviewUrl(initialUser.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80")
              setSelectedFile(null)
            }
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 border rounded-lg text-xs font-bold transition-all cursor-pointer ${
            editing 
              ? "border-red-500/30 text-red-400 bg-red-500/100/100/100/10 hover:bg-red-500/100/100/100/100/100/100/15" 
              : "border-white/5 text-emerald-400 bg-slate-950 hover:bg-slate-900"
          }`}
        >
          {editing ? (
            <>
              <X size={14} />
              <span>Batal</span>
            </>
          ) : (
            <>
              <Edit3 size={14} />
              <span>Edit Profil</span>
            </>
          )}
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="border-t border-white/5 pt-6 flex flex-col gap-4">
          {/* Custom Gallery Upload Button */}
          <div className="flex flex-col gap-2 max-w-md">
            <label style={labelStyle}>Foto Profil Baru</label>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 w-full md:w-auto px-4 py-3 border border-dashed border-white/5 rounded-lg bg-slate-950 hover:bg-slate-950/80 transition-colors cursor-pointer text-xs font-bold text-emerald-400"
            >
              <Upload size={15} />
              <span>Pilih Foto dari Galeri</span>
            </button>
            {selectedFile && (
              <span className="text-[10px] text-slate-400 font-semibold mt-1">
                Berkas terpilih: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label style={labelStyle}>Nama Lengkap</label>
              <div className="relative">
                <User size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input 
                  type="text" 
                  value={form.name} 
                  required
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2 border border-white/5 rounded-lg text-xs bg-slate-950 text-white outline-none focus:border-[#10b981] font-medium"
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Email</label>
              <div className="relative">
                <Mail size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input 
                  type="email" 
                  value={form.email} 
                  required
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2 border border-white/5 rounded-lg text-xs bg-slate-950 text-white outline-none focus:border-[#10b981] font-medium"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label style={labelStyle}>Password Baru <span className="font-normal text-[9px] text-slate-500 lowercase">(kosongkan jika tidak ingin diubah)</span></label>
              <div className="relative">
                <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input 
                  type="password" 
                  placeholder="Min. 6 karakter"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2 border border-white/5 rounded-lg text-xs bg-slate-950 text-white outline-none focus:border-[#10b981] font-medium"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full md:w-auto self-end px-5 py-2.5 bg-gradient-to-r from-[#10b981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white font-bold text-xs rounded-lg shadow-md shadow-[#059669]/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>
      )}
    </div>
  )
}
