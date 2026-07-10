"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { 
  ShoppingBag, Percent, ShieldCheck, RefreshCw, ToggleLeft, ToggleRight, 
  Search, Loader2, Image as ImageIcon, Sparkles, Check, X
} from "lucide-react"

const CATEGORIES = [
  { value: 'ALL', label: 'Semua Kategori' },
  { value: 'AKUN_SOSMED', label: 'Akun Sosmed' },
  { value: 'JASA_DESAIN', label: 'Jasa Desain' },
  { value: 'FILE_DIGITAL', label: 'File Digital' },
  { value: 'TEMPLATE', label: 'Template' },
  { value: 'LAINNYA', label: 'Lainnya' }
]

export default function AdminMarketplacePage() {
  const [listings, setListings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('ALL')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Config State
  const [feePercent, setFeePercent] = useState(5)
  const [feeInput, setFeeInput] = useState("5")
  const [savingFee, setSavingFee] = useState(false)
  const [submittingAction, setSubmittingAction] = useState<string | null>(null)

  useEffect(() => {
    loadConfig()
  }, [])

  useEffect(() => {
    loadListings()
  }, [category, page])

  async function loadConfig() {
    try {
      const res = await fetch("/api/admin/node-registry/config")
      const data = await res.json()
      if (typeof data.feePercent === "number") {
        setFeePercent(data.feePercent)
        setFeeInput(String(data.feePercent))
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function loadListings() {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        category,
        page: String(page),
        limit: '20'
      })
      const res = await fetch(`/api/admin/node-registry?${params}`)
      const data = await res.json()
      if (res.ok) {
        setListings(data.listings || [])
        setTotal(data.total || 0)
        setPages(data.pages || 1)
      }
    } catch (e) {
      console.error(e)
      toast.error("Gagal memuat produk marketplace")
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveFee() {
    const feeVal = parseFloat(feeInput)
    if (isNaN(feeVal) || feeVal < 0 || feeVal > 100) {
      toast.error("Persentase fee harus di antara 0 dan 100")
      return
    }
    
    setSavingFee(true)
    try {
      const res = await fetch("/api/admin/node-registry/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feePercent: feeVal })
      })
      const data = await res.json()
      if (res.ok) {
        setFeePercent(data.feePercent)
        toast.success("Persentase fee marketplace berhasil diperbarui!")
      } else {
        toast.error(data.message || "Gagal memperbarui fee")
      }
    } catch (e) {
      console.error(e)
      toast.error("Terjadi kesalahan server")
    } finally {
      setSavingFee(false)
    }
  }

  async function handleToggleStatus(listingId: string, currentStatus: boolean) {
    setSubmittingAction(listingId)
    try {
      const res = await fetch(`/api/admin/node-registry/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(currentStatus ? "Produk dinonaktifkan!" : "Produk diaktifkan kembali!")
        setListings(listings.map(l => l.id === listingId ? { ...l, isActive: !currentStatus } : l))
      } else {
        toast.error(data.message || "Tindakan gagal")
      }
    } catch (e) {
      console.error(e)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setSubmittingAction(null)
    }
  }

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-extrabold text-slate-200 tracking-tight">Moderasi Marketplace</h1>
          <p className="text-sm text-slate-400 mt-1">Kelola dan moderasi produk listing di marketplace digital CuanFlix.</p>
        </div>
        <button
          onClick={() => { loadConfig(); loadListings(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/5 bg-slate-900 hover:bg-slate-900 text-xs font-bold text-slate-300 transition-all cursor-pointer shrink-0"
        >
          <RefreshCw size={13} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Grid: Fee Config & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 select-none">
        
        {/* Marketplace Fee Settings */}
        <div className="md:col-span-2 bg-slate-900 border border-emerald-500/15 p-4 rounded-lg shadow-sm flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/100/100/100/100/10 text-emerald-400 border border-emerald-500/10 text-[9.5px] font-extrabold tracking-wide uppercase mb-3.5">
              <Percent size={11} /> Pengaturan Komisi Marketplace
            </span>
            <h2 className="text-sm font-extrabold text-slate-200 mb-1">Fee Transaksi Jual Beli</h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Atur persentase komisi platform yang diambil dari setiap transaksi penjualan produk digital. Komisi dipotong secara otomatis dari hasil penjualan bersih seller.
            </p>
          </div>
          
          <div className="flex gap-3 items-center max-w-md pt-2 border-t border-gray-50">
            <div className="relative flex-1">
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={feeInput}
                onChange={e => setFeeInput(e.target.value)}
                className="w-full pl-3 pr-8 py-2 border border-white/5 rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <span className="absolute right-3 top-2.5 text-xs text-slate-500 font-extrabold">%</span>
            </div>
            
            <button
              onClick={handleSaveFee}
              disabled={savingFee}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
            >
              {savingFee ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Simpan Fee</span>
              )}
            </button>
          </div>
        </div>

        {/* Info Card Summary */}
        <div className="bg-gradient-to-br from-emerald-950 to-emerald-900 border border-emerald-950 p-4 rounded-lg shadow-sm text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/100/100/100/100/100/10 rounded-full blur-2xl pointer-events-none" />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 text-emerald-300 border border-white/5 text-[9px] font-extrabold uppercase tracking-wider mb-3">
              <ShieldCheck size={11} /> Moderasi Sistem
            </div>
            <h3 className="text-xs font-extrabold text-emerald-100 mb-1">Status Keamanan Produk</h3>
            <p className="text-[11px] text-emerald-200/70 leading-relaxed">
              Semua listing yang dilaporkan melanggar atau bermasalah dapat langsung dinonaktifkan oleh admin dari panel tabel di bawah ini.
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-emerald-900 flex justify-between items-center text-xs font-extrabold">
            <span className="text-emerald-300">Total Listing</span>
            <span className="text-base text-white">{total} Produk</span>
          </div>
        </div>

      </div>

      {/* Main Content: Products List */}
      <div className="bg-slate-900 border border-emerald-500/15 rounded-lg shadow-sm overflow-hidden">
        
        {/* Table Controls */}
        <div className="p-4 border-b border-white/5 flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-900/50 select-none">
          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none">
            {CATEGORIES.map(cat => (
              <button
                key={cat.value}
                onClick={() => { setCategory(cat.value); setPage(1) }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  category === cat.value
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 border border-white/5 text-slate-400 hover:text-emerald-400'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Listings Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col justify-center items-center py-16 gap-3">
              <Loader2 size={32} className="animate-spin text-emerald-400" />
              <span className="text-xs font-bold text-slate-400">Memproses data...</span>
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag size={48} className="text-gray-300 mx-auto mb-3 stroke-[1.5]" />
              <h3 className="text-sm font-bold text-white">Tidak Ada Produk Ditemukan</h3>
              <p className="text-xs text-slate-400 mt-0.5">Belum ada listing produk digital terdaftar di tema ini.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs select-none">
              <thead>
                <tr className="bg-slate-900 text-slate-500 font-extrabold uppercase border-b border-white/5">
                  <th className="p-4 font-extrabold">Produk</th>
                  <th className="p-4 font-extrabold">Kategori</th>
                  <th className="p-4 font-extrabold">Harga</th>
                  <th className="p-4 font-extrabold">Penjual</th>
                  <th className="p-4 font-extrabold text-center">Stok</th>
                  <th className="p-4 text-center font-extrabold">Terjual</th>
                  <th className="p-4 font-extrabold">Status</th>
                  <th className="p-4 font-extrabold text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {listings.map(listing => {
                  const isListingActive = listing.isActive
                  return (
                    <tr key={listing.id} className="hover:bg-slate-900/50 font-semibold text-slate-300 transition-colors">
                      {/* Product details */}
                      <td className="p-4 min-w-56">
                        <div className="flex gap-3 items-center">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-700 flex items-center justify-center shrink-0 border border-white/5">
                            {listing.imageUrl ? (
                              <img src={listing.imageUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon size={18} className="text-gray-300" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="block font-bold text-white truncate max-w-48 leading-snug">{listing.title}</span>
                            <span className="block text-[9.5px] text-slate-500 font-bold truncate max-w-48 mt-0.5">ID: {listing.id}</span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="p-4 font-extrabold text-emerald-400">
                        {CATEGORIES.find(c => c.value === listing.category)?.label || listing.category}
                      </td>

                      {/* Price */}
                      <td className="p-4 font-extrabold text-white">
                        {formatCurrency(Number(listing.price))}
                      </td>

                      {/* Seller */}
                      <td className="p-4 min-w-44">
                        <span className="block text-white truncate max-w-36 leading-normal font-bold">{listing.seller?.name}</span>
                        <span className="block text-[10px] text-slate-500 truncate max-w-36 mt-0.5 font-bold">{listing.seller?.email}</span>
                      </td>

                      {/* Stock */}
                      <td className="p-4 text-center text-white font-bold">
                        {listing.stock}
                      </td>

                      {/* Sold */}
                      <td className="p-4 text-center text-emerald-400 font-bold">
                        {listing.soldCount}
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${
                          isListingActive 
                            ? 'bg-emerald-500/100/100/100/100/10 text-emerald-400 border-emerald-500/15' 
                            : 'bg-red-500/100/100/100/100/10 text-red-400 border-red-500/20'
                        }`}>
                          {isListingActive ? 'AKTIF' : 'NONAKTIF'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleToggleStatus(listing.id, isListingActive)}
                          disabled={submittingAction === listing.id}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all border shadow-sm cursor-pointer ${
                            isListingActive
                              ? 'bg-red-500/100/100/100/100/10 text-red-400 border-red-500/20 hover:bg-red-600 hover:text-white'
                              : 'bg-emerald-500/100/100/100/100/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          {submittingAction === listing.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : isListingActive ? (
                            <>
                              <X size={12} />
                              <span>Nonaktifkan</span>
                            </>
                          ) : (
                            <>
                              <Check size={12} />
                              <span>Aktifkan</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="p-4 border-t border-white/5 flex justify-center gap-2 select-none">
            {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-8 h-8 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                  page === p
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-slate-900 border-white/5 text-slate-400 hover:text-emerald-400'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}

      </div>
    </>
  )
}
