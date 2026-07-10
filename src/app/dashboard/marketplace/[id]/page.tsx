"use client"
import { use, useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { formatCurrency, cn } from "@/lib/utils"
import { 
  ArrowLeft, ShoppingBag, User, Sparkles, AlertCircle, CheckCircle, 
  Coins, Info, Loader2, MessageSquare, Clipboard, ExternalLink, ShieldCheck
} from "lucide-react"
import toast from "react-hot-toast"

const categoryLabels: Record<string, string> = {
  AKUN_SOSMED: 'Akun Sosmed',
  JASA_DESAIN: 'Jasa Desain',
  FILE_DIGITAL: 'File Digital',
  TEMPLATE: 'Template',
  LAINNYA: 'Lainnya'
}

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data: session } = useSession()

  const [listing, setListing] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [userBalance, setUserBalance] = useState(0)
  
  // Purchase Flow States
  const [confirmModal, setConfirmModal] = useState(false)
  const [isPurchasing, setIsPurchasing] = useState(false)
  const [purchaseSuccess, setPurchaseSuccess] = useState(false)
  const [orderId, setOrderId] = useState('')

  useEffect(() => {
    loadListing()
    loadUserBalance()
  }, [id])

  async function loadListing() {
    setLoading(true)
    try {
      const res = await fetch(`/api/marketplace/${id}`)
      if (res.ok) {
        const data = await res.json()
        setListing(data)
      } else {
        toast.error('Produk tidak ditemukan')
      }
    } catch (e) {
      console.error(e)
      toast.error('Gagal memuat detail produk')
    } finally {
      setLoading(false)
    }
  }

  async function loadUserBalance() {
    try {
      const res = await fetch('/api/user/profile')
      const data = await res.json()
      if (data?.user?.balance) {
        setUserBalance(Number(data.user.balance))
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleBuyProduct() {
    setIsPurchasing(true)
    try {
      const res = await fetch(`/api/marketplace/${id}/buy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      const data = await res.json()
      
      if (res.ok) {
        setOrderId(data.orderId)
        setPurchaseSuccess(true)
        setConfirmModal(false)
        toast.success('Pembelian Berhasil!')
        loadUserBalance()
        // Refresh listing details (update stock and soldCount)
        loadListing()
      } else {
        toast.error(data.message || 'Pembelian gagal')
      }
    } catch (err) {
      console.error(err)
      toast.error('Kesalahan server saat memproses transaksi')
    } finally {
      setIsPurchasing(false)
    }
  }

  function handleCopyInstructions() {
    if (!listing) return
    navigator.clipboard.writeText(listing.description)
    toast.success('Instruksi & detail disalin ke clipboard')
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 size={32} className="animate-spin text-emerald-400" />
        <span className="text-xs font-bold text-slate-400">Memuat detail produk...</span>
      </div>
    )
  }

  if (!listing) {
    return (
      <div className="text-center py-16 px-4 max-w-md mx-auto">
        <div className="text-slate-500 flex justify-center mb-4">
          <ShoppingBag size={64} className="stroke-[1.5]" />
        </div>
        <h3 className="text-base font-bold text-white mb-2">Produk Tidak Ditemukan</h3>
        <p className="text-xs text-slate-400 mb-6">Produk digital ini tidak terdaftar, telah habis, atau dihapus oleh penjual.</p>
        <Link href="/dashboard/marketplace" className="inline-flex items-center gap-2 px-4 py-2 border border-emerald-500/15 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10 transition-all no-underline">
          <ArrowLeft size={14} /> Kembali ke Marketplace
        </Link>
      </div>
    )
  }

  const isOwnProduct = listing.sellerId === session?.user?.id
  const price = Number(listing.price)
  const isOutOfStock = listing.stock <= 0
  const isBalanceEnough = userBalance >= price

  return (
    <>
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link href="/dashboard/marketplace" className="text-xs font-bold text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 no-underline">
          <ArrowLeft size={14} />
          <span>Kembali ke Marketplace</span>
        </Link>
      </div>

      {purchaseSuccess ? (
        /* Purchase Success View */
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 max-w-2xl mx-auto shadow-md animate-in fade-in zoom-in-95 duration-200">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-500/100/100/100/100/100/15 text-emerald-400 mb-4 shadow-inner">
              <CheckCircle size={32} />
            </div>
            <h1 className="text-lg sm:text-xl font-black text-white tracking-tight leading-none mb-2">
              Pembelian Sukses dilakukan!
            </h1>
            <p className="text-xs text-slate-400 leading-normal">
              Order ID: <strong className="text-emerald-400 font-extrabold">{orderId}</strong>. Saldo Anda telah dipotong sebesar {formatCurrency(price)}.
            </p>
          </div>

          {/* Alert Call */}
          <div className="p-4 bg-emerald-500/100/100/100/100/100/10 rounded-lg border border-emerald-500/15 flex gap-3 items-start mb-6">
            <Sparkles size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-emerald-200 mb-1">Penting: Cara Klaim Produk Digital Anda</h3>
              <p className="text-[11px] text-emerald-300 font-semibold leading-relaxed">
                Silakan hubungi penjual (<strong className="text-white">{listing.seller?.name}</strong>) menggunakan informasi kontak di bawah. Copy rincian instruksi ini agar mempermudah penjual memproses serah terima.
              </p>
            </div>
          </div>

          {/* Delivery Info Box */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[11px] font-bold text-white">Detail & Kontak Pengiriman Penjual:</span>
              <button 
                onClick={handleCopyInstructions}
                className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-emerald-400 bg-emerald-500/100/100/100/100/100/10/50 p-1 px-2.5 rounded-lg border border-emerald-500/15 cursor-pointer"
              >
                <Clipboard size={11} /> Salin Rincian
              </button>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-lg p-4 text-xs font-semibold text-slate-300 leading-relaxed whitespace-pre-wrap select-text">
              {listing.description}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/5">
            <Link 
              href="/dashboard/wallet"
              className="flex-1 text-center py-2.5 rounded-lg border border-white/5 text-xs font-bold text-slate-400 hover:bg-slate-900 no-underline transition-all"
            >
              Cek Transaksi Wallet
            </Link>
            <Link 
              href="/dashboard/marketplace"
              className="flex-1 text-center py-2.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-extrabold no-underline shadow-md transition-all"
            >
              Belanja Lagi
            </Link>
          </div>
        </div>
      ) : (
        /* Standard Listing Details View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          
          {/* Main Details (left, takes 2 cols) */}
          <div className="md:col-span-2 bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm flex flex-col gap-4">
            
            {/* Image & Header */}
            <div>
              <div className="w-full aspect-video bg-slate-900 border border-white/5 rounded-lg overflow-hidden relative mb-4 flex items-center justify-center">
                {listing.imageUrl ? (
                  <img src={listing.imageUrl} alt={listing.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-emerald-800 to-teal-950 flex flex-col items-center justify-center text-white">
                    <ShoppingBag size={48} className="opacity-30 mb-2 stroke-[1.5]" />
                    <span className="text-xs font-black tracking-widest opacity-40">{listing.category}</span>
                  </div>
                )}
                
                {/* Category tag */}
                <div className="absolute top-3 left-3">
                  <span className="inline-block text-[9px] font-extrabold px-3 py-1 rounded-full border border-black/5 bg-white/95 backdrop-blur-[2px] shadow-sm text-emerald-400">
                    {categoryLabels[listing.category] || listing.category}
                  </span>
                </div>
              </div>

              <h1 className="text-base sm:text-lg font-black text-white leading-snug">{listing.title}</h1>
            </div>

            <hr className="border-emerald-50" />

            {/* Seller and Rating */}
            <div className="grid grid-cols-2 gap-4 bg-slate-900 rounded-lg p-4 border border-white/5 select-none">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-emerald-500/100/100/100/100/100/15 text-emerald-400 flex items-center justify-center font-black text-xs shrink-0 overflow-hidden">
                  {listing.seller?.avatar ? (
                    <img src={listing.seller.avatar} alt={listing.seller?.name} className="w-full h-full object-cover" />
                  ) : (
                    listing.seller?.name?.[0] || 'S'
                  )}
                </div>
                <div className="min-w-0">
                  <span className="block text-[8px] text-slate-500 font-extrabold tracking-wider uppercase">Penjual</span>
                  <span className="block text-xs font-extrabold text-white truncate">{listing.seller?.name}</span>
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <span className="block text-[8px] text-slate-500 font-extrabold tracking-wider uppercase">Terjual</span>
                <span className="block text-xs font-extrabold text-white">{listing.soldCount} Produk</span>
              </div>
            </div>

            {/* Description & Instruction */}
            <div>
              <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Info size={14} /> Detail Deskripsi & Informasi Produk
              </h3>
              <div className="bg-slate-900/50 border border-white/5 rounded-lg p-4 text-xs font-semibold text-slate-300 leading-relaxed whitespace-pre-wrap">
                {listing.description}
              </div>
            </div>

            {/* Secure Shopping Info */}
            <div className="p-4 bg-emerald-500/100/100/100/100/100/10/50 border border-emerald-500/15 rounded-lg flex gap-3 items-start select-none">
              <ShieldCheck className="text-emerald-400 shrink-0 mt-0.5" size={16} />
              <div>
                <h4 className="text-[11px] font-bold text-emerald-200 mb-0.5">Garansi Keamanan Platform</h4>
                <p className="text-[10px] text-emerald-300 font-medium leading-relaxed">
                  Kami memastikan saldo Anda terpotong secara instan dan aman. Catatan transaksi dan detail instruksi penjual didokumentasikan sepenuhnya oleh CuanFlix.
                </p>
              </div>
            </div>

          </div>

          {/* Action Box (right, takes 1 col) */}
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm flex flex-col gap-4 select-none">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">Rincian Pembelian</h3>
            
            {/* Price Box */}
            <div className="p-4 rounded-lg bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/15">
              <span className="block text-[8.5px] text-emerald-300 font-extrabold tracking-wider uppercase mb-1">Harga Produk</span>
              <span className="text-xl font-black text-emerald-400">{formatCurrency(price)}</span>
            </div>

            {/* Stock and Wallet Details */}
            <div className="flex flex-col gap-2.5 text-xs border-y border-emerald-50 py-3.5 my-1">
              <div className="flex justify-between font-bold">
                <span className="text-slate-500">Ketersediaan</span>
                <span className={cn(isOutOfStock ? "text-red-500" : "text-emerald-400")}>
                  {isOutOfStock ? "Habis" : `${listing.stock} Stok Tersedia`}
                </span>
              </div>
              <div className="flex justify-between font-bold">
                <span className="text-slate-500">Saldo Dompet Anda</span>
                <span className={cn(isBalanceEnough ? "text-emerald-400" : "text-red-500")}>
                  {formatCurrency(userBalance)}
                </span>
              </div>
            </div>

            {/* Action Buttons based on context */}
            {isOwnProduct ? (
              <div className="bg-amber-500/100/100/100/100/100/10 border border-amber-200 rounded-lg p-3.5 text-center text-xs">
                <p className="font-extrabold text-amber-400 mb-1">Produk Anda Sendiri</p>
                <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                  Anda adalah pemilik dari produk digital ini dan tidak dapat membelinya sendiri.
                </p>
              </div>
            ) : isOutOfStock ? (
              <button 
                disabled 
                className="w-full py-3 bg-slate-700 text-slate-500 font-extrabold rounded-lg text-xs cursor-not-allowed"
              >
                Stok Habis
              </button>
            ) : (
              <button
                onClick={() => setConfirmModal(true)}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg shadow-md text-xs active:scale-95 transition-all cursor-pointer text-center"
              >
                Beli Sekarang
              </button>
            )}

            {/* Warning Message if Balance is insufficient */}
            {!isOwnProduct && !isOutOfStock && !isBalanceEnough && (
              <div className="p-3 bg-red-500/100/100/100/100/100/10 rounded-lg border border-red-500/20 flex gap-2 items-start">
                <AlertCircle size={14} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] text-red-400 font-bold leading-normal">
                    Saldo Anda tidak mencukupi untuk membeli produk ini.
                  </p>
                  <Link 
                    href="/dashboard/topup" 
                    className="text-[9.5px] font-black text-red-400 hover:text-red-800 underline block mt-1"
                  >
                    Lakukan Top Up Sekarang &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-slate-900 w-full max-w-sm rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-emerald-500/15 p-4 select-none">
            <div className="text-center mb-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/100/100/100/100/100/10 text-emerald-400 mb-3 shadow-inner">
                <ShoppingBag size={24} />
              </div>
              <h2 className="text-sm font-bold text-white mb-1">Konfirmasi Pembelian</h2>
              <p className="text-[10px] text-slate-400 leading-normal max-w-xs mx-auto">
                Apakah Anda yakin ingin membeli produk <strong className="text-emerald-200">{listing.title}</strong>? Saldo Anda akan dikurangi secara instan.
              </p>
            </div>

            <div className="bg-slate-900 rounded-lg p-3.5 border border-white/5 flex justify-between items-center text-xs font-bold mb-5">
              <span className="text-slate-500">Total Pembayaran</span>
              <span className="text-emerald-400">{formatCurrency(price)}</span>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmModal(false)}
                className="flex-1 py-2.5 rounded-lg border border-white/5 text-xs font-bold text-slate-400 hover:bg-slate-900 cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleBuyProduct}
                disabled={isPurchasing || !isBalanceEnough}
                className="flex-1 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isPurchasing ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <span>Konfirmasi</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
