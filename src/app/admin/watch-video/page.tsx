"use client"

import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { 
  Play, RefreshCw, Trash2, Video, Calendar, Clock, 
  Film, Award, Link as LinkIcon, Search, Plus, ExternalLink 
} from "lucide-react"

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
  createdAt: string
}

interface TMDBMovie {
  tmdbId: number
  title: string
  originalTitle: string
  releaseDate: string
  overview: string
  posterPath: string | null
  backdropPath: string | null
  rating: number
  language: string
}

export default function AdminWatchVideoPage() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  // TMDB Search State
  const [tmdbQuery, setTmdbQuery] = useState("")
  const [tmdbResults, setTmdbResults] = useState<TMDBMovie[]>([])
  const [searchingTmdb, setSearchingTmdb] = useState(false)
  const [addingTmdbId, setAddingTmdbId] = useState<number | null>(null)

  // Blogspot Sync State
  const [syncingBlogspot, setSyncingBlogspot] = useState(false)

  const handleSyncBlogspot = async () => {
    setSyncingBlogspot(true)
    const toastId = toast.loading("Sedang menyelaraskan film dari MussMov21...")
    try {
      const res = await fetch('/api/admin/movies/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'blogspot' }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success(data.message || "Sinkronisasi Blogspot berhasil!", { id: toastId })
        fetchMovies()
      } else {
        toast.error(data.message || "Gagal sinkronisasi Blogspot", { id: toastId })
      }
    } catch (error) {
      toast.error("Terjadi kesalahan koneksi", { id: toastId })
    } finally {
      setSyncingBlogspot(false)
    }
  }

  const fetchMovies = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/movies')
      if (!res.ok) throw new Error("Gagal memuat katalog film")
      const data = await res.json()
      setMovies(data)
    } catch (error: any) {
      toast.error(error.message || "Gagal memuat film")
    } finally {
      setLoading(false)
    }
  }

  const handleSearchTMDB = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tmdbQuery.trim()) return

    setSearchingTmdb(true)
    try {
      const res = await fetch(`/api/admin/movies/sync?query=${encodeURIComponent(tmdbQuery)}`)
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || "Gagal mencari film")
      }
      setTmdbResults(data.results || [])
      if ((data.results || []).length === 0) {
        toast.error("Tidak ada film ditemukan di TMDB")
      }
    } catch (error: any) {
      toast.error(error.message || "Gagal mencari film di TMDB")
    } finally {
      setSearchingTmdb(false)
    }
  }

  const handleAddMovie = async (tmdbId: number) => {
    setAddingTmdbId(tmdbId)
    const toastId = toast.loading("Sedang mengunduh data film dari TMDB...")
    try {
      const res = await fetch('/api/admin/movies/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tmdbId }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success(data.message || "Film berhasil ditambahkan!", { id: toastId })
        setTmdbResults(prev => prev.filter(m => m.tmdbId !== tmdbId))
        fetchMovies()
      } else {
        toast.error(data.message || "Gagal menambahkan film", { id: toastId })
      }
    } catch (error) {
      toast.error("Terjadi kesalahan koneksi", { id: toastId })
    } finally {
      setAddingTmdbId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus film ini dari database?")) return

    try {
      const res = await fetch(`/api/admin/movies?id=${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        toast.success(data.message || "Film berhasil dihapus")
        setMovies(movies.filter(m => m.id !== id))
      } else {
        toast.error(data.message || "Gagal menghapus film")
      }
    } catch (error) {
      toast.error("Terjadi kesalahan koneksi")
    }
  }

  useEffect(() => {
    fetchMovies()
  }, [])

  const filteredMovies = movies.filter(movie => 
    movie.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (movie.genre && movie.genre.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (movie.actors && movie.actors.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div className="p-4 sm:p-4 max-w-7xl mx-auto space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 p-4 rounded-lg border border-emerald-500/15 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
            <Video className="text-emerald-400 shrink-0" size={24} />
            Manajemen Katalog Film
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-medium mt-1">
            Gunakan panel ini untuk mencari film dari TMDB atau sinkronisasi feed film secara massal dari Blogspot MussMov21.
          </p>
        </div>
        <button
          onClick={handleSyncBlogspot}
          disabled={syncingBlogspot}
          className="flex items-center justify-center gap-2 no-underline px-5 py-3 rounded-lg font-bold text-sm transition-all bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 disabled:opacity-50"
        >
          <RefreshCw className={`shrink-0 ${syncingBlogspot ? 'animate-spin' : ''}`} size={16} />
          {syncingBlogspot ? 'Sinkronisasi Blogspot...' : 'Sinkronkan dari Blogspot'}
        </button>
      </div>

      {/* METRIC ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 p-4 rounded-lg border border-emerald-500/15 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-emerald-500/100/100/100/100/10 text-emerald-400 flex items-center justify-center shrink-0">
            <Film size={22} />
          </div>
          <div>
            <div className="text-2xl font-black text-white">{movies.length}</div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Film CuanFlix</div>
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-lg border border-emerald-500/15 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-emerald-500/100/100/100/100/10 text-emerald-400 flex items-center justify-center shrink-0">
            <Award size={22} />
          </div>
          <div>
            <div className="text-2xl font-black text-white font-sans">
              {Array.from(new Set(movies.map(m => m.quality).filter(Boolean))).join(', ') || 'HD'}
            </div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Kualitas Player</div>
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-lg border border-emerald-500/15 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-emerald-500/100/100/100/100/10 text-emerald-400 flex items-center justify-center shrink-0">
            <LinkIcon size={22} />
          </div>
          <div>
            <div className="text-2xl font-black text-white">TMDB API + VidSrc</div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Sumber Stream Utama</div>
          </div>
        </div>
      </div>

      {/* TMDB SEARCH SECTION */}
      <div className="bg-slate-900 p-4 rounded-lg border border-emerald-500/15 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Search size={18} className="text-emerald-400" />
            Cari Film Baru dari TMDB
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Masukkan judul film yang ingin Anda tambahkan ke katalog CuanFlix. Data poster, aktor, sutradara, genre, dan IMDB ID (untuk player) akan diimpor secara otomatis.
          </p>
        </div>

        <form onSubmit={handleSearchTMDB} className="flex gap-2">
          <input
            type="text"
            placeholder="Contoh: The Avengers, Interstellar, Spiderman..."
            value={tmdbQuery}
            onChange={(e) => setTmdbQuery(e.target.value)}
            className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg border border-white/5 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
          />
          <button
            type="submit"
            disabled={searchingTmdb}
            className="px-5 py-2.5 rounded-lg font-bold text-sm bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2 shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30"
          >
            {searchingTmdb ? <RefreshCw className="animate-spin shrink-0" size={16} /> : <Search className="shrink-0" size={16} />}
            Cari Film
          </button>
        </form>

        {/* Search Results Display */}
        {tmdbResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/5 max-h-[400px] overflow-y-auto pr-2">
            {tmdbResults.map((result) => (
              <div key={result.tmdbId} className="flex gap-3 bg-emerald-500/100/100/100/100/10/20 p-3 rounded-lg border border-emerald-500/20/10">
                {result.posterPath ? (
                  <img
                    src={result.posterPath}
                    alt={result.title}
                    className="w-16 h-24 object-cover rounded-lg shadow-sm bg-slate-700 shrink-0 border border-emerald-500/10"
                  />
                ) : (
                  <div className="w-16 h-24 bg-emerald-500/100/100/100/100/10 rounded-lg flex items-center justify-center shrink-0 border border-emerald-500/10">
                    <Film className="text-emerald-500" size={20} />
                  </div>
                )}
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-white truncate">{result.title}</h4>
                    <p className="text-[10px] text-slate-500 font-bold mt-0.5">{result.releaseDate || 'Tahun N/A'}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{result.overview || 'Tidak ada deskripsi.'}</p>
                  </div>
                  <button
                    onClick={() => handleAddMovie(result.tmdbId)}
                    disabled={addingTmdbId === result.tmdbId}
                    className="w-fit mt-2 px-3 py-1.5 rounded-lg text-xs font-black bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1 shadow-sm"
                  >
                    {addingTmdbId === result.tmdbId ? <RefreshCw className="animate-spin" size={12} /> : <Plus size={12} />}
                    Tambah ke CuanFlix
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FILTER & LIST TABLE SECTION */}
      <div className="bg-slate-900 rounded-lg border border-emerald-500/15 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-emerald-500/10 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
          <h2 className="text-base font-bold text-white">Daftar Film Tersimpan</h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 shrink-0" size={16} />
            <input
              type="text"
              placeholder="Cari judul, genre, aktor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm font-semibold rounded-lg border border-white/5 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <RefreshCw className="animate-spin text-emerald-400 shrink-0" size={32} />
            <span className="text-sm text-slate-400 font-semibold">Memuat database film...</span>
          </div>
        ) : filteredMovies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Film className="text-gray-300 mb-3 shrink-0" size={48} />
            <h3 className="text-sm font-extrabold text-slate-300">Katalog Film Kosong</h3>
            <p className="text-xs text-slate-500 max-w-sm px-4 mt-1">
              {searchQuery ? "Tidak ada hasil pencarian yang cocok." : "Belum ada film yang disimpan. Cari dan tambahkan film di atas."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-emerald-500/100/100/100/100/10/40 text-[10px] sm:text-[11px] font-black uppercase text-emerald-300/80 tracking-wider">
                  <th className="p-4 pl-6">Info Film</th>
                  <th className="p-4">Detail</th>
                  <th className="p-4">Kualitas & Durasi</th>
                  <th className="p-4">Tautan External</th>
                  <th className="p-4 pr-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50 text-[12px] sm:text-[13px] font-semibold text-slate-300">
                {filteredMovies.map((movie) => (
                  <tr key={movie.id} className="hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/10/10 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-3">
                        {movie.thumbnail ? (
                          <img 
                            src={movie.thumbnail} 
                            alt={movie.title} 
                            className="w-12 h-16 object-cover rounded-lg shadow-sm bg-slate-700 shrink-0 border border-emerald-500/10"
                          />
                        ) : (
                          <div className="w-12 h-16 bg-emerald-500/100/100/100/100/10 rounded-lg flex items-center justify-center shrink-0 border border-emerald-500/10">
                            <Film className="text-emerald-500" size={20} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-extrabold text-white truncate max-w-[200px] sm:max-w-[280px]">
                            {movie.title}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[200px] mt-0.5">
                            {movie.genre}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1 text-[11px] text-slate-400">
                        <div className="truncate max-w-[200px]"><span className="font-extrabold text-white">Sutradara:</span> {movie.director || '-'}</div>
                        <div className="truncate max-w-[200px]"><span className="font-extrabold text-white">Aktor:</span> {movie.actors || '-'}</div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-500/100/100/100/100/10 px-2 py-0.5 rounded font-black w-fit uppercase">
                          {movie.quality || 'HD'}
                        </span>
                        <span className="text-slate-500 font-medium">
                          {movie.duration || '-'}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      {movie.imdbId ? (
                        <a 
                          href={`https://www.imdb.com/title/${movie.imdbId}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-amber-400 hover:text-amber-400 underline truncate max-w-[150px] inline-flex items-center gap-1 font-bold"
                        >
                          IMDB <ExternalLink size={12} />
                        </a>
                      ) : movie.blogspotUrl ? (
                        <a 
                          href={movie.blogspotUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:text-emerald-400 underline truncate max-w-[150px] inline-flex items-center gap-1 font-bold"
                        >
                          Blogspot <ExternalLink size={12} />
                        </a>
                      ) : (
                        <span className="text-slate-500 font-medium">-</span>
                      )}
                    </td>
                    <td className="p-4 pr-6 text-right">
                      <button
                        onClick={() => handleDelete(movie.id)}
                        className="p-2 rounded-lg text-red-500 hover:bg-red-500/100/100/100/100/100/100/100/100/100/10 transition-colors inline-flex items-center justify-center"
                        title="Hapus Film"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
