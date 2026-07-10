"use client"
import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { formatCurrency } from "@/lib/utils"
import { Building, Wallet, ArrowDownCircle, Info, Landmark } from "lucide-react"

const METHODS = [
  { value: 'BANK_TRANSFER', label: 'Transfer Bank', icon: Landmark },
  { value: 'GOPAY', label: 'GoPay', icon: Wallet },
  { value: 'OVO', label: 'OVO', icon: Wallet },
  { value: 'DANA', label: 'DANA', icon: Wallet },
  { value: 'SHOPEEPAY', label: 'ShopeePay', icon: Wallet },
]

const BANK_OPTIONS = [
  { value: 'BCA', label: 'BCA (Bank Central Asia)' },
  { value: 'MANDIRI', label: 'Bank Mandiri' },
  { value: 'BRI', label: 'BRI (Bank Rakyat Indonesia)' },
  { value: 'BNI', label: 'BNI (Bank Negara Indonesia)' },
  { value: 'BSI', label: 'BSI (Bank Syariah Indonesia)' },
  { value: 'CIMB_NIAGA', label: 'CIMB Niaga' },
  { value: 'PERMATA', label: 'Permata Bank' },
  { value: 'JAGO', label: 'Bank Jago' },
  { value: 'DANAMON', label: 'Bank Danamon' },
  { value: 'OTHER', label: 'Bank Lainnya...' },
]

