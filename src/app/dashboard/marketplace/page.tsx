"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { formatCurrency, cn } from "@/lib/utils"
import { 
  ShoppingBag, Search, PlusCircle, Package, ArrowUpDown, 
  Trash2, X, Upload, Loader2, Sparkles, User, ShoppingCart, Info
} from "lucide-react"
import toast from "react-hot-toast"

const CATEGORIES = [
  { value: 'ALL', label: 'Semua Kategori' },
  { value: 'AKUN_SOSMED', label: 'Akun Sosmed' },
  { value: 'JASA_DESAIN', label: 'Jasa Desain' },
  { value: 'FILE_DIGITAL', label: 'File Digital' },
  { value: 'TEMPLATE', label: 'Template' },
  { value: 'LAINNYA', label: 'Lainnya' }
]

const categoryColors: Record<string, { bg: string, text: string, gradient: string }> = {
  AKUN_SOSMED: { bg: 'bg-blue-500/100/100/100/100/100/10', text: 'text-blue-400', gradient: 'from-blue-500 to-indigo-600' },
  JASA_DESAIN: { bg: 'bg-pink-50', text: 'text-pink-600', gradient: 'from-pink-500 to-rose-600' },
  FILE_DIGITAL: { bg: 'bg-emerald-500/100/100/100/100/100/10', text: 'text-emerald-400', gradient: 'from-emerald-500 to-teal-600' },
  TEMPLATE: { bg: 'bg-amber-500/100/100/100/100/100/10', text: 'text-amber-400', gradient: 'from-amber-500 to-orange-600' },
  LAINNYA: { bg: 'bg-slate-900', text: 'text-zinc-600', gradient: 'from-zinc-500 to-zinc-600' }
}

