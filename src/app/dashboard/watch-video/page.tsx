"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { 
  Play, Search, Film, Clock, Calendar, ShieldAlert,
  ChevronRight, Award, Flame, Star
} from "lucide-react"
import toast from "react-hot-toast"

interface Movie {
  id: string
  title: string
  thumbnail: string | null
  synopsis: string | null
  genre: string | null
  duration: string | null
  quality: string | null
  releaseDate: string | null
  director: string | null
  actors: string | null
  isTester?: boolean
}

const ALL_GENRES = [
  "Semua",
  "Action",
  "Adventure",
  "Drama",
  "Horror",
  "Thriller",
  "Sci-Fi",
  "Fantasy",
  "Comedy",
  "Mystery",
  "Romance"
]

export default function MemberWatchVideoCatalogPage() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedGenre, setSelectedGenre] = useState("Semua")

  const fetchMovies = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/user/movies')
      if (!res.ok) throw new Error("Gagal mengambil daftar film")
      const data = await res.json()
      setMovies(data)
    } catch (error: any) {
      toast.error(error.message || "Gagal memuat film")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMovies()
  }, [])

  // Filter logic on client-side
  const filteredMovies = movies.filter(movie => {
    const matchesSearch = movie.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (movie.synopsis && movie.synopsis.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (movie.actors && movie.actors.toLowerCase().includes(searchQuery.toLowerCase()))

    if (selectedGenre === "Semua") return matchesSearch

    const genresList = movie.genre ? movie.genre.split(',').map(g => g.trim().toLowerCase()) : []
    const matchesGenre = genresList.some(g => g.includes(selectedGenre.toLowerCase()))
    return matchesSearch && matchesGenre
  })

  // Get recent Indonesian movie for recommendation
  const getFeaturedIndonesianMovie = (list: Movie[]) => {
    const indonesianKeywords = [
      "dalam", "selimut", "santet", "sihir", "pelakor", "nyowo", "takdir", "mimpi", "keberanian", 
      "tenung", "makassar", "angkot", "tahlil", "mayit", "pulang", "malam", "kelam", "abadi", 
      "nan", "jaya", "maghrib", "dukun", "gundik", "dusun", "kunti", "anak", "gunung", "gede", 
      "keluarga", "irit", "tengkorak", "sijjin", "illiyyin", "dia", "bukan", "ibu", "terakhir", 
      "tumbal", "sewu", "dino"
    ]
    return list.find(movie => {
      const titleLower = movie.title.toLowerCase()
      const synopsisLower = (movie.synopsis || "").toLowerCase()
      
      const hasIndoKeyword = indonesianKeywords.some(keyword => 
        titleLower.includes(keyword) || synopsisLower.includes(keyword)
      )

      let year = 0
      const yearMatch = movie.title.match(/\((\d{4})\)/) || (movie.releaseDate || "").match(/\d{4}/)
      if (yearMatch) {
        year = parseInt(yearMatch[0].replace(/[()]/g, ""))
      }

      return hasIndoKeyword && year >= 2024
    })
  }

  const featuredMovie = filteredMovies.find(m => m.title.toLowerCase().includes("anak kunti")) || getFeaturedIndonesianMovie(filteredMovies) || filteredMovies[0] || movies[0]

  return (
    <div className="p-4 sm:p-4 max-w-7xl mx-auto space-y-8 select-none">
      
      {/* HEADER ROW */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white -tracking-[0.5px]">
            CuanFlix Cinema
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-semibold mt-0.5">
            Tonton ribuan film favorit gratis tanpa lag dan iklan pop-up mengganggu.
          </p>
        </div>

        {/* SEARCH BOX */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 shrink-0" size={16} />
          <input
            type="text"
            placeholder="Cari judul film, aktor, atau sinopsis..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg border border-white/5 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
          />
        </div>
      </div>

      {/* FEATURED MOVIE HERO CARD */}
      {featuredMovie && !searchQuery && selectedGenre === "Semua" && (
        <div className="relative rounded-lg overflow-hidden min-h-[320px] sm:min-h-[360px] md:min-h-[400px] w-full bg-slate-950 border border-emerald-500/10 shadow-lg group flex flex-col justify-end">
          
          {/* Backdrop Image - fills the entire card container */}
          {featuredMovie.thumbnail && (
            <div className="absolute inset-0 z-0">
              <img 
                src={featuredMovie.thumbnail} 
                alt={featuredMovie.title} 
                className="w-full h-full object-cover object-top opacity-100 scale-105 group-hover:scale-100 transition-all duration-700"
              />
              {/* Vertical gradient overlay on top of the image: dark at bottom for text, fully transparent at top for poster brightness */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
            </div>
          )}

          {/* Hero Content - overlays the bottom-left corner of the card */}
          <div className="relative p-4 sm:p-4 md:p-10 flex flex-col justify-end max-w-xl space-y-3.5 z-10 text-white w-full">
            <div className="bg-emerald-500/100/100/100/100/100/100/10 border border-emerald-500/20 px-2.5 py-1 rounded-full w-fit flex items-center gap-1.5 text-emerald-400 font-bold text-[9px] tracking-wider uppercase">
              <Flame size={10} className="fill-emerald-400" />
              Rekomendasi Utama Hari Ini
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight drop-shadow-md -tracking-[0.5px]">
              {featuredMovie.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 text-[10px] sm:text-xs text-gray-300 font-bold">
              <span className="bg-emerald-500/100/100/100/100/100/100 text-white px-2 py-0.5 rounded font-black text-[10px]">
                {featuredMovie.quality || 'HD'}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1"><Clock size={12} /> {featuredMovie.duration || 'N/A'}</span>
              <span>•</span>
              <span className="flex items-center gap-1"><Calendar size={12} /> {featuredMovie.releaseDate || 'N/A'}</span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-200 line-clamp-3 leading-relaxed drop-shadow">
              {featuredMovie.synopsis}
            </p>
            <div className="pt-2">
              <Link 
                href={`/dashboard/watch-video/${featuredMovie.id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-extrabold text-xs bg-emerald-500/100/100/100/100/100/100 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/15 hover:shadow-emerald-500/25 hover:-translate-y-0.5 transition-all no-underline w-fit"
              >
                <Play size={14} className="fill-white" />
                Tonton Sekarang
              </Link>
            </div>
          </div>

        </div>
      )}

      {/* GENRES FILTER SLIDER */}
      <div className="space-y-3">
        <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
          <Film size={15} />
          Pilih Kategori Film
        </h3>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin scrollbar-thumb-emerald-100">
          {ALL_GENRES.map((genre) => (
            <button
              key={genre}
              onClick={() => setSelectedGenre(genre)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 select-none ${
                selectedGenre === genre
                  ? "bg-emerald-500/100/100/100/100/100/100 text-white shadow-md shadow-emerald-500/15"
                  : "bg-slate-900 text-slate-400 border border-white/5 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/30 hover:text-emerald-400"
              }`}
            >
              {genre}
            </button>
          ))}
        </div>
      </div>

      {/* MOVIES GRID */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xs sm:text-sm font-black text-white">
            {selectedGenre === "Semua" ? "Koleksi Film Terbaru" : `Genre: ${selectedGenre}`}
          </h3>
          <span className="text-[11px] font-bold text-slate-500">
            {filteredMovies.length} Film Ditemukan
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div key={idx} className="flex flex-col gap-1.5 animate-pulse">
                <div className="aspect-[2/3] w-full bg-slate-700 rounded-lg" />
                <div className="h-3 w-3/4 bg-slate-700 rounded" />
                <div className="h-2.5 w-1/2 bg-slate-700 rounded" />
              </div>
            ))}
          </div>
        ) : filteredMovies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-slate-900 rounded-lg border border-emerald-500/10 text-center shadow-sm">
            <Film className="text-gray-300 mb-2 shrink-0 animate-bounce" size={48} />
            <h4 className="text-sm font-extrabold text-slate-300">Film Tidak Ditemukan</h4>
            <p className="text-xs text-slate-500 max-w-xs px-4 mt-0.5 leading-relaxed">
              Kami tidak dapat menemukan film yang cocok. Coba ubah pencarian atau pilih kategori lainnya.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-4">
            {filteredMovies.map((movie) => (
              <Link 
                key={movie.id} 
                href={`/dashboard/watch-video/${movie.id}`}
                className="flex flex-col gap-1.5 no-underline group"
              >
                {/* Poster Frame */}
                <div className="aspect-[2/3] w-full rounded-lg overflow-hidden relative bg-slate-900 border border-emerald-500/5 shadow-sm group-hover:shadow-md group-hover:border-emerald-500/30 transition-all duration-300">
                  
                  {movie.thumbnail ? (
                    <img 
                      src={movie.thumbnail} 
                      alt={movie.title} 
                      className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-emerald-500 bg-emerald-500/100/100/100/100/100/10/10">
                      <Film size={32} />
                    </div>
                  )}

                  {/* Badges Overlays */}
                  <div className="absolute top-1.5 left-1.5 flex flex-col gap-1.5 z-10 items-start">
                    <span className="bg-emerald-500/100/100/100/100/100/100 text-white px-1 py-0.5 rounded font-black text-[7px] sm:text-[8px] uppercase tracking-wider shadow-sm w-fit">
                      {movie.quality || 'HD'}
                    </span>
                    {movie.isTester ? (
                      <span className="bg-emerald-600 text-white px-1.5 py-0.5 rounded font-black text-[7px] uppercase tracking-wider shadow-sm w-fit">
                        Gratis
                      </span>
                    ) : (
                      <span className="bg-gradient-to-r from-amber-400 to-amber-500 text-white px-1.5 py-0.5 rounded font-black text-[7px] uppercase tracking-wider shadow-sm w-fit">
                        VIP Only
                      </span>
                    )}
                  </div>

                  <div className="absolute top-1.5 right-1.5 z-10">
                    <span className="bg-black/60 backdrop-blur-sm text-yellow-400 px-1 py-0.5 rounded font-black text-[8px] sm:text-[9px] flex items-center gap-0.5 shadow-sm">
                      <Star size={8} className="fill-yellow-400 text-yellow-400" />
                      10
                    </span>
                  </div>

                  {/* Play Overlay Hover Effect */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-10">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/100/100/100/100/100/100 text-white flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-transform duration-300">
                      <Play size={14} className="fill-white ml-0.5" />
                    </div>
                  </div>
                </div>

                {/* Movie Title & Info */}
                <div className="min-w-0">
                  <h4 className="text-[10px] sm:text-[13px] font-extrabold text-white truncate group-hover:text-emerald-400 transition-colors leading-tight">
                    {movie.title}
                  </h4>
                  <div className="flex items-center gap-1 text-[8px] sm:text-[10px] text-slate-500 font-bold mt-0.5">
                    <span>{movie.releaseDate ? movie.releaseDate.slice(-4) : '-'}</span>
                    <span>•</span>
                    <span className="truncate max-w-[50px] sm:max-w-[80px]">{movie.genre?.split(',')[0]}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}