export default function WithdrawPage() {
  const [balance, setBalance] = useState(0)
  const [form, setForm] = useState({ amount: '', method: 'BANK_TRANSFER', recipientName: '', accountNumber: '', bankName: 'BCA' })
  const [customBankName, setCustomBankName] = useState('')
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const [minWithdraw, setMinWithdraw] = useState(50000)
  const [isFirstTime, setIsFirstTime] = useState(false)
  const [minWithdrawFirst, setMinWithdrawFirst] = useState(300)
  const [minWithdrawSubsequent, setMinWithdrawSubsequent] = useState(50000)

  useEffect(() => {
    fetch('/api/user')
      .then(r => r.text())
      .then(t => t ? JSON.parse(t) : {})
      .then(d => setBalance(d.balance || 0))
      .catch(() => {})

    fetch('/api/wallet/withdraw')
      .then(r => r.text())
      .then(t => t ? JSON.parse(t) : [])
      .then(d => Array.isArray(d) && setHistory(d))
      .catch(() => {})

    fetch('/api/wallet/withdraw/config')
      .then(r => r.text())
      .then(t => t ? JSON.parse(t) : {})
      .then(d => {
        if (d.minWithdraw !== undefined) {
          setMinWithdraw(d.minWithdraw)
        }
        if (d.isFirstTime !== undefined) {
          setIsFirstTime(d.isFirstTime)
        }
        if (d.minWithdrawFirst !== undefined) {
          setMinWithdrawFirst(d.minWithdrawFirst)
        }
        if (d.minWithdrawSubsequent !== undefined) {
          setMinWithdrawSubsequent(d.minWithdrawSubsequent)
        }
      })
      .catch(() => {})
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    // Validasi Nama Penerima
    if (form.recipientName.trim().length < 3) {
      toast.error('Nama Penerima minimal 3 karakter!')
      return
    }

    // Validasi Nomor Rekening / ID
    const accNum = form.accountNumber.trim()
    if (form.method === 'BANK_TRANSFER') {
      if (accNum.length < 8 || accNum.length > 18) {
        toast.error('Nomor rekening bank umumnya 8-18 digit!')
        return
      }
    } else {
      if (accNum.length < 9 || accNum.length > 14) {
        toast.error('Nomor HP E-Wallet umumnya 9-14 digit!')
        return
      }
    }

    // Validasi Bank
    let finalBankName = form.bankName
    if (form.method === 'BANK_TRANSFER') {
      if (form.bankName === 'OTHER') {
        if (!customBankName.trim()) {
          toast.error('Silakan isi nama Bank Lainnya!')
          return
        }
        finalBankName = customBankName.trim().toUpperCase()
      }
    } else {
      // Otomatis set nama bank ke jenis e-wallet jika bukan transfer bank
      const matchedMethod = METHODS.find(m => m.value === form.method)
      finalBankName = matchedMethod ? matchedMethod.label : form.method
    }

    const amount = Math.round(parseFloat(form.amount) * 1000)
    if (!amount || amount < minWithdraw) { 
      toast.error(`Minimal withdraw adalah ${formatCurrency(minWithdraw)}`)
      return 
    }
    if (amount > balance) { toast.error('Saldo tidak mencukupi'); return }
    
    setLoading(true)
    try {
      const payload = {
        amount,
        method: form.method,
        recipientName: form.recipientName.trim().toUpperCase(),
        accountNumber: accNum,
        bankName: finalBankName,
      }
      
      const res = await fetch('/api/wallet/withdraw', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(payload) 
      })
      const data = await res.json()
      
      if (res.ok) {
        toast.success('Permintaan withdraw berhasil dikirim! Estimasi 1x24 jam')
        setForm({ amount: '', method: 'BANK_TRANSFER', recipientName: '', accountNumber: '', bankName: 'BCA' })
        setCustomBankName('')
        setBalance(prev => prev - amount)
        
        fetch('/api/wallet/withdraw')
          .then(r => r.text())
          .then(t => t ? JSON.parse(t) : [])
          .then(d => Array.isArray(d) && setHistory(d))
          .catch(() => {})
      } else { 
        toast.error(data.message || 'Gagal mengirim permintaan') 
      }
    } catch { 
      toast.error('Terjadi kesalahan') 
    } finally { 
      setLoading(false) 
    }
  }

  const statusColor: Record<string, string> = { 
    PENDING: 'bg-amber-500/100/100/100/10 text-amber-500 border-[#f59e0b]/20', 
    PROCESSING: 'bg-slate-900 text-[#059669] border-[#059669]/20', 
    COMPLETED: 'bg-slate-900 text-[#059669] border-[#059669]/20', 
    REJECTED: 'bg-red-500/100/100/100/10 text-red-400 border-[#c5221f]/20' 
  }

  return (
    <>
      <div className="mb-8 select-none">
        <h1 className="text-lg font-extrabold text-slate-200 tracking-tight">Withdraw Saldo</h1>
        <p className="text-sm text-slate-400 mt-1">Tarik saldo hasil kerja keras Anda langsung ke rekening atau dompet digital.</p>
      </div>

      <div className="flex flex-col md:grid md:grid-cols-2 gap-1.5 md:gap-4">
        <form onSubmit={handleSubmit} className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 flex flex-col gap-4 shadow-sm">
          {isFirstTime && (
            <div className="bg-emerald-500/100/100/100/100/100/10 border border-white/5 rounded-t-md rounded-b-none md:rounded-md p-4 flex items-start gap-3 select-none">
              <Info size={18} className="text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-extrabold text-white">Selamat! Anda Berhak Penarikan Pertama Khusus</p>
                <p className="text-[11px] text-emerald-400 font-semibold mt-1">
                  Sebagai member baru, penarikan pertama Anda hanya memiliki batas minimal <strong className="text-emerald-300">{formatCurrency(minWithdrawFirst)}</strong> (sama dengan bonus saldo pendaftaran Anda).
                </p>
                <p className="text-[10px] text-emerald-400/80 font-medium mt-1">
                  * Setelah penarikan pertama ini diajukan, batas minimal penarikan selanjutnya akan kembali normal ke {formatCurrency(minWithdrawSubsequent)}.
                </p>
              </div>
            </div>
          )}

          {!isFirstTime && (
            <div className="bg-slate-900 border border-white/5 rounded-t-md rounded-b-none md:rounded-md p-4 flex items-start gap-3 select-none">
              <Info size={18} className="text-slate-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-extrabold text-slate-200">Ketentuan Penarikan Normal</p>
                <p className="text-[11px] text-slate-600 font-medium mt-1">
                  Batas penarikan saldo reguler adalah sebesar <strong className="text-emerald-400">{formatCurrency(minWithdrawSubsequent)}</strong>. Permintaan Anda akan divalidasi dan diproses dalam waktu 1x24 jam.
                </p>
              </div>
            </div>
          )}

          <div className="bg-slate-900 border border-white/5 rounded-none md:rounded-md p-4 shadow-sm flex items-center justify-between select-none">
            <div>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Saldo Tersedia</p>
              <p className="text-2xl font-black text-[#059669] mt-1">{formatCurrency(balance)}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-[#059669] flex items-center justify-center">
              <Landmark size={20} />
            </div>
          </div>

          <div className="flex flex-col gap-2 select-none">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Metode Withdraw</label>
            <div className="flex gap-2 flex-wrap">
              {METHODS.map(m => {
                const Icon = m.icon
                const isSelected = form.method === m.value
                return (
                  <button 
                    key={m.value} 
                    type="button" 
                    onClick={() => {
                      setForm(p => ({ 
                        ...p, 
                        method: m.value,
                        // Reset bankName to default 'BCA' if changing back to BANK_TRANSFER
                        bankName: m.value === 'BANK_TRANSFER' ? 'BCA' : m.label
                      }))
                    }} 
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                      isSelected 
                        ? 'border-[#059669] bg-slate-900 text-[#059669]' 
                        : 'border-white/5 bg-slate-900 text-slate-400 hover:text-[#059669]'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{m.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Nama Penerima</label>
            <input 
              type="text" 
              placeholder="Contoh: ADI WIJAYA (Sesuai nama rekening)" 
              value={form.recipientName} 
              onChange={e => {
                // Hanya izinkan huruf, spasi, kutip, titik
                const sanitized = e.target.value.replace(/[^a-zA-Z\s'.]/g, '')
                setForm(p => ({ ...p, recipientName: sanitized }))
              }} 
              required 
              className="w-full px-4 py-2.5 bg-slate-900 text-slate-200 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500 text-xs h-10 transition-all font-semibold"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">
              {form.method === 'BANK_TRANSFER' ? 'Nomor Rekening' : `Nomor HP ${form.method}`}
            </label>
            <input 
              type="text" 
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={form.method === 'BANK_TRANSFER' ? 'Contoh: 1234567890' : 'Contoh: 081234567890'} 
              value={form.accountNumber} 
              onChange={e => {
                // Hanya izinkan angka
                const sanitized = e.target.value.replace(/[^0-9]/g, '')
                setForm(p => ({ ...p, accountNumber: sanitized }))
              }} 
              required 
              className="w-full px-4 py-2.5 bg-slate-900 text-slate-200 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500 text-xs h-10 transition-all font-semibold"
            />
          </div>

          {form.method === 'BANK_TRANSFER' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Nama Bank</label>
              <select
                value={form.bankName}
                onChange={e => setForm(p => ({ ...p, bankName: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-900 text-slate-200 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500 text-xs h-10 transition-all font-semibold cursor-pointer"
              >
                {BANK_OPTIONS.map(b => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>
          )}

          {form.method === 'BANK_TRANSFER' && form.bankName === 'OTHER' && (
            <div className="flex flex-col gap-1.5 animate-in fade-in duration-200">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Nama Bank Lainnya</label>
              <input 
                type="text" 
                placeholder="Masukkan nama bank Anda (misal: Bank Mega)" 
                value={customBankName} 
                onChange={e => setCustomBankName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))} 
                required
                className="w-full px-4 py-2.5 bg-slate-900 text-slate-200 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500 text-xs h-10 transition-all font-semibold"
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Nominal Withdraw</label>
            <input 
              type="number" 
              placeholder={`Minimal ${formatCurrency(minWithdraw)}`} 
              value={form.amount} 
              onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} 
              min={minWithdraw / 1000} 
              step="0.01"
              required 
              className="w-full px-4 py-2.5 bg-slate-900 text-slate-200 placeholder-slate-500 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500 text-xs h-10 transition-all font-semibold"
            />
          </div>

          <button 
            id="withdraw-submit" 
            type="submit" 
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold rounded-lg transition-all text-xs border-none cursor-pointer h-11 shadow-sm select-none" 
            disabled={loading}
          >
            <ArrowDownCircle size={14} />
            <span>{loading ? 'Mengirim...' : 'Ajukan Withdraw'}</span>
          </button>
        </form>

        <div className="bg-slate-900 border border-white/5 rounded-t-none rounded-b-md md:rounded-md p-4 shadow-sm flex flex-col select-none">
          <h3 className="text-xs font-extrabold mb-4 text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
            <Landmark size={16} className="text-[#059669]" />
            <span>Riwayat Withdraw</span>
          </h3>
          {history.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-slate-400">
              <p className="text-sm font-medium">Belum ada riwayat withdraw</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5 overflow-y-auto max-h-[360px] pr-1">
              {history.map((wd: any) => (
                <div key={wd.id} className="p-4 bg-slate-900 border border-white/5 rounded-lg flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-extrabold text-red-400">{formatCurrency(wd.amount)}</span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-extrabold border ${statusColor[wd.status]}`}>{wd.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-bold">{wd.method} • {wd.accountNumber}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
