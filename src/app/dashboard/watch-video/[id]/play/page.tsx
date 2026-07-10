"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { 
  ArrowLeft, Play, Film,
  Share2, Copy, Check
} from "lucide-react"
import toast from "react-hot-toast"

interface Movie {
  id: string
  title: string
  thumbnail: string | null
  synopsis: string | null
  videoUrl: string | null
  downloadUrl: string | null
  director: string | null
  actors: string | null
  genre: string | null
  duration: string | null
  quality: string | null
  releaseDate: string | null
  blogspotUrl: string | null
  imdbId: string | null
  tmdbId: number | null
  isVip?: boolean
  hasClaimedToday?: boolean
  isTester?: boolean
  createdAt: string
}

function decodeUrl(obfuscated: string): string {
  if (!obfuscated) return ""
  try {
    const binary = atob(obfuscated)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i) ^ 42 // XOR key 42
    }
    return new TextDecoder('utf-8').decode(bytes)
  } catch (e) {
    console.error("Decoding error:", e)
    return ""
  }
}

export default function MoviePlayerPage() {
  const { id } = useParams()
  const router = useRouter()
  const [movie, setMovie] = useState<Movie | null>(null)
  const [loading, setLoading] = useState(true)
  const [decodedVideoUrl, setDecodedVideoUrl] = useState("")
  const [decodedDownloadUrl, setDecodedDownloadUrl] = useState("")

  // VIP & referral sharing states
  const [userProfile, setUserProfile] = useState<any>(null)
  const [claimingReward, setClaimingReward] = useState(false)
  const [copied, setCopied] = useState(false)

  // 3D Tilt & Mobile Touch Interaction
  const [isHovered, setIsHovered] = useState(false)
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({
    transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
    transition: "transform 0.5s ease"
  })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsHovered(true)
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const xPct = x / rect.width - 0.5
    const yPct = y / rect.height - 0.5
    
    // Tilt max 15 degrees
    const rotateX = yPct * -15
    const rotateY = xPct * 15
    
    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`,
      transition: "transform 0.05s ease-out"
    })
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    setTiltStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
      transition: "transform 0.5s ease"
    })
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsHovered(true)
    const rect = e.currentTarget.getBoundingClientRect()
    const touch = e.touches[0]
    if (!touch) return
    const x = touch.clientX - rect.left
    const y = touch.clientY - rect.top
    const xPct = Math.max(0, Math.min(rect.width, x)) / rect.width - 0.5
    const yPct = Math.max(0, Math.min(rect.height, y)) / rect.height - 0.5
    
    const rotateX = yPct * -15
    const rotateY = xPct * 15
    
    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`,
      transition: "transform 0.05s ease-out"
    })
  }

  const handleTouchEnd = () => {
    setIsHovered(false)
    setTiltStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
      transition: "transform 0.5s ease"
    })
  }

  // Security 1: Block Right Click
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      toast.error("Fitur klik kanan dinonaktifkan pada halaman ini.")
    }
    document.addEventListener("contextmenu", handleContextMenu)
    return () => document.removeEventListener("contextmenu", handleContextMenu)
  }, [])

  // Security 2: Block DevTools Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F12") {
        e.preventDefault()
        toast.error("DevTools dinonaktifkan.")
        return
      }
      if (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J" || e.key === "C" || e.key === "i" || e.key === "j" || e.key === "c")) {
        e.preventDefault()
        toast.error("Inspect Element dinonaktifkan.")
        return
      }
      if (e.ctrlKey && (e.key === "U" || e.key === "u")) {
        e.preventDefault()
        toast.error("Source view dinonaktifkan.")
        return
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Load User Profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/user/profile')
        if (res.ok) {
          const data = await res.json()
          setUserProfile(data)
        }
      } catch (err) {
        console.error("Failed to load user profile:", err)
      }
    }
    fetchProfile()
  }, [])

  // Load Movie Details
  useEffect(() => {
    if (!id) return

    const fetchMovieDetail = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/user/movies/${id}`)
        if (!res.ok) {
          if (res.status === 404) {
            toast.error("Film tidak ditemukan")
            router.push('/dashboard/watch-video')
            return
          }
          throw new Error("Gagal memuat informasi film")
        }
        const data = await res.json()
        
        // Access security check: if not VIP and not Tester, redirect to Details page
        const hasAccess = data.isVip || data.isTester
        if (!hasAccess) {
          toast.error("Akses ditolak. VIP Pass diperlukan.")
          router.replace(`/dashboard/watch-video/${data.id}`)
          return
        }

        setMovie(data)
        
        // Decode URLs securely in-memory
        if (data.videoUrl) {
          setDecodedVideoUrl(decodeUrl(data.videoUrl))
        }
        if (data.downloadUrl) {
          setDecodedDownloadUrl(decodeUrl(data.downloadUrl))
        }
      } catch (error: any) {
        toast.error(error.message || "Terjadi kesalahan")
      } finally {
        setLoading(false)
      }
    }

    fetchMovieDetail()
  }, [id, router])

  const handleClaimReward = async () => {
    if (!movie) return

    setClaimingReward(true)
    try {
      const res = await fetch('/api/user/movies/claim-reward', {
        method: 'POST'
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || "Bonus saldo ditambahkan!")
        setMovie(prev => prev ? { ...prev, hasClaimedToday: true } : null)
      } else {
        toast.error(data.message || "Gagal mengklaim bonus harian")
      }
    } catch (err) {
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setClaimingReward(false)
    }
  }

  const handleCopyLink = () => {
    if (!movie || !userProfile) return
    const shareUrl = `${window.location.origin}/dashboard/watch-video/${movie.id}?ref=${userProfile.referralCode}`
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    toast.success("Link referral film disalin ke papan klip!")
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-3">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin shrink-0" />
        <span className="text-sm text-slate-400 font-semibold">Menyiapkan pemutar video CuanFlix...</span>
      </div>
    )
  }

  if (!movie) return null

  return (
    <div className="p-4 sm:p-4 max-w-5xl mx-auto space-y-6 select-none">
      
      {/* BACK NAVIGATION */}
      <Link 
        href={`/dashboard/watch-video/${movie.id}`}
        className="inline-flex items-center gap-2 text-slate-400 hover:text-emerald-400 no-underline font-bold text-xs sm:text-sm transition-colors"
      >
        <ArrowLeft size={16} />
        Kembali ke Detail Film
      </Link>

      {/* GOOGLE DRIVE REDIRECT CARD (Premium Glassmorphic Style, No Emojis) */}
      <div className="bg-slate-950 text-white rounded-lg border border-emerald-500/10 p-4 sm:p-10 shadow-xl relative overflow-hidden">
        {/* Background glow decoration */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center gap-4 sm:gap-4 max-w-3xl mx-auto">
          {/* Movie Poster Thumbnail (with 3D Tilt & Mobile Sway Effect) */}
          {movie.thumbnail && (
            <div className="w-36 sm:w-44 shrink-0 flex justify-center">
              <style dangerouslySetInnerHTML={{__html: `
                @keyframes idleSway {
                  0%, 100% {
                    transform: perspective(1000px) rotateX(-2deg) rotateY(-3deg) scale3d(1, 1, 1);
                  }
                  50% {
                    transform: perspective(1000px) rotateX(2deg) rotateY(3deg) scale3d(1, 1, 1);
                  }
                }
                .idle-sway-animate {
                  animation: idleSway 5s ease-in-out infinite;
                }
              `}} />
              <div 
                className={`w-full rounded-lg overflow-hidden border border-emerald-500/20 shadow-lg cursor-pointer ${
                  !isHovered ? 'idle-sway-animate' : ''
                }`}
                style={isHovered ? tiltStyle : { transition: "transform 0.5s ease" }}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onTouchMove={handleTouchMove}
                onTouchStart={() => setIsHovered(true)}
                onTouchEnd={handleTouchEnd}
              >
                <img 
                  src={movie.thumbnail} 
                  alt={movie.title} 
                  className="w-full h-auto object-cover pointer-events-none select-none"
                />
              </div>
            </div>
          )}

          <div className="flex-1 text-center md:text-left space-y-4">
            <div className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-emerald-500/100/100/100/100/100/100/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-wider">
              Pemutaran Film Eksternal
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
              {movie.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-semibold">
              Untuk kualitas streaming terbaik tanpa kendala pemutaran, Anda akan diarahkan langsung ke Google Drive resmi kami.
            </p>
            
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
              {movie.imdbId ? (
                <a
                  href={`https://vidsrc.to/embed/movie/${movie.imdbId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg font-black text-xs bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all no-underline w-full sm:w-auto"
                >
                  <Play size={15} className="fill-white" />
                  Mulai Nonton Film
                </a>
              ) : decodedVideoUrl ? (
                <a
                  href={decodedVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg font-black text-xs bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all no-underline w-full sm:w-auto"
                >
                  <Play size={15} className="fill-white" />
                  Tonton di Google Drive
                </a>
              ) : (
                <div className="bg-red-500/100/100/100/100/100/100/10 border border-red-500/20 rounded-lg p-3.5 text-red-400 text-xs font-bold w-full">
                  Link streaming Google Drive belum tersedia untuk film ini. Silakan hubungi admin.
                </div>
              )}
            </div>
            
            <p className="text-[10px] text-slate-400 font-bold">
              Setelah selesai menonton, silakan kembali ke halaman ini untuk mengklaim saldo reward menonton Anda.
            </p>
          </div>
        </div>
      </div>

      {/* DAILY WATCH REWARD CLAIM CARD (No Emojis) */}
      {movie.isVip && (
        <div className="bg-slate-900 rounded-lg border border-emerald-500/15 p-4 sm:p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xs sm:text-sm font-black text-white uppercase tracking-wide">
              Hadiah Nonton Film Harian
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-400 font-semibold leading-relaxed">
              {movie.hasClaimedToday 
                ? "Hadiah menonton hari ini sudah diklaim. Kembali lagi besok untuk mengklaim reward Anda berikutnya."
                : "Anda berhak mengklaim reward menonton film hari ini ke saldo akun Anda."}
            </p>
          </div>

          {!movie.hasClaimedToday && (
            <button
              onClick={handleClaimReward}
              disabled={claimingReward}
              className="px-6 py-3 rounded-lg font-black text-xs bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-md shadow-emerald-600/15 shrink-0"
            >
              {claimingReward ? "Memproses..." : "Klaim Saldo Nonton Film"}
            </button>
          )}
        </div>
      )}

      {/* SHARE TO EARN CARD (No Emojis, USD display) */}
      {movie.isVip && userProfile && (
        <div className="bg-gradient-to-br from-emerald-950 to-emerald-900 text-white rounded-lg border border-amber-400/10 p-4 sm:p-4 shadow-md space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/100/100/100/100/100/100/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
              <Share2 size={20} />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-amber-400 uppercase tracking-wide">
                Bagikan & Dapatkan Saldo Tambahan
              </h3>
              <p className="text-[10px] sm:text-xs text-gray-300 font-semibold leading-relaxed">
                Sebarkan link referral film ini ke teman Anda. Dapatkan tambahan saldo komisi sebesar $0.20 untuk setiap pendaftaran baru dari link referral Anda.
              </p>
            </div>
          </div>
          
          <div className="flex gap-2 bg-emerald-900/50 p-2.5 rounded-lg border border-emerald-800">
            <input
              type="text"
              readOnly
              value={`${window.location.origin}/dashboard/watch-video/${movie.id}?ref=${userProfile.referralCode}`}
              className="flex-1 bg-transparent text-[11px] font-mono outline-none text-emerald-300 px-2 overflow-x-auto"
            />
            <button
              onClick={handleCopyLink}
              className="px-4 py-2 rounded-lg text-xs font-black bg-amber-400 hover:bg-amber-500/100/100/100/100/100/100 text-white flex items-center gap-1.5 shrink-0 transition-all active:scale-[0.95]"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Disalin!" : "Salin Link"}
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
