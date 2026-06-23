"use client"
import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { formatCurrency, getTaskCategoryLabel, getTaskCategoryIcon, cn } from "@/lib/utils"
import { Briefcase, Search, SlidersHorizontal } from "lucide-react"

const categoryGradientMap: Record<string, string> = {
  FOLLOW_INSTAGRAM: 'from-rose-500 to-pink-500',
  FOLLOW_TIKTOK:    'from-zinc-800 to-zinc-600',
  SUBSCRIBE_YOUTUBE:'from-red-600 to-red-400',
  LIKE_POST:        'from-emerald-600 to-emerald-400',
  SHARE_LINK:       'from-emerald-500 to-teal-400',
  VISIT_WEBSITE:    'from-cyan-600 to-cyan-400',
  JOIN_TELEGRAM:    'from-blue-600 to-blue-400',
  JOIN_WHATSAPP:    'from-green-600 to-green-400',
  INSTALL_APP:      'from-violet-600 to-violet-400',
  SURVEY:           'from-amber-600 to-amber-400',
  WATCH_VIDEO:      'from-pink-600 to-pink-400',
}

const categoryAbbr: Record<string, string> = {
  FOLLOW_INSTAGRAM: 'IG',
  FOLLOW_TIKTOK:    'TT',
  SUBSCRIBE_YOUTUBE:'YT',
  LIKE_POST:        'LIKE',
  SHARE_LINK:       'BLOG',
  VISIT_WEBSITE:    'WEB',
  JOIN_TELEGRAM:    'TG',
  JOIN_WHATSAPP:    'WA',
  INSTALL_APP:      'APP',
  SURVEY:           'SRVY',
  WATCH_VIDEO:      'VID',
}

const CATEGORIES = [
  { value: 'ALL', label: 'Semua' },
  { value: 'FOLLOW_INSTAGRAM', label: 'Sosial Media' },
  { value: 'SUBSCRIBE_YOUTUBE', label: 'Menonton Video' },
  { value: 'SHARE_LINK', label: 'Artikel & Blog' },
  { value: 'JOIN_TELEGRAM', label: 'Grup & Komunitas' },
  { value: 'INSTALL_APP', label: 'Unduh Aplikasi' },
  { value: 'SURVEY', label: 'Survei & Riset' },
]

