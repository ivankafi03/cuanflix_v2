"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { 
  Smartphone, 
  Building, 
  Wallet, 
  CheckCircle2, 
  Info, 
  HelpCircle, 
  Upload, 
  ArrowLeft, 
  Loader2, 
  Sparkles, 
  Copy, 
  Check, 
  Lock, 
  QrCode, 
  Coins,
  FileImage,
  RefreshCw
} from "lucide-react"

const METHODS = [
  { value: 'QRIS', label: 'QRIS DANA', icon: Smartphone, desc: 'Scan QRIS DANA Admin' },
  { value: 'BANK_TRANSFER', label: 'Transfer Bank', icon: Building, desc: 'BCA, Mandiri, BRI, BNI' },
  { value: 'GOPAY', label: 'GoPay', icon: Wallet, desc: 'Dompet Digital GoPay' },
  { value: 'OVO', label: 'OVO', icon: Wallet, desc: 'Dompet Digital OVO' },
  { value: 'DANA', label: 'DANA', icon: Wallet, desc: 'Dompet Digital DANA' },
  { value: 'SHOPEEPAY', label: 'ShopeePay', icon: Wallet, desc: 'Dompet Digital ShopeePay' },
]

const AMOUNTS = [10000, 20000, 50000, 100000, 200000, 500000]

