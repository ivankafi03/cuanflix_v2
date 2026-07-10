"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { 
  ArrowLeft, Play, Clock, Calendar, Film,
  User, Award, Lock, Gift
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

export default function MovieDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const [movie, setMovie] = useState<Movie | null>(null)
  const [loading, setLoading] = useState(true)
  const [userProfile, setUserProfile] = useState<any>(null)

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
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.04, 1.04, 1.04)`,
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
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.04, 1.04, 1.04)`,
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
        setMovie(data)
      } catch (error: any) {
        toast.error(error.message || "Terjadi kesalahan")
      } finally {
        setLoading(false)
      }
    }

    fetchMovieDetail()
  }, [id, router])

  const handlePlayClick = () => {
    if (!movie) return

    const hasAccess = movie.isVip || movie.isTester
    if (hasAccess) {
      router.push(`/dashboard/watch-video/${movie.id}/play`)
    } else {
      toast.error("Akses VIP Pass diperlukan untuk memutar film ini.")
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-3">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin shrink-0" />
        <span className="text-sm text-slate-400 font-semibold">Memuat detail film...</span>
      </div>
    )
  }

  if (!movie) return null

  const hasAccess = movie.isVip || movie.isTester

  return (
    <div className="p-4 sm:p-4 max-w-5xl mx-auto space-y-6 select-none">
      
      {/* BACK NAVIGATION */}
      <Link 
        href="/dashboard/watch-video"
        className="inline-flex items-center gap-2 text-slate-400 hover:text-emerald-400 no-underline font-bold text-xs sm:text-sm transition-colors"
      >
        <ArrowLeft size={16} />
        Kembali ke Katalog
      </Link>

      {/* MAIN CONTAINER */}
      <div className="bg-slate-900 rounded-lg border border-emerald-500/15 p-4 sm:p-4 shadow-sm">
        
        <div className="flex flex-col md:flex-row gap-4 sm:gap-4 mb-6">
          {/* Left Column: Movie Poster (with 3D Tilt & Mobile Sway Effect) */}
          {movie.thumbnail && (
            <div className="w-full md:w-64 shrink-0 flex justify-center">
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
                className={`aspect-[2/3] w-full max-w-[260px] md:max-w-none rounded-lg overflow-hidden border border-emerald-500/10 shadow-lg cursor-pointer ${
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
                  className="w-full h-full object-cover object-center pointer-events-none select-none"
                />
              </div>
            </div>
          )}

          {/* Right Column: Title and Details */}
          <div className="flex-1 space-y-6 min-w-0">
            {/* Title & Metadata */}
            <div className="space-y-2.5">
              <h1 className="text-xl sm:text-3xl font-black text-white leading-tight">
                {movie.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-xs font-bold text-slate-500">
                <span className="bg-emerald-500/100/100/100/100/100/100 text-white px-2 py-0.5 rounded font-black text-[10px] uppercase">
                  {movie.quality || 'HD'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1"><Clock size={12} /> {movie.duration || 'N/A'}</span>
                <span>•</span>
                <span className="flex items-center gap-1"><Calendar size={12} /> {movie.releaseDate || 'N/A'}</span>
                <span>•</span>
                <span className="truncate max-w-[120px]">{movie.genre}</span>
              </div>
            </div>

            {/* VIP BENEFITS SALES BLOCK (No Emojis) */}
            <div className="bg-slate-950 rounded-lg border border-amber-500/20 p-4 space-y-4 text-white">
              <h3 className="text-sm font-black text-amber-400 uppercase tracking-wide">
                Akses Film Premium CuanFlix
              </h3>
              
              {movie.isVip ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300 font-semibold leading-relaxed">
                    Sebagai member VIP, Anda memiliki akses penuh ke film ini. Silakan klik tombol putar di bagian bawah halaman untuk menonton dan mengklaim saldo reward menonton Anda.
                  </p>
                  <div className="pt-1">
                    <Link
                      href="/dashboard/vip"
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg font-black text-xs bg-slate-900 hover:bg-black text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-400/50 shadow-md shadow-amber-500/5 no-underline transition-all active:scale-[0.98]"
                    >
                      Kelola / Perpanjang VIP Pass
                    </Link>
                  </div>
                </div>
              ) : movie.isTester ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300 font-semibold leading-relaxed">
                    Anda dapat mencoba menonton film ini secara gratis dalam mode uji coba. Hanya dengan menonton film ini, Anda bisa mendapatkan cuan langsung sebesar $0.50.
                  </p>
                  <p className="text-[11px] text-amber-400 font-bold">
                    Aktifkan status VIP untuk membuka seluruh koleksi film box office dan dapatkan reward saldo tambahan langsung ke akun Anda hanya dengan menonton film.
                  </p>
                  <div className="pt-1">
                    <Link
                      href="/dashboard/vip"
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg font-black text-xs bg-slate-900 hover:bg-black text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-400/50 shadow-md shadow-amber-500/5 no-underline transition-all active:scale-[0.98]"
                    >
                      Aktifkan VIP Pass Sekarang
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300 font-semibold leading-relaxed">
                    Film ini memerlukan akses VIP Pass. Aktifkan status VIP untuk membuka seluruh koleksi film box office dan dapatkan reward saldo sebesar $0.50 langsung ke akun Anda hanya dengan menonton film.
                  </p>
                  <div className="pt-1">
                    <Link
                      href="/dashboard/vip"
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg font-black text-xs bg-slate-900 hover:bg-black text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-400/50 shadow-md shadow-amber-500/5 no-underline transition-all active:scale-[0.98]"
                    >
                      Aktifkan VIP Pass Sekarang
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Synopsis, Director & Actors */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-emerald-50/60">
              <div className="md:col-span-2 space-y-2">
                <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                  <Film size={15} />
                  Sinopsis Film
                </h3>
                <p className="text-[12px] sm:text-[13px] text-slate-400 leading-relaxed font-semibold">
                  {movie.synopsis || "Tidak ada sinopsis untuk film ini."}
                </p>
              </div>

              <div className="space-y-4 bg-emerald-500/100/100/100/100/100/10/30 p-4 rounded-lg border border-emerald-500/20/10">
                <div className="space-y-1">
                  <h4 className="text-[11px] font-black text-emerald-200 uppercase tracking-wider flex items-center gap-1">
                    <User size={12} />
                    Sutradara
                  </h4>
                  <p className="text-[12px] text-slate-300 font-extrabold">
                    {movie.director || "Tidak Diketahui"}
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="text-[11px] font-black text-emerald-200 uppercase tracking-wider flex items-center gap-1">
                    <Award size={12} />
                    Pemain Utama
                  </h4>
                  <p className="text-[12px] text-slate-300 font-bold leading-normal">
                    {movie.actors || "Tidak Diketahui"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PLAY BANNER AT THE BOTTOM */}
        <div 
          className="relative rounded-lg overflow-hidden aspect-[2.4] w-full bg-slate-950 border border-emerald-500/10 shadow-md group flex items-center justify-center"
        >
          {/* Background Poster */}
          {movie.thumbnail && (
            <div className="absolute inset-0">
              <img 
                src={movie.thumbnail} 
                alt={movie.title} 
                className="w-full h-full object-cover object-center opacity-25 filter blur-xs"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
            </div>
          )}

          {/* Central Play Button */}
          <div className="relative z-10 flex flex-col items-center gap-3">
            <button
              onClick={handlePlayClick}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                hasAccess 
                  ? "bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 text-white hover:scale-105 active:scale-95 shadow-lg shadow-emerald-500/20" 
                  : "bg-gray-700 text-slate-500 cursor-not-allowed border border-gray-600"
              }`}
              title={hasAccess ? "Putar Film" : "Akses Terkunci"}
            >
              {hasAccess ? (
                <Play size={26} className="fill-white ml-1" />
              ) : (
                <Lock size={24} />
              )}
            </button>
            <span className={`text-xs font-black uppercase tracking-wider ${hasAccess ? 'text-emerald-400' : 'text-slate-500'}`}>
              {hasAccess ? "Mulai Menonton" : "Akses Terkunci"}
            </span>
          </div>
        </div>

      </div>

    </div>
  )
}