function TasksPageContent() {
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get('category') || 'ALL'

  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState(categoryParam)
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)

  useEffect(() => {
    setCategory(categoryParam)
    setPage(1)
  }, [categoryParam])

  useEffect(() => {
    loadTasks()
  }, [category, sort, page])

  async function loadTasks() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ category, sort, page: String(page), limit: '50' })
      const res = await fetch(`/api/tasks?${params}`)
      const data = await res.json()
      setTasks(data.tasks || [])
      setTotal(data.total || 0)
      setPages(data.pages || 1)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-lg font-extrabold text-[#0f172a] tracking-tight">Kerjakan Tugas</h1>
        <p className="text-sm text-[#6b7280] mt-1">{total} tugas tersedia. Pilih tema dan mulai dapatkan penghasilan!</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6 justify-between items-start sm:items-center">
        <div className="flex gap-2 overflow-x-auto w-full sm:flex-1 pb-1 select-none scrollbar-none">
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => { setCategory(cat.value); setPage(1) }}
              className={`px-3.5 py-1.5 rounded-none text-xs font-bold whitespace-nowrap cursor-pointer transition-all border ${
                category === cat.value 
                  ? 'bg-[#059669] text-white border-[#059669] shadow-sm' 
                  : 'bg-white border-[#e2e8f0] text-[#6b7280] hover:text-[#059669] hover:border-[#059669]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <select
          value={sort}
          onChange={e => { setSort(e.target.value); setPage(1) }}
          className="w-full sm:w-44 px-3 py-2 bg-white border border-[#e2e8f0] rounded-none text-xs font-semibold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#059669]"
        >
          <option value="newest">Terbaru</option>
          <option value="highest">Bayaran Tertinggi</option>
          <option value="deadline">Deadline Terdekat</option>
        </select>
      </div>

      {/* Task Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 md:gap-6">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-none"></div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-14 bg-white border border-emerald-100/40 rounded-none shadow-sm">
          <div className="text-[#6b7280] flex justify-center mb-4">
            <Search size={48} />
          </div>
          <h3 className="text-base font-bold text-[#0f172a] mb-1">Tidak Ada Tugas</h3>
          <p className="text-sm text-[#6b7280]">Belum ada tugas di tema ini. Coba tema lainnya!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 md:gap-6">
          {tasks.map(task => {
            const label = getTaskCategoryLabel(task.category)
            const remaining = task.remainingSlots
            const totalSlots = task.totalSlots
            const filled = totalSlots - remaining
            const isExpired = new Date(task.deadline) < new Date()
            const isFull = remaining <= 0
            const isClosed = isExpired || isFull
            
            return (
              <Link key={task.id} href={`/dashboard/tasks/${task.id}`} className="no-underline flex flex-col h-full group">
                <div className={`bg-batik flex flex-row sm:flex-col flex-1 bg-white rounded-none shadow-sm border transition-all duration-300 overflow-hidden ${
                  isClosed 
                    ? 'border-gray-200 opacity-60 cursor-not-allowed' 
                    : 'border-emerald-100/40 hover:border-emerald-200/60 hover:shadow-lg hover:shadow-md group-hover:-translate-y-1'
                }`}>
                  <div className={cn("bg-batik-banner w-28 sm:w-full aspect-auto sm:aspect-square flex items-center justify-center rounded-none overflow-hidden relative shrink-0", !task.imageUrl ? cn("bg-gradient-to-br", categoryGradientMap[task.category] || 'from-emerald-500 to-emerald-600') : "bg-gray-100")}>
                    {task.imageUrl ? (
                      <img src={task.imageUrl} alt={task.title} className="w-full h-full object-cover" />
                    ) : (
                      <>
                        {/* Decorative blobs */}
                        <div className="absolute -top-8 -right-8 w-28 h-28 bg-white/15 rounded-full blur-md pointer-events-none" />
                        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-black/10 rounded-full blur-md pointer-events-none" />
                        {/* Platform initial */}
                        <span className="text-white/25 font-black text-2xl sm:text-4xl tracking-widest select-none z-0">
                          {categoryAbbr[task.category] || 'CF'}
                        </span>
                      </>
                    )}
                    
                    {/* CLOSED OVERLAY */}
                    {isClosed && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-none border ${
                          isFull 
                            ? 'bg-red-500/90 text-white border-red-400' 
                            : 'bg-gray-700/90 text-gray-100 border-gray-500'
                        }`}>
                          {isFull ? '🔴 Slot Penuh' : '⏰ Kadaluarsa'}
                        </span>
                      </div>
                    )}

                    {/* Advertiser avatar */}
                    <div className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/20 backdrop-blur-sm flex items-center justify-center text-[9px] font-bold text-white border border-white/20 shadow-sm z-10">
                      {task.creator?.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    {/* Category label top-left */}
                    <div className="absolute top-1.5 left-1.5 text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-none bg-black/40 text-white backdrop-blur-[3px] border border-white/10 z-10">
                      {getTaskCategoryLabel(task.category)}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 flex flex-col flex-1 min-w-0 justify-between shrink-0">
                    <div>
                      <p className="text-[11.5px] sm:text-[12.5px] font-bold text-emerald-950 leading-snug mb-1 line-clamp-2">
                        {task.title}
                      </p>
                      <div className={`font-extrabold text-[12.5px] sm:text-[13.5px] ${isClosed ? 'text-gray-400 line-through' : 'text-emerald-600'}`}>
                        {formatCurrency(Number(task.pricePerWorker))}
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-2.5 pt-2.5 border-t border-emerald-100/40">
                      <span className="text-[9px] sm:text-[10px] font-bold text-gray-400">{filled}/{task.totalSlots} slot</span>
                      <span className={`text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-none border ${
                        isFull 
                          ? 'bg-red-50 text-red-500 border-red-100' 
                          : isExpired 
                          ? 'bg-gray-50 text-gray-400 border-gray-200' 
                          : 'bg-emerald-50 text-emerald-600 border-emerald-100/30'
                      }`}>
                        {isFull ? 'Slot Penuh' : isExpired ? 'Kadaluarsa' : 'AKTIF'}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-none border text-xs font-bold cursor-pointer transition-colors ${
                page === p
                  ? 'bg-[#059669] border-[#059669] text-white shadow-sm'
                  : 'bg-white border-[#e2e8f0] text-[#6b7280] hover:text-[#059669] hover:border-[#059669]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

export default function TasksPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center p-8">
        <span className="text-xs text-neutral-500 font-bold uppercase tracking-wider font-mono">Loading Tasks...</span>
      </div>
    }>
      <TasksPageContent />
    </Suspense>
  )
}
