"use client"

import { useEffect, useRef, useState } from "react"
import Hls from "hls.js"
import { Play, Pause, Volume2, VolumeX, Maximize, AlertCircle } from "lucide-react"

interface HlsPlayerProps {
  src: string
  poster?: string
}

export default function HlsPlayer({ src, poster }: HlsPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let hls: Hls | null = null
    setError(null)
    setLoading(true)

    // Check if browser can play native HLS
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src
      video.addEventListener("loadedmetadata", () => {
        setLoading(false)
      })
      video.addEventListener("error", () => {
        setError("Gagal memuat tayangan langsung.")
        setLoading(false)
      })
    } else if (Hls.isSupported()) {
      hls = new Hls({
        maxMaxBufferLength: 10,
        enableWorker: true,
        lowLatencyMode: true,
      })
      hls.loadSource(src)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false)
        video.play().catch(() => {
          // Auto-play was blocked, keep paused state
          setIsPlaying(false)
        })
      })

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              setError("Gagal memuat tayangan: Gangguan jaringan.")
              hls?.startLoad()
              break
            case Hls.ErrorTypes.MEDIA_ERROR:
              setError("Gagal memuat tayangan: Gangguan media.")
              hls?.recoverMediaError()
              break
            default:
              setError("Tayangan tidak dapat diputar.")
              hls?.destroy()
              break
          }
          setLoading(false)
        }
      })
    } else {
      setError("Browser Anda tidak mendukung pemutaran live streaming HLS.")
      setLoading(false)
    }

    return () => {
      if (hls) {
        hls.destroy()
      }
    }
  }, [src])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return

    if (isPlaying) {
      video.pause()
      setIsPlaying(false)
    } else {
      video.play().then(() => {
        setIsPlaying(true)
      }).catch(() => {
        setError("Pemutaran video terblokir oleh browser.")
      })
    }
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return

    video.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const handleFullscreen = () => {
    const video = videoRef.current
    if (!video) return

    if (video.requestFullscreen) {
      video.requestFullscreen()
    } else if ((video as any).webkitRequestFullscreen) {
      (video as any).webkitRequestFullscreen()
    } else if ((video as any).msRequestFullscreen) {
      (video as any).msRequestFullscreen()
    }
  }

  return (
    <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden group border border-slate-800">
      <video
        ref={videoRef}
        poster={poster}
        className="w-full h-full object-contain"
        playsInline
        autoPlay
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-300">Menghubungkan ke server stream...</p>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center gap-2">
          <AlertCircle className="text-red-500 w-12 h-12" />
          <h4 className="text-sm font-bold text-white">Gagal Memutar Live Stream</h4>
          <p className="text-xs text-slate-400 max-w-sm">{error}</p>
        </div>
      )}

      {/* Custom Control Bar */}
      {!loading && !error && (
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-between text-white">
          <div className="flex items-center gap-4">
            <button onClick={togglePlay} className="hover:text-emerald-400 transition-colors">
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <button onClick={toggleMute} className="hover:text-emerald-400 transition-colors">
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
          <div>
            <button onClick={handleFullscreen} className="hover:text-emerald-400 transition-colors">
              <Maximize size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
