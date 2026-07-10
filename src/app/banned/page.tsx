"use client"

import { signOut } from "next-auth/react"
import { ShieldAlert, LogOut, MessageCircle } from "lucide-react"

export default function BannedPage() {
  const handleLogout = () => {
    signOut({ callbackUrl: "/login" })
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-red-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/3 w-64 h-64 rounded-full bg-purple-600/10 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md bg-[#141B2D]/80 backdrop-blur-xl border border-red-500/20 rounded-lg p-4 text-center shadow-[0_8px_32px_rgba(239,68,68,0.05)] relative z-10">
        <div className="inline-flex p-4 bg-red-500/100/100/100/100/100/100/10 rounded-full text-red-500 mb-6 animate-pulse">
          <ShieldAlert size={48} strokeWidth={1.8} />
        </div>

        <h1 className="text-2xl font-bold text-slate-100 mb-2">
          Akun Anda Ditangguhkan
        </h1>
        <p className="text-sm text-slate-400 mb-6">
          Sistem mendeteksi adanya pelanggaran terhadap syarat dan ketentuan layanan CuanFlix. Untuk menjaga integritas komunitas, akun Anda telah dibekukan secara permanen.
        </p>

        <div className="bg-[#0F1629] border border-[#1E2A45] rounded-lg p-4 mb-8 text-left">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
            Rekomendasi Tindakan
          </h2>
          <ul className="text-xs text-slate-300 space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-red-400 mt-0.5">•</span>
              <span>Pastikan Anda tidak melakukan spam, kecurangan pengerjaan tugas, atau eksploitasi bug.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-400 mt-0.5">•</span>
              <span>Hubungi tim dukungan kami melalui kontak email atau grup resmi jika Anda merasa ini adalah kesalahan.</span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={handleLogout}
            className="w-full py-3 px-4 rounded-lg font-semibold text-sm bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white shadow-lg shadow-red-950/20 hover:shadow-xl hover:shadow-red-950/30 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
          >
            <LogOut size={16} />
            Keluar Akun
          </button>
          
          <a
            href="https://t.me/cuanflix_support"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-lg font-semibold text-sm bg-[#1A2236] text-slate-300 border border-[#253350] hover:border-white/50 hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <MessageCircle size={16} />
            Hubungi Bantuan
          </a>
        </div>
      </div>

      <div className="absolute bottom-6 text-center text-[10px] text-slate-500 font-medium">
        © {new Date().getFullYear()} CuanFlix V2. Hak Cipta Dilindungi.
      </div>
    </div>
  )
}