export default function TopupPage() {
  const [method, setMethod] = useState('QRIS')
  const [amount, setAmount] = useState(50000)
  const [customAmount, setCustomAmount] = useState('')
  
  // Sender info fields
  const [accountName, setAccountName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [bankName, setBankName] = useState('')
  
  // Step & Upload states
  const [step, setStep] = useState(1) // 1: Fill form, 2: Pay & Upload Proof
  const [uploading, setUploading] = useState(false)
  const [proofUrl, setProofUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  
  // Copy status indicators
  const [copiedAmount, setCopiedAmount] = useState(false)
  const [copiedNumber, setCopiedNumber] = useState(false)

  // Zoom / Lightbox modal state
  const [isZoomed, setIsZoomed] = useState(false)
  const [adminDanaNumber, setAdminDanaNumber] = useState('0812-3456-7890')

  useEffect(() => {
    fetch('/api/wallet/topup/config')
      .then(r => r.text())
      .then(t => t ? JSON.parse(t) : {})
      .then(d => {
        if (d.adminDanaNumber) {
          setAdminDanaNumber(d.adminDanaNumber)
        }
      })
      .catch(() => {})
  }, [])

  const finalAmount = customAmount ? Math.round(parseFloat(customAmount) * 1000) : amount

  // Copy helper with robust HTTPS/non-secure environment fallback
  function handleCopy(text: string, type: 'amount' | 'number') {
    if (typeof window !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => {
          showCopySuccess(type)
        })
        .catch(() => {
          fallbackCopyText(text, type)
        })
    } else {
      fallbackCopyText(text, type)
    }
  }

  function showCopySuccess(type: 'amount' | 'number') {
    if (type === 'amount') {
      setCopiedAmount(true)
      setTimeout(() => setCopiedAmount(false), 2000)
    } else {
      setCopiedNumber(true)
      setTimeout(() => setCopiedNumber(false), 2000)
    }
    toast.success("Tersalin ke papan klip!")
  }

  function fallbackCopyText(text: string, type: 'amount' | 'number') {
    if (typeof document === 'undefined') return
    const textArea = document.createElement("textarea")
    textArea.value = text
    textArea.style.top = "0"
    textArea.style.left = "0"
    textArea.style.position = "fixed"
    textArea.style.opacity = "0"

    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()

    try {
      const successful = document.execCommand('copy')
      if (successful) {
        showCopySuccess(type)
      } else {
        toast.error("Gagal menyalin teks")
      }
    } catch (err) {
      console.error('Fallback copy failed', err)
      toast.error("Gagal menyalin teks")
    }

    document.body.removeChild(textArea)
  }

  // Handle proof screenshot upload
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return

    const selectedFile = files[0]
    setUploading(true)

    const formData = new FormData()
    formData.append("file", selectedFile)

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()
      if (res.ok) {
        setProofUrl(data.url)
        toast.success("Bukti transfer berhasil diunggah!")
      } else {
        toast.error(data.message || "Gagal mengunggah file")
      }
    } catch {
      toast.error("Gagal mengunggah bukti transfer")
    } finally {
      setUploading(false)
    }
  }

  // Submit complete top-up request to backend
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!proofUrl) {
      toast.error("Harap unggah screenshot bukti transfer terlebih dahulu!")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/wallet/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: finalAmount,
          method,
          accountName,
          accountNumber,
          bankName: bankName || method,
          proofUrl
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Bukti pembayaran terkirim! Admin akan memeriksa segera.')
        // Reset states
        setStep(1)
        setAccountName('')
        setAccountNumber('')
        setBankName('')
        setProofUrl('')
        setCustomAmount('')
        setAmount(50000)
      } else {
        toast.error(data.message || 'Gagal mengirim permintaan')
      }
    } catch {
      toast.error('Terjadi kesalahan server')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {/* Top Banner and Navigation Info */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2 select-none">
            <Coins className="text-emerald-400" size={22} />
            <span>Top Up Saldo</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-semibold">Isi saldo akun Anda melalui transfer instan QRIS dan konfirmasi manual admin.</p>
        </div>

        {/* Visual Stepper */}
        <div className="flex items-center gap-2 bg-slate-900 border border-white/5 px-4 py-2 rounded-lg shadow-sm text-[11px] font-bold select-none self-start sm:self-auto">
          <span className={`px-2 py-0.5 rounded-full ${step === 1 ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-500'}`}>1</span>
          <span className={step === 1 ? 'text-emerald-400' : 'text-slate-500'}>Metode</span>
          <span className="text-slate-300">/</span>
          <span className={`px-2 py-0.5 rounded-full ${step === 2 ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-500'}`}>2</span>
          <span className={step === 2 ? 'text-emerald-400' : 'text-slate-500'}>Bayar</span>
        </div>
      </div>

      <div className="flex flex-col lg:grid lg:grid-cols-[1fr_340px] gap-1.5 md:gap-4 items-start">
        {step === 1 ? (
          /* STEP 1: FORM PENGISIAN */
          <div className="flex flex-col gap-4 bg-slate-900 border border-white/5 p-4 sm:p-7 rounded-t-md rounded-b-none md:rounded-md shadow-sm bg-batik animate-fade-in">
            <h2 className="text-xs font-black text-slate-100 uppercase tracking-widest flex items-center gap-2 select-none border-b border-white/5 pb-3.5">
              <Sparkles size={16} className="text-emerald-400" />
              <span>Langkah 1: Pilih Metode & Isi Pengirim</span>
            </h2>

            {/* Method Selection */}
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block select-none">Pilihan Metode Pembayaran</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 select-none">
                {METHODS.map(m => {
                  const Icon = m.icon
                  const isSelected = method === m.value
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setMethod(m.value)}
                      className={`p-4 rounded-lg border text-left cursor-pointer transition-all duration-200 flex items-center gap-3.5 ${
                        isSelected 
                          ? 'border-emerald-600 bg-emerald-500/100/100/100/100/100/100/10 shadow-[0_4px_16px_rgba(16,185,129,0.06)]' 
                          : 'border-white/5 bg-black/25 hover:bg-white/[0.04] hover:border-white/10'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                        isSelected ? 'bg-emerald-600/10 text-emerald-400' : 'bg-slate-900 text-slate-400'
                      }`}>
                        <Icon size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-black truncate ${isSelected ? 'text-emerald-400' : 'text-slate-200'}`}>{m.label}</div>
                        <div className="text-[9.5px] text-slate-500 font-semibold leading-normal truncate mt-0.5">{m.desc}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Amount Selection */}
            <div className="flex flex-col gap-3.5 border-t border-white/5 pt-5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">Tentukan Nominal Pembayaran</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 select-none">
                {AMOUNTS.map(a => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => { setAmount(a); setCustomAmount('') }}
                    className={`py-3 rounded-lg border text-xs font-extrabold cursor-pointer transition-all duration-150 ${
                      amount === a && !customAmount 
                        ? 'border-emerald-600 bg-slate-900 border-emerald-600 text-emerald-400' 
                        : 'border-white/5 bg-black/25 text-slate-400 hover:text-emerald-400 hover:border-emerald-600 hover:bg-white/[0.04]'
                    }`}
                  >
                    {formatCurrency(a)}
                  </button>
                ))}
              </div>
              
              <div className="relative">
                <input
                  type="number"
                  placeholder="Atau tulis nominal khusus Anda sendiri... (Min. $10.00)"
                  value={customAmount}
                  onChange={e => { setCustomAmount(e.target.value); setAmount(0) }}
                  min="10"
                  step="0.01"
                  className="w-full px-4.5 py-3.5 bg-black/25 text-slate-100 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-black/40 text-xs transition-all font-bold shadow-inner"
                />
              </div>
            </div>

            {/* Sender Detail Inputs */}
            <div className="flex flex-col gap-4 border-t border-white/5 pt-5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">Informasi Rekening Pengirim (Wajib untuk validasi)</label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider pl-1 mb-2 block select-none">Nama Lengkap Pengirim / Pemilik Rekening</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso / @budis"
                    value={accountName}
                    onChange={e => setAccountName(e.target.value)}
                    className="w-full px-4 py-3 bg-black/25 text-slate-100 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-black/40 text-xs font-bold transition-all"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider pl-1 mb-2 block select-none">Nomor HP E-Wallet atau Nomor Rekening Bank</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 0812-9876-5432 / 12345678"
                    value={accountNumber}
                    onChange={e => setAccountNumber(e.target.value)}
                    className="w-full px-4 py-3 bg-black/25 text-slate-100 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-black/40 text-xs font-bold transition-all"
                  />
                </div>
              </div>

              {method === 'BANK_TRANSFER' && (
                <div className="animate-fade-in">
                  <label className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wider pl-1 mb-2 block select-none">Nama Bank Pengirim</label>
                  <input
                    type="text"
                    placeholder="Contoh: BCA, BNI, Mandiri (Untuk ketelitian review)"
                    value={bankName}
                    onChange={e => setBankName(e.target.value)}
                    className="w-full px-4 py-3 bg-black/25 text-slate-100 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500 focus:bg-black/40 text-xs font-bold transition-all"
                  />
                </div>
              )}
            </div>

            {/* Next Button */}
            <button 
              type="button" 
              onClick={() => {
                if (!accountName.trim() || !accountNumber.trim()) {
                  toast.error("Harap isi Nama Pengirim dan Nomor HP/Rekening terlebih dahulu!")
                  return
                }
                if (finalAmount < 10000) {
                  toast.error("Minimal top up adalah $10.00")
                  return
                }
                setStep(2)
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 bg-slate-900 hover:bg-slate-900 active:scale-[0.99] text-white font-black rounded-lg transition-all text-xs border-none cursor-pointer h-12 shadow-md shadow-slate-900/10 select-none mt-2" 
            >
              <span>Lanjutkan ke Pembayaran (Step 2) →</span>
            </button>
          </div>
        ) : (
          /* STEP 2: DUAL COLUMN CHECKOUT PANEL (REDESIGNED) */
          <div className="flex flex-col gap-4 bg-slate-900 border border-white/5 p-4 sm:p-7 rounded-t-md rounded-b-none md:rounded-md shadow-sm bg-batik animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/5 pb-3.5 select-none">
              <button 
                type="button" 
                onClick={() => setStep(1)} 
                className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-100 bg-none border-none cursor-pointer transition-colors"
              >
                <ArrowLeft size={14} />
                <span>Kembali & Ubah</span>
              </button>
              <div className="flex items-center gap-1 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <Lock size={12} className="text-emerald-400" />
                <span>Pembayaran Aman</span>
              </div>
            </div>

            {/* Split Grid Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7 items-stretch">
              
              {/* LEFT COLUMN: QRIS GATE & RECEIPT INVOICE */}
              <div className="flex flex-col gap-4 bg-black/25 border border-white/5 p-4 rounded-lg justify-between">
                
                {/* Official GPN QRIS Card Stand */}
                <div className="relative bg-slate-900 rounded-lg border border-white/5 shadow-md flex flex-col items-center overflow-hidden w-full max-w-[270px] mx-auto">
                  
                  {/* Top Official Red/Blue Banner Bar */}
                  <div className="w-full bg-slate-900 text-white py-2.5 px-4 flex items-center justify-between select-none">
                    {/* QRIS Logo Vector */}
                    <div className="flex items-center gap-0.5">
                      <span className="text-amber-500 font-black text-[13px] tracking-tight">QR</span>
                      <span className="text-teal-400 font-black text-[13px] tracking-tight">IS</span>
                    </div>
                    {/* GPN Badge */}
                    <div className="flex items-center gap-1 text-[8px] font-black tracking-wider bg-white/10 text-slate-100 px-2 py-0.5 rounded uppercase">
                      GPN INDONESIA
                    </div>
                  </div>

                  {/* Merchant Info */}
                  <div className="w-full text-center px-4 py-2 border-b border-white/5 select-none bg-slate-900/60">
                    <p className="text-[10px] font-black text-slate-200 tracking-wider">CUANFLIX DEPOSIT SYSTEM</p>
                    <p className="text-[8px] font-bold text-slate-400 mt-0.5 uppercase">NMID: ID1020260602010</p>
                  </div>
                  
                  {/* Vector Barcode Square with Click-to-Zoom */}
                  <div 
                    onClick={() => setIsZoomed(true)}
                    className="w-[170px] h-[170px] bg-black/40 rounded-lg flex items-center justify-center relative overflow-hidden border border-white/5 shadow-inner mt-4 mb-3 cursor-pointer group/qris"
                    title="Klik untuk memperbesar barcode"
                  >
                    {/* Scanning Laser Bar */}
                    <div className="absolute top-0 left-0 w-full h-[1.5px] bg-emerald-500/100/100/100/100/100/100 shadow-[0_0_8px_#10b981] animate-bounce" />
                    
                    {/* Hover Visual Effect overlay */}
                    <div className="absolute inset-0 bg-slate-900 opacity-0 group-hover/qris:opacity-100 flex flex-col items-center justify-center gap-1 transition-all duration-200 select-none">
                      <span className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1">🔍 Klik untuk Zoom</span>
                    </div>

                    {/* Real QRIS Barcode Image */}
                    <img 
                      src="/qris-dana.jpeg" 
                      alt="DANA QRIS Admin" 
                      className="w-[90%] h-[90%] object-contain select-none rounded-lg transition-transform duration-300 group-hover/qris:scale-105"
                    />
                  </div>
                  
                  {/* DANA Acc & Copy with Download Option */}
                  <div className="w-full px-4 pb-4 select-none flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(adminDanaNumber.replace(/[^0-9]/g, ""), "number")}
                      className="w-full px-3 py-2 bg-slate-900 border border-white/5 hover:border-white/20 rounded-lg text-[10px] font-black text-slate-200 tracking-wide flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                    >
                      <span>No. DANA: {adminDanaNumber}</span>
                      {copiedNumber ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} className="text-slate-400" />}
                    </button>

                    <a
                      href="/qris-dana.jpeg"
                      download="qris-cuanflix.jpeg"
                      onClick={(e) => e.stopPropagation()}
                      className="w-full px-3 py-2 bg-emerald-500/100/100/100/100/100/10 text-emerald-400 border border-white/5 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/15/50 rounded-lg text-[10px] font-black tracking-wide flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all decoration-none text-center"
                    >
                      📥 Simpan / Unduh QRIS
                    </a>
                  </div>
                </div>

                {/* Dotted Cash Invoice Receipt */}
                <div className="bg-slate-900 border border-white/5 rounded-lg p-4 shadow-sm flex flex-col relative select-none">
                  {/* Decorative Side Notches */}
                  <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-slate-900 border-r border-white/5" />
                  <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-slate-900 border-l border-white/5" />
                  
                  <div className="text-center">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Nominal Yang Harus Ditransfer:</span>
                    
                    <div className="flex items-center justify-center gap-2 mt-1">
                      <span className="text-xl font-black text-slate-100 tracking-tight">{formatCurrency(finalAmount)}</span>
                      <button 
                        type="button"
                        onClick={() => handleCopy(finalAmount.toString(), 'amount')}
                        className="p-1.5 bg-slate-900 border border-white/5 hover:bg-slate-700 text-slate-500 hover:text-emerald-400 rounded-lg cursor-pointer transition-all active:scale-90"
                        title="Salin nominal transfer"
                      >
                        {copiedAmount ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                      </button>
                    </div>
                  </div>
                  
                  <div className="border-t border-dashed border-white/5 my-3 pt-3 flex flex-col gap-2 text-[10px] font-semibold text-slate-500">
                    <div className="flex justify-between">
                      <span>Metode</span>
                      <span className="text-slate-200 uppercase font-bold">{method.replace('_', ' ')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pengirim</span>
                      <span className="text-slate-200 font-bold max-w-[120px] truncate">{accountName}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* RIGHT COLUMN: SCREENSHOT UPLOADER & ACTION BUTTON */}
              <div className="flex flex-col gap-4 justify-between">
                
                {/* Uploader Box */}
                <div className="flex flex-col gap-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 block select-none">Unggah Bukti Transfer / Screenshot Pembayaran</label>
                  
                  {proofUrl ? (
                    /* High-Fidelity Image Uploaded Success Preview */
                    <div className="border-2 border-white/5 rounded-lg p-4 bg-slate-900 flex flex-col items-center justify-center min-h-[200px] text-center gap-4 relative overflow-hidden group">
                      {/* Floating hover layer to replace file */}
                      <div className="w-24 h-24 rounded-lg overflow-hidden border border-slate-300 shadow-md bg-slate-900 p-0.5 relative">
                        <img src={proofUrl} alt="Bukti Transfer" className="w-full h-full object-cover rounded-lg" />
                      </div>
                      
                      <div>
                        <span className="text-xs font-black text-emerald-400 flex items-center justify-center gap-1.5 select-none">
                          <CheckCircle2 size={15} /> Screenshot Berhasil Diunggah!
                        </span>
                        <p className="text-[9.5px] text-slate-500 font-semibold mt-1 max-w-[200px] mx-auto leading-relaxed select-none">Bukti transfer terdeteksi aman. Silakan klik tombol verifikasi di bawah.</p>
                      </div>

                      {/* Replace file button action */}
                      <div className="relative mt-1">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                        />
                        <button
                          type="button"
                          className="px-3.5 py-1.5 bg-slate-900 border border-white/5 hover:bg-slate-900 text-[10px] font-bold text-slate-300 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-sm transition-all"
                        >
                          <RefreshCw size={11} /> Ganti Screenshot
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Styled Drag-and-Drop Area */
                    <div className="relative border-2 border-dashed border-white/5 hover:border-emerald-600 rounded-lg p-4 transition-all bg-black/25 hover:bg-black/40 flex flex-col items-center justify-center min-h-[200px] cursor-pointer text-center group">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                        disabled={uploading || submitting}
                      />
                      
                      {uploading ? (
                        /* Spinner loading */
                        <div className="flex flex-col items-center gap-3 text-emerald-400 select-none">
                          <Loader2 className="w-9 h-9 animate-spin" />
                          <span className="text-xs font-black">Sedang mengirim berkas...</span>
                        </div>
                      ) : (
                        /* Initial Upload State */
                        <div className="flex flex-col items-center gap-2.5 select-none">
                          <div className="w-11 h-11 rounded-lg bg-black/40 border border-white/5 flex items-center justify-center text-slate-500 shadow-sm transition-all group-hover:text-emerald-400 group-hover:scale-105">
                            <Upload size={18} />
                          </div>
                          <div>
                            <span className="text-xs font-black text-slate-200">Pilih Screenshot Bukti Transfer</span>
                            <p className="text-[10px] text-slate-400 font-bold max-w-[200px] mx-auto mt-1 leading-normal">Unggah bukti screenshot DANA / mutasi e-wallet Anda yang valid.</p>
                          </div>
                          <span className="text-[9px] text-slate-500 bg-black/40 border border-white/5 px-2 py-0.5 rounded font-extrabold shadow-sm">PNG, JPG (Maks. 5MB)</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Saya Sudah Bayar Action Button */}
                <button 
                  type="button" 
                  onClick={handleSubmit}
                  className="w-full inline-flex items-center justify-center gap-2 py-4 px-4 bg-slate-900 hover:bg-slate-900 active:scale-[0.99] disabled:bg-slate-700 disabled:text-slate-400 text-white font-black rounded-lg transition-all text-xs border-none cursor-pointer h-12.5 shadow-md shadow-slate-900/10 select-none mt-2" 
                  disabled={submitting || uploading || !proofUrl}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Memproses Konfirmasi Pembayaran...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} className="text-emerald-400" />
                      <span>Kirim Bukti & Selesaikan Top Up</span>
                    </>
                  )}
                </button>

              </div>

            </div>
          </div>
        )}

        {/* Right Info Column */}
        <div className="flex flex-col gap-1.5 select-none">
          <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm">
            <h3 className="text-[10px] font-black mb-4 text-slate-100 uppercase tracking-widest flex items-center gap-1.5 border-b border-white/5 pb-2.5">
              <Info size={15} className="text-emerald-400" />
              <span>Detail Transaksi</span>
            </h3>
            <div className="bg-black/25 border border-white/5 rounded-lg p-4 text-xs font-bold leading-relaxed flex flex-col gap-3">
              <div>
                <p className="text-slate-500 text-[9px] font-black uppercase tracking-wider">Metode Pilihan</p>
                <p className="text-xs font-black text-slate-200 mt-0.5 uppercase tracking-wide">{method.replace('_', ' ')}</p>
              </div>
              <div>
                <p className="text-slate-500 text-[9px] font-black uppercase tracking-wider">Jumlah Transfer</p>
                <p className="text-xs font-black text-emerald-400 mt-0.5">{formatCurrency(finalAmount)}</p>
              </div>
              {accountName && (
                <div>
                  <p className="text-slate-500 text-[9px] font-black uppercase tracking-wider">Atas Nama Pengirim</p>
                  <p className="text-xs font-black text-slate-200 mt-0.5 truncate">{accountName}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-900 border border-white/5 rounded-t-none rounded-b-md md:rounded-md p-4 shadow-sm">
            <h4 className="text-[10px] font-black mb-3.5 text-slate-100 uppercase tracking-widest flex items-center gap-1.5 border-b border-white/5 pb-2.5">
              <HelpCircle size={15} className="text-emerald-400" />
              <span>Langkah-Langkah Transfer</span>
            </h4>
            <ol className="list-decimal pl-4.5 text-slate-500 text-[10.5px] leading-relaxed font-bold flex flex-col gap-2.5">
              <li>Pilih metode pembayaran (contoh: **QRIS**) & nominal transfer.</li>
              <li>Isi nama pengirim dan nomor rekening HP Anda.</li>
              <li>Klik **Lanjutkan ke Pembayaran** untuk membuka Barcode QRIS.</li>
              <li>Pindai barcode menggunakan DANA, OVO, GoPay, atau M-Banking Anda.</li>
              <li>Pastikan transfer dengan nominal yang **sama persis** demi akurasi.</li>
              <li>Ambil **screenshot bukti pembayaran** yang sah.</li>
              <li>Unggah screenshot pada uploader, lalu tekan **Saya Sudah Bayar**. Selesai!</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Lightbox / Zoom Modal */}
      {isZoomed && (
        <div 
          className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsZoomed(false)}
        >
          <div 
            className="bg-slate-900 rounded-lg p-4 border border-white/5 shadow-2xl w-full max-w-[360px] flex flex-col items-center gap-4 relative animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button 
              onClick={() => setIsZoomed(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-700 hover:bg-slate-200 text-slate-500 hover:text-slate-100 border-none cursor-pointer flex items-center justify-center font-bold text-lg transition-colors"
            >
              ×
            </button>

            <div className="text-center w-full border-b border-white/5 pb-3">
              <h3 className="text-xs font-black text-slate-200 tracking-wider">CUANFLIX DEPOSIT SYSTEM</h3>
              <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Scan or Save to Pay</p>
            </div>

            {/* High-Res QRIS */}
            <div className="w-[280px] h-[280px] bg-slate-900 rounded-lg border border-white/5 shadow-inner flex items-center justify-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[1.5px] bg-emerald-500/100/100/100/100/100/100 shadow-[0_0_8px_#10b981] animate-bounce" />
              <img 
                src="/qris-dana.jpeg" 
                alt="DANA QRIS Admin Full" 
                className="w-[95%] h-[95%] object-contain rounded-lg select-none"
              />
            </div>

            {/* Action buttons in zoom */}
            <div className="w-full flex flex-col gap-2 mt-2">
              <a
                href="/qris-dana.jpeg"
                download="qris-cuanflix.jpeg"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-lg text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all decoration-none text-center shadow-md shadow-emerald-600/10"
              >
                📥 Unduh Barcode Ke Galeri
              </a>
              <button
                type="button"
                onClick={() => handleCopy(adminDanaNumber.replace(/[^0-9]/g, ""), "number")}
                className="w-full py-3 bg-slate-900 hover:bg-slate-700 border border-white/5 rounded-lg text-xs font-black text-slate-200 tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <span>No. DANA: {adminDanaNumber}</span>
                {copiedNumber ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-slate-400" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