export default function MarketplacePage() {
  const router = useRouter()
  const { data: session } = useSession()
  
  const [listings, setListings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('ALL')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  
  const [feePercent, setFeePercent] = useState(5)
  const [userBalance, setUserBalance] = useState(0)

  // Sell Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [newListing, setNewListing] = useState({
    title: '',
    description: '',
    price: '',
    category: 'LAINNYA',
    imageUrl: '',
    stock: '1'
  })

  useEffect(() => {
    loadListings()
  }, [category, sort, page])

  useEffect(() => {
    // Load config and balance
    fetch('/api/marketplace/config')
      .then(res => res.json())
      .then(data => setFeePercent(data.feePercent ?? 5))
      .catch(() => {})

    fetch('/api/user/profile')
      .then(res => res.json())
      .then(data => {
        if (data?.user?.balance) {
          setUserBalance(Number(data.user.balance))
        }
      })
      .catch(() => {})
  }, [isModalOpen])

  async function loadListings() {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        category,
        sort,
        page: String(page),
        limit: '12',
        ...(search ? { search } : {})
      })
      const res = await fetch(`/api/marketplace?${params}`)
      const data = await res.json()
      setListings(data.listings || [])
      setTotal(data.total || 0)
      setPages(data.pages || 1)
    } catch (e) {
      console.error(e)
      toast.error('Gagal memuat produk')
    } finally {
      setLoading(false)
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPage(1)
    loadListings()
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingImage(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
      const data = await res.json()
      if (res.ok && data.url) {
        setNewListing(prev => ({ ...prev, imageUrl: data.url }))
        toast.success('Gambar produk berhasil diunggah')
      } else {
        toast.error(data.message || 'Gagal mengunggah gambar')
      }
    } catch (err) {
      console.error(err)
      toast.error('Terjadi kesalahan saat mengunggah gambar')
    } finally {
      setUploadingImage(false)
    }
  }

  async function handleCreateListing(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)

    const payload = {
      title: newListing.title,
      description: newListing.description,
      price: parseFloat(newListing.price),
      category: newListing.category,
      imageUrl: newListing.imageUrl || undefined,
      stock: parseInt(newListing.stock)
    }

    try {
      const res = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Produk berhasil dilisting!')
        setIsModalOpen(false)
        setNewListing({
          title: '',
          description: '',
          price: '',
          category: 'LAINNYA',
          imageUrl: '',
          stock: '1'
        })
        loadListings()
      } else {
        if (data.errors) {
          const errs = Object.values(data.errors).flat().join(', ')
          toast.error(errs)
        } else {
          toast.error(data.message || 'Gagal membuat listing')
        }
      }
    } catch (err) {
      console.error(err)
      toast.error('Kesalahan server')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {/* Premium Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 rounded-none p-4 sm:p-4 mb-6 shadow-md border border-emerald-900/50">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-teal-500/100/100/100/100/100/100/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-emerald-500/100/100/100/100/100/100/10 text-emerald-300 border border-emerald-500/20 text-[10px] font-extrabold uppercase tracking-wider mb-3">
              <Sparkles size={11} /> CuanFlix Commerce
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-none mb-2">
              Marketplace Jual Beli
            </h1>
            <p className="text-emerald-200/70 text-xs sm:text-sm font-medium leading-relaxed max-w-xl">
              Beli dan jual produk/jasa digital dengan aman menggunakan saldo CuanFlix. Platform fee {feePercent}% per transaksi penjualan.
            </p>
          </div>
          
          <div className="flex flex-wrap gap-3 shrink-0">
            <div className="bg-white/5 border border-white/5 rounded-none p-3 px-4 backdrop-blur-sm">
              <span className="block text-[9px] text-emerald-300 font-extrabold tracking-wider uppercase mb-0.5">Saldo Anda</span>
              <span className="text-base font-black text-white">{formatCurrency(userBalance)}</span>
            </div>
            
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center justify-center gap-2 p-3 px-5 rounded-none font-extrabold text-xs bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/10 hover:brightness-105 active:scale-95 transition-all cursor-pointer"
            >
              <PlusCircle size={14} /> Jual Barang
            </button>
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="flex flex-col lg:flex-row gap-4 mb-6 justify-between items-stretch lg:items-center bg-slate-900 p-4 rounded-none border border-emerald-500/15 shadow-sm">
        {/* Categories scrollable container */}
        <div className="flex gap-1.5 overflow-x-auto pb-1.5 lg:pb-0 scrollbar-none select-none">
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => { setCategory(cat.value); setPage(1) }}
              className={cn(
                "px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap cursor-pointer transition-all border shrink-0",
                category === cat.value
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-slate-900 border-white/5 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search & Sort Panel */}
        <div className="flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:min-w-64">
            <input
              type="text"
              placeholder="Cari produk digital..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-900 border border-white/5 rounded-none font-medium focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 transition-all"
            />
            <Search className="absolute left-3 top-2.5 text-slate-500" size={13} />
          </form>
          
          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(1) }}
            className="w-full sm:w-44 px-3 py-2 bg-slate-900 border border-white/5 rounded-none text-xs font-bold text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
          >
            <option value="newest">Terbaru</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
            <option value="sold_desc">Terlaris</option>
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array(8).fill(0).map((_, i) => (
            <div key={i} className="bg-slate-900 border border-emerald-500/15 rounded-none p-4 flex flex-col gap-3 shadow-sm">
              <div className="skeleton w-full aspect-video rounded-none"></div>
              <div className="skeleton w-2/3 h-4 rounded-none"></div>
              <div className="skeleton w-1/2 h-3 rounded-none"></div>
              <div className="skeleton w-full h-8 rounded-none mt-2"></div>
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 bg-slate-900 border border-emerald-500/15 rounded-none shadow-sm">
          <div className="text-slate-500 flex justify-center mb-4">
            <ShoppingBag size={48} className="stroke-[1.5]" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">Belum Ada Produk</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Tidak ada produk digital aktif yang terdaftar di kategori ini. Jadilah orang pertama yang menjual produk di sini!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {listings.map(listing => {
            const catInfo = categoryColors[listing.category] || categoryColors.LAINNYA
            return (
              <div 
                key={listing.id}
                className="group relative flex flex-col bg-slate-900 rounded-none shadow-sm border border-emerald-500/15 hover:border-emerald-500/40/60 hover:shadow-md transition-all duration-300 overflow-hidden"
              >
                {/* Product Image */}
                <div className="w-full aspect-video bg-slate-900 relative overflow-hidden flex-shrink-0">
                  {listing.imageUrl ? (
                    <img 
                      src={listing.imageUrl} 
                      alt={listing.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                  ) : (
                    <div className={cn("w-full h-full flex flex-col items-center justify-center bg-gradient-to-br text-white", catInfo.gradient)}>
                      <ShoppingBag size={32} className="stroke-[1.5] opacity-40 mb-1" />
                      <span className="text-[10px] font-black tracking-widest opacity-40">{listing.category}</span>
                    </div>
                  )}

                  {/* Category Badge */}
                  <div className="absolute top-2 left-2 z-10">
                    <span className={cn("inline-block text-[9px] font-extrabold px-2 py-0.5 rounded-none border border-black/5 bg-white/95 backdrop-blur-[2px] shadow-sm", catInfo.text)}>
                      {CATEGORIES.find(c => c.value === listing.category)?.label || listing.category}
                    </span>
                  </div>

                  {/* Stock Info */}
                  <div className="absolute bottom-2 right-2 z-10">
                    <span className="inline-block text-[8.5px] font-bold px-1.5 py-0.5 rounded-none bg-black/60 text-white backdrop-blur-[3px]">
                      Stok: {listing.stock}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-3.5 flex flex-col flex-1 min-w-0 justify-between">
                  <div className="mb-3">
                    <h3 className="text-xs font-bold text-white leading-snug line-clamp-2 mb-1 group-hover:text-emerald-400 transition-colors">
                      {listing.title}
                    </h3>
                    
                    {/* Seller details */}
                    <div className="flex items-center gap-1.5 mb-2 mt-1">
                      <div className="w-4 h-4 rounded-full bg-emerald-500/100/100/100/100/100/15 flex items-center justify-center text-[8px] font-black text-emerald-400 overflow-hidden">
                        {listing.seller?.avatar ? (
                          <img src={listing.seller.avatar} className="w-full h-full object-cover" alt="" />
                        ) : (
                          listing.seller?.name?.[0] || 'S'
                        )}
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold truncate max-w-28">{listing.seller?.name}</span>
                    </div>

                    <div className="text-sm font-black text-emerald-400">
                      {formatCurrency(Number(listing.price))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-emerald-50/50 mt-auto">
                    <span className="text-[9px] text-slate-500 font-bold">{listing.soldCount} Terjual</span>
                    <Link 
                      href={`/dashboard/marketplace/${listing.id}`}
                      className="px-3 py-1.5 rounded-none bg-emerald-500/100/100/100/100/100/10 text-emerald-400 hover:bg-emerald-600 hover:text-white text-[10px] font-bold transition-all no-underline"
                    >
                      Beli Produk
                    </Link>
                  </div>
                </div>
              </div>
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
              className={cn(
                "w-9 h-9 rounded-none border text-xs font-bold cursor-pointer transition-colors",
                page === p
                  ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                  : "bg-slate-900 border-white/5 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40"
              )}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Modal - Sell Product */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-slate-900 w-full max-w-lg rounded-none shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-emerald-500/15">
            {/* Header */}
            <div className="p-4 px-5 bg-gradient-to-r from-emerald-950 to-emerald-900 border-b border-emerald-900/10 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <ShoppingBag size={15} /> Jual Produk Baru
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-emerald-200 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateListing} className="p-4 max-h-[80vh] overflow-y-auto">
              <div className="flex flex-col gap-4">
                
                {/* Title */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Judul Produk</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Akun Instagram 10K Real Followers"
                    value={newListing.title}
                    onChange={e => setNewListing(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full border border-white/5 rounded-none p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                  />
                </div>

                {/* Price & Stock */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Harga ($)</label>
                    <input
                      type="number"
                      required
                      placeholder="Minimal $1.00"
                      min="1000"
                      value={newListing.price}
                      onChange={e => setNewListing(prev => ({ ...prev, price: e.target.value }))}
                      className="w-full border border-white/5 rounded-none p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-white mb-1">Stok</label>
                    <input
                      type="number"
                      required
                      placeholder="Stok"
                      min="1"
                      value={newListing.stock}
                      onChange={e => setNewListing(prev => ({ ...prev, stock: e.target.value }))}
                      className="w-full border border-white/5 rounded-none p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Kategori</label>
                  <select
                    value={newListing.category}
                    onChange={e => setNewListing(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full border border-white/5 rounded-none p-2.5 text-xs font-bold text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                  >
                    {CATEGORIES.slice(1).map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                {/* Image Upload */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Gambar Produk</label>
                  <div className="flex gap-3 items-center">
                    <div className="w-16 h-16 rounded-none border border-white/5 overflow-hidden flex items-center justify-center bg-slate-900 flex-shrink-0">
                      {newListing.imageUrl ? (
                        <img src={newListing.imageUrl} alt="preview" className="w-full h-full object-cover" />
                      ) : (
                        <ShoppingBag size={20} className="text-gray-300" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <label className="flex items-center justify-center gap-2 p-2 px-3 border border-white/5 border-dashed rounded-none cursor-pointer hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10 hover:text-emerald-400 hover:border-emerald-500/40 transition-all font-bold text-[11px] text-slate-300">
                        {uploadingImage ? (
                          <>
                            <Loader2 size={13} className="animate-spin text-emerald-400" />
                            <span>Mengunggah...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={13} />
                            <span>Pilih Gambar File</span>
                          </>
                        )}
                        <input
                           type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>
                      <span className="block text-[9px] text-slate-500 mt-1">Saran: Gambar persegi / rasio 16:9, max 2MB</span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] font-bold text-white mb-1">Deskripsi & Kontak Pengiriman</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Jelaskan spesifikasi detail produk Anda, dan WAJIB sertakan kontak Anda (e.g. WhatsApp, Telegram) agar pembeli bisa menghubungi Anda untuk klaim barang digital ini."
                    value={newListing.description}
                    onChange={e => setNewListing(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full border border-white/5 rounded-none p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all resize-none"
                  />
                </div>

                {/* Notice Fee Info */}
                <div className="p-3 bg-emerald-500/100/100/100/100/100/10 rounded-none border border-white/5 flex gap-2 items-start">
                  <Info size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-emerald-300 font-semibold leading-relaxed">
                    Setiap barang yang terjual, saldo akan ditransfer langsung to wallet Anda setelah dipotong fee platform sebesar **{feePercent}%**. Pastikan deskripsi jelas untuk menghindari keluhan pembeli.
                  </p>
                </div>

              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 justify-end mt-6 border-t border-white/5 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-none border border-white/5 text-xs font-bold text-slate-400 hover:bg-slate-900 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || uploadingImage}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-none font-extrabold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-md disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Buat Listing</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
