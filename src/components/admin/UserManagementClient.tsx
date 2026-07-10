"use client"

import React, { useState } from "react"
import { Search, ShieldAlert, Ban, Coins, Sliders, X, UserX, UserCheck, Crown, PlusCircle, Key } from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils"
import toast from "react-hot-toast"
import { useRouter } from "next/navigation"

interface UserWithLevel {
  id: string
  name: string
  email: string
  role: string
  isBanned: boolean
  lockedAt: string | null
  loginAttempts: number
  advertiserRep: string
  workerRep: string
  createdAt: Date | string
  vipUntil: string | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  balance: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  escrowBalance: any
  level: {
    name: string
  } | null
}

interface Props {
  initialUsers: UserWithLevel[]
}

export function UserManagementClient({ initialUsers }: Props) {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedUser, setSelectedUser] = useState<UserWithLevel | null>(null)
  const [activeTab, setActiveTab] = useState<'warn' | 'fine' | 'ban' | 'reputation' | 'balance' | 'password'>('warn')
  const [cardTop, setCardTop] = useState(0) // px from viewport top for centering
  const [newPassword, setNewPassword] = useState("")

  // Form states for moderation actions
  const [warnMessage, setWarnMessage] = useState("")
  const [fineAmount, setFineAmount] = useState("")
  const [fineReason, setFineReason] = useState("")
  const [advRep, setAdvRep] = useState("")
  const [workRep, setWorkRep] = useState("")
  const [userRole, setUserRole] = useState("")
  const [loading, setLoading] = useState(false)

  // Add balance states
  const [addBalanceAmount, setAddBalanceAmount] = useState("")
  const [addBalanceReason, setAddBalanceReason] = useState("")
  const [addBalanceOtp, setAddBalanceOtp] = useState("")
  const [otpCooldown, setOtpCooldown] = useState(0)
  const [sendingOtp, setSendingOtp] = useState(false)

  React.useEffect(() => {
    if (otpCooldown <= 0) return
    const timer = setInterval(() => {
      setOtpCooldown(prev => prev - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [otpCooldown])

  const filteredUsers = initialUsers.filter((user) => {
    const query = searchQuery.toLowerCase()
    return (
      (user.name || "").toLowerCase().includes(query) ||
      (user.email || "").toLowerCase().includes(query)
    )
  })

  const openModeration = (user: UserWithLevel) => {
    // Center card on visible viewport (works regardless of scroll position)
    const APPROX_CARD_H = 300
    const top = Math.max(12, (window.innerHeight - APPROX_CARD_H) / 2)
    setCardTop(top)

    setSelectedUser(user)
    setActiveTab('warn')
    setWarnMessage("")
    setFineAmount("")
    setFineReason("")
    setAddBalanceAmount("")
    setAddBalanceReason("")
    setAddBalanceOtp("")
    setNewPassword("")
    setAdvRep(user.advertiserRep)
    setWorkRep(user.workerRep)
    setUserRole(user.role)
  }

  const handleSendOtp = async () => {
    if (otpCooldown > 0 || sendingOtp) return
    setSendingOtp(true)
    try {
      const res = await fetch("/api/admin/directory-service/send-otp", {
        method: "POST",
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || "OTP berhasil terkirim ke email Anda")
        setOtpCooldown(60)
      } else {
        toast.error(data.message || "Gagal mengirim OTP")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi")
    } finally {
      setSendingOtp(false)
    }
  }

  const handleAction = async (actionType: 'BAN' | 'UNBAN' | 'WARN' | 'FINE' | 'REPUTATION' | 'ADD_BALANCE' | 'CHANGE_PASSWORD') => {
    if (!selectedUser) return
    setLoading(true)

    let payload: any = { action: actionType }
    if (actionType === 'WARN') {
      if (!warnMessage.trim()) {
        toast.error("Pesan peringatan tidak boleh kosong")
        setLoading(false)
        return
      }
      payload.message = warnMessage
    } else if (actionType === 'FINE') {
      const amount = Number(fineAmount)
      if (isNaN(amount) || amount <= 0) {
        toast.error("Nominal denda harus lebih dari 0")
        setLoading(false)
        return
      }
      if (!fineReason.trim()) {
        toast.error("Alasan denda wajib diisi")
        setLoading(false)
        return
      }
      payload.amount = amount * 1000
      payload.reason = fineReason
    } else if (actionType === 'ADD_BALANCE') {
      const amount = Number(addBalanceAmount)
      if (isNaN(amount) || amount <= 0) {
        toast.error("Nominal tambah saldo harus lebih dari 0")
        setLoading(false)
        return
      }
      if (amount > 100) {
        toast.error("Nominal tambah saldo maksimal $100.00 sekali transaksi")
        setLoading(false)
        return
      }
      if (!addBalanceReason.trim()) {
        toast.error("Alasan tambah saldo wajib diisi")
        setLoading(false)
        return
      }
      if (!addBalanceOtp.trim()) {
        toast.error("Kode OTP wajib diisi")
        setLoading(false)
        return
      }
      payload.amount = amount
      payload.reason = addBalanceReason
      payload.otp = addBalanceOtp
    } else if (actionType === 'REPUTATION') {
      payload.advertiserRep = advRep
      payload.workerRep = workRep
      payload.role = userRole
    } else if (actionType === 'CHANGE_PASSWORD') {
      if (!newPassword.trim() || newPassword.trim().length < 8) {
        toast.error("Password baru minimal 8 karakter")
        setLoading(false)
        return
      }
      payload.newPassword = newPassword.trim()
    }

    try {
      const res = await fetch(`/api/admin/directory-service/${selectedUser.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || "Gagal memproses tindakan")
      }

      toast.success(data.message || "Tindakan berhasil diterapkan")
      setSelectedUser(null)
      // Non-blocking refresh — don't await, UI closes immediately
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan")
    } finally {
      setLoading(false)
    }
  }

  const handleUnlockAccount = async () => {
    if (!selectedUser) return
    setLoading(true)
    try {
      const res = await fetch('/api/admin/unlock-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: selectedUser.id })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal membuka kunci')
      toast.success('Akun berhasil dibuka kuncinya!')
      setSelectedUser(null)
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  // Predefined compact warning templates
  const warningTemplates = [
    { label: "Bukti Palsu", text: "Mengirimkan bukti tangkapan layar kosong / palsu pada pengerjaan tugas." },
    { label: "Spam Pengerjaan", text: "Terdeteksi melakukan spam pengerjaan tugas berulang kali." },
    { label: "Sosmed Palsu", text: "Harap gunakan akun asli sosial media saat menyelesaikan tugas." },
  ]

  // Predefined compact fine templates
  const fineTemplates = [
    { label: "Spam ($5)", amount: "5", reason: "Spam bukti pengerjaan palsu" },
    { label: "Palsu ($10)", amount: "10", reason: "Screenshot palsu berulang" },
    { label: "Iklan ($25)", amount: "25", reason: "Advertiser memanipulasi link tugas" },
  ]

  return (
    <div className="flex flex-col gap-4">
      {/* CSS Keyframes for mini slide-in drawer */}
      <style>{`
        @keyframes slideInRightMini {
          from { transform: translateX(110%); opacity: 0.8; }
          to   { transform: translateX(0);    opacity: 1;   }
        }
        @keyframes slideUpMini {
          from { transform: translate(-50%, calc(-50% + 16px)); opacity: 0; }
          to   { transform: translate(-50%, -50%);              opacity: 1; }
        }
        @keyframes tabFadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .tab-content { animation: tabFadeIn 0.15s ease-out both; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .spinner { animation: spin 0.7s linear infinite; display: inline-block; }
      `}</style>

      {/* Search Input Bar */}
      <div className="relative w-full max-w-md select-none">
        <input 
          type="text" 
          placeholder="Cari user berdasarkan nama atau email..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-slate-900 text-white placeholder-gray-400 border border-emerald-500/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs shadow-sm"
        />
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      </div>

      {filteredUsers.length === 0 ? (
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-12 text-center text-slate-400 text-xs shadow-sm bg-batik">
          Tidak ada pengguna yang cocok dengan pencarian &quot;{searchQuery}&quot;
        </div>
      ) : (
        <>
          {/* Desktop Table Card Layout */}
          <div className="hidden md:block bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm bg-batik">
            <div className="overflow-x-auto scrollbar-none">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-emerald-500/10 text-left">
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider pr-4">Nama</th>
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider pr-4">Email</th>
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider pr-4">Role</th>
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider pr-4">Level</th>
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider pr-4">Saldo Utama</th>
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider pr-4">Saldo Escrow</th>
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider pr-4">Bergabung</th>
                    <th className="pb-4 text-[10px] font-extrabold text-white uppercase tracking-wider text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50/30">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10/20 transition-colors duration-150">
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-sm shadow-emerald-500/10">
                            {user.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[13px] font-extrabold text-white leading-none">{user.name}</span>
                            {user.vipUntil && new Date(user.vipUntil) > new Date() && (
                              <span className="mt-1 text-[8px] font-extrabold tracking-wider text-amber-400 uppercase flex items-center gap-0.5">
                                <Crown size={8} className="fill-amber-600 shrink-0" /> VIP Aktif
                              </span>
                            )}
                            {user.isBanned && (
                              <span className="mt-1 text-[8px] font-extrabold tracking-wider text-red-400 uppercase">
                                🚫 Dibekukan
                              </span>
                            )}
                            {user.lockedAt && (
                              <span className="mt-0.5 text-[8px] font-extrabold tracking-wider text-amber-400 uppercase">
                                🔒 Login Terkunci
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 pr-4 text-[13px] font-semibold text-slate-300">{user.email}</td>
                      <td className="py-4 pr-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold border ${
                          user.role === 'ADMIN' 
                            ? 'bg-red-500/100/100/100/100/100/10 text-red-400 border-red-500/20/30' 
                            : 'bg-emerald-500/100/100/100/100/100/10 text-emerald-400 border-emerald-500/15'
                        }`}>
                          {user.role === 'ADMIN' ? 'Admin' : 'Member'}
                        </span>
                      </td>
                      <td className="py-4 pr-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-extrabold text-amber-400 bg-amber-500/100/100/100/100/100/100/10 shadow-sm shadow-amber-500/5">
                          {user.level?.name || "Newbie"}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-[13px] font-black text-emerald-400">{formatCurrency(user.balance)}</td>
                      <td className="py-4 pr-4 text-[13px] font-black text-amber-400">{formatCurrency(user.escrowBalance)}</td>
                      <td className="py-4 pr-4 text-[11px] font-bold text-slate-500">{formatDate(user.createdAt)}</td>
                      <td className="py-4 text-right">
                        <button 
                          onClick={() => openModeration(user)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 text-slate-300 border border-white/5 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10 hover:text-emerald-400 hover:border-emerald-500/40/60 transition-all cursor-pointer shadow-sm active:scale-95"
                        >
                          <Sliders size={12} />
                          Tindak
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards Layout */}
          <div className="block md:hidden flex flex-col gap-3">
            {filteredUsers.map((user) => (
              <div key={user.id} className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm bg-batik flex flex-col gap-3">
                {/* Header row: Name, created date, and role */}
                <div className="flex justify-between items-center gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-sm shadow-emerald-500/10">
                      {user.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-white truncate leading-tight flex items-center gap-1.5">
                        {user.name}
                        {user.vipUntil && new Date(user.vipUntil) > new Date() && (
                          <span className="text-[8px] font-extrabold px-1.5 py-0.5 bg-amber-500/100/100/100/100/100/15 text-amber-400 rounded flex items-center gap-0.5">
                            <Crown size={8} className="fill-amber-700 shrink-0" /> VIP
                          </span>
                        )}
                        {user.isBanned && (
                          <span className="text-[8px] font-extrabold px-1.5 py-0.5 bg-red-500/100/100/100/100/100/15 text-red-400 rounded">
                            BANNED
                          </span>
                        )}
                        {user.lockedAt && (
                          <span className="text-[8px] font-extrabold px-1.5 py-0.5 bg-amber-500/100/100/100/100/100/15 text-amber-400 rounded">
                            🔒 LOCKED
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{formatDate(user.createdAt)}</p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold border shrink-0 ${
                    user.role === 'ADMIN' 
                      ? 'bg-red-500/100/100/100/100/100/10 text-red-400 border-red-500/20/30' 
                      : 'bg-emerald-500/100/100/100/100/100/10 text-emerald-400 border-emerald-500/15'
                  }`}>
                    {user.role === 'ADMIN' ? 'Admin' : 'Member'}
                  </span>
                </div>

                {/* Email Box */}
                <div className="text-[11px] font-bold text-white bg-slate-900 border border-emerald-500/10 rounded-lg p-2 px-3 truncate select-all">
                  {user.email}
                </div>

                {/* Stats row: Level, balances */}
                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-emerald-500/10 text-center">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-slate-500 font-extrabold uppercase tracking-wide">Level</span>
                    <span className="text-[10px] font-extrabold text-amber-400">
                      {user.level?.name || "Newbie"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-slate-500 font-extrabold uppercase tracking-wide">Saldo Utama</span>
                    <span className="text-[11px] font-black text-emerald-400">{formatCurrency(user.balance)}</span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-slate-500 font-extrabold uppercase tracking-wide">Saldo Escrow</span>
                    <span className="text-[11px] font-black text-amber-400">{formatCurrency(user.escrowBalance)}</span>
                  </div>
                </div>

                {/* Mobile Manage Button */}
                <div className="pt-2.5 border-t border-emerald-500/10">
                  <button 
                    onClick={() => openModeration(user)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-slate-900 text-slate-300 border border-white/5 hover:bg-emerald-500/100/100/100/100/100/100/100/100/100/100/100/10 hover:text-emerald-400 hover:border-emerald-500/40/60 transition-all cursor-pointer active:scale-95"
                  >
                    <Sliders size={13} />
                    Tindak / Kelola Member
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Moderation Actions Popup Modal */}
      {selectedUser && (
        <>
          {/* Backdrop: transparan di desktop, gelap di mobile */}
          <div 
            className="fixed inset-0 z-[998] bg-transparent sm:bg-transparent bg-black/30" 
            onClick={() => setSelectedUser(null)} 
          />

          {/* MOBILE: Modal tengah layar */}
          <div 
            className="sm:hidden fixed z-[999] bg-slate-900 rounded-lg shadow-[0_16px_48px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden"
            style={{
              width: 'calc(100% - 2rem)',
              left: '50%',
              top: '50%',
              animation: 'slideUpMini 0.3s cubic-bezier(0.16, 1, 0.3, 1) both'
            }}
          >
            {/* ===== MOBILE CARD CONTENT (identical structure) ===== */}
            <ModerationCardContent
              selectedUser={selectedUser}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              warnMessage={warnMessage}
              setWarnMessage={setWarnMessage}
              fineAmount={fineAmount}
              setFineAmount={setFineAmount}
              fineReason={fineReason}
              setFineReason={setFineReason}
              advRep={advRep}
              setAdvRep={setAdvRep}
              workRep={workRep}
              setWorkRep={setWorkRep}
              userRole={userRole}
              setUserRole={setUserRole}
              loading={loading}
              warningTemplates={warningTemplates}
              fineTemplates={fineTemplates}
              handleAction={handleAction}
              handleUnlockAccount={handleUnlockAccount}
              onClose={() => setSelectedUser(null)}
              addBalanceAmount={addBalanceAmount}
              setAddBalanceAmount={setAddBalanceAmount}
              addBalanceReason={addBalanceReason}
              setAddBalanceReason={setAddBalanceReason}
              addBalanceOtp={addBalanceOtp}
              setAddBalanceOtp={setAddBalanceOtp}
              otpCooldown={otpCooldown}
              sendingOtp={sendingOtp}
              handleSendOtp={handleSendOtp}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
            />
          </div>

          {/* DESKTOP: Drawer kanan (slide from right) */}
          <div 
            className="hidden sm:flex fixed right-4 flex-col w-[250px] h-fit bg-slate-900 rounded-lg shadow-[0_12px_40px_rgba(0,0,0,0.08)] overflow-hidden border-none z-[999]"
            style={{ top: cardTop, animation: 'slideInRightMini 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
          >
            <ModerationCardContent
              selectedUser={selectedUser}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              warnMessage={warnMessage}
              setWarnMessage={setWarnMessage}
              fineAmount={fineAmount}
              setFineAmount={setFineAmount}
              fineReason={fineReason}
              setFineReason={setFineReason}
              advRep={advRep}
              setAdvRep={setAdvRep}
              workRep={workRep}
              setWorkRep={setWorkRep}
              userRole={userRole}
              setUserRole={setUserRole}
              loading={loading}
              warningTemplates={warningTemplates}
              fineTemplates={fineTemplates}
              handleAction={handleAction}
              handleUnlockAccount={handleUnlockAccount}
              onClose={() => setSelectedUser(null)}
              addBalanceAmount={addBalanceAmount}
              setAddBalanceAmount={setAddBalanceAmount}
              addBalanceReason={addBalanceReason}
              setAddBalanceReason={setAddBalanceReason}
              addBalanceOtp={addBalanceOtp}
              setAddBalanceOtp={setAddBalanceOtp}
              otpCooldown={otpCooldown}
              sendingOtp={sendingOtp}
              handleSendOtp={handleSendOtp}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
            />
          </div>
        </>
      )}
    </div>
  )
}

// ──────────────── Shared card content component (used for both mobile & desktop) ──────────────────────────
interface CardProps {
  selectedUser: {
    id: string; name: string; email: string; isBanned: boolean
    lockedAt: string | null; loginAttempts: number
    balance: any; advertiserRep: string; workerRep: string
  }
  activeTab: 'warn' | 'fine' | 'ban' | 'reputation' | 'balance' | 'password'
  setActiveTab: (t: 'warn' | 'fine' | 'ban' | 'reputation' | 'balance' | 'password') => void
  warnMessage: string; setWarnMessage: (v: string) => void
  fineAmount: string;  setFineAmount:  (v: string) => void
  fineReason: string;  setFineReason:  (v: string) => void
  advRep: string;      setAdvRep:      (v: string) => void
  workRep: string;     setWorkRep:     (v: string) => void
  userRole: string;    setUserRole:    (v: string) => void
  loading: boolean
  warningTemplates: { label: string; text: string }[]
  fineTemplates: { label: string; amount: string; reason: string }[]
  handleAction: (a: 'BAN' | 'UNBAN' | 'WARN' | 'FINE' | 'REPUTATION' | 'ADD_BALANCE' | 'CHANGE_PASSWORD') => void
  handleUnlockAccount: () => void
  onClose: () => void
  addBalanceAmount: string; setAddBalanceAmount: (v: string) => void
  addBalanceReason: string; setAddBalanceReason: (v: string) => void
  addBalanceOtp: string; setAddBalanceOtp: (v: string) => void
  otpCooldown: number
  sendingOtp: boolean
  handleSendOtp: () => void
  newPassword: string; setNewPassword: (v: string) => void
}


function ModerationCardContent({
  selectedUser, activeTab, setActiveTab,
  warnMessage, setWarnMessage,
  fineAmount, setFineAmount, fineReason, setFineReason,
  advRep, setAdvRep, workRep, setWorkRep, userRole, setUserRole,
  loading, warningTemplates, fineTemplates, handleAction, handleUnlockAccount, onClose,
  addBalanceAmount, setAddBalanceAmount, addBalanceReason, setAddBalanceReason,
  addBalanceOtp, setAddBalanceOtp, otpCooldown, sendingOtp, handleSendOtp,
  newPassword, setNewPassword,
}: CardProps) {

  // Reusable spinner SVG
  const Spinner = () => (
    <svg className="spinner" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/>
      <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"/>
    </svg>
  )

  return (
    <>
      {/* Header */}
      <div className="p-3 flex items-center justify-between select-none bg-slate-900/50">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white text-[10px] font-extrabold shrink-0 shadow-sm">
            {selectedUser.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="text-[11px] font-extrabold text-slate-200 leading-none truncate flex items-center gap-1">
              {selectedUser.name}
              {selectedUser.isBanned && (
                <span className="text-[7px] font-black px-1 bg-red-500/100/100/100/100/100/15 text-red-400 rounded uppercase">Banned</span>
              )}
            </h3>
            <span className="text-[8.5px] text-slate-500 font-semibold block mt-0.5 truncate">{selectedUser.email}</span>
          </div>
        </div>
        <button onClick={onClose} disabled={loading}
          className="w-6 h-6 rounded-full hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all cursor-pointer border-none bg-transparent disabled:opacity-40">
          <X size={12} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap bg-slate-700/50 p-0.5 gap-0.5 select-none mx-2 rounded-lg mb-1">
        {([
          { id: 'warn',       label: 'Warn',   icon: ShieldAlert, activeColor: 'text-white bg-amber-500/100/100/100/100/100/100'  },
          { id: 'fine',       label: 'Denda',  icon: Coins,       activeColor: 'text-white bg-red-500/100/100/100/100/100/100'    },
          { id: 'balance',    label: 'Saldo',  icon: PlusCircle,  activeColor: 'text-white bg-emerald-600'},
          { id: 'ban',        label: 'Blokir', icon: Ban,         activeColor: 'text-white bg-rose-500'   },
          { id: 'reputation', label: 'Peran',  icon: Sliders,     activeColor: 'text-white bg-emerald-600'},
          { id: 'password',   label: 'Sandi',  icon: Key,         activeColor: 'text-white bg-indigo-600' },
        ] as const).map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button key={tab.id} onClick={() => !loading && setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-0.5 py-1 rounded-md text-[8.5px] font-extrabold transition-all duration-150 border-none cursor-pointer ${
                isActive ? tab.activeColor : 'bg-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-200/50'
              } ${loading ? 'pointer-events-none opacity-60' : ''}`}>
              <Icon size={10} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col gap-3 scrollbar-none">

        {/* WARN */}
        {activeTab === 'warn' && (
          <div className="tab-content flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-500 select-none">Pesan Peringatan</span>
              <textarea placeholder="Tulis alasan peringatan di sini..." value={warnMessage}
                onChange={(e) => setWarnMessage(e.target.value)} disabled={loading} rows={2}
                className="w-full p-2 bg-slate-700 text-slate-200 placeholder-gray-400 rounded-lg focus:outline-none focus:bg-slate-900 text-[10px] transition-all resize-none border-none disabled:opacity-60" />
            </div>
            <div className="flex flex-col gap-1 select-none">
              <span className="text-[7.5px] font-extrabold text-slate-500 uppercase tracking-wider">Opsi Cepat</span>
              <div className="flex flex-wrap gap-1">
                {warningTemplates.map((tpl, i) => (
                  <button key={i} onClick={() => setWarnMessage(tpl.text)} disabled={loading}
                    className="px-1.5 py-0.5 rounded bg-slate-700 hover:bg-amber-500/100/100/100/100/100/15 text-[8.5px] font-bold text-slate-400 hover:text-amber-400 cursor-pointer active:scale-95 transition-all border-none disabled:opacity-50">
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => handleAction('WARN')} disabled={loading}
              className="w-full py-1.5 bg-amber-500/100/100/100/100/100/100 hover:bg-amber-600 disabled:bg-amber-400 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all border-none flex items-center justify-center gap-1.5">
              {loading ? <><Spinner /> Mengirim...</> : 'Kirim Peringatan'}
            </button>
          </div>
        )}

        {/* FINE */}
        {activeTab === 'fine' && (
          <div className="tab-content flex flex-col gap-2.5">
            <div className="flex justify-between items-center text-[9px] font-extrabold select-none bg-slate-900 p-1.5 rounded-lg">
              <span className="text-slate-500">Saldo saat ini:</span>
              <span className="text-emerald-400">{formatCurrency(selectedUser.balance)}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-col gap-0.5">
                <label className="text-[9px] font-bold text-slate-500">Nominal Denda</label>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-500 select-none">$</span>
                  <input type="number" step="0.01" placeholder="Contoh: 10" value={fineAmount}
                    onChange={(e) => setFineAmount(e.target.value)} disabled={loading}
                    className="w-full pl-6 pr-2 py-1.5 bg-slate-700 text-slate-200 placeholder-gray-400 rounded-lg focus:outline-none focus:bg-slate-900 text-[10px] transition-all border-none disabled:opacity-60" />
                </div>
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-[9px] font-bold text-slate-500">Keterangan Denda</label>
                <input type="text" placeholder="Alasan..." value={fineReason}
                  onChange={(e) => setFineReason(e.target.value)} disabled={loading}
                  className="w-full px-2 py-1.5 bg-slate-700 text-slate-200 placeholder-gray-400 rounded-lg focus:outline-none focus:bg-slate-900 text-[10px] transition-all border-none disabled:opacity-60" />
              </div>
            </div>
            <div className="flex flex-col gap-1 select-none">
              <span className="text-[7.5px] font-extrabold text-slate-500 uppercase tracking-wider">Opsi Cepat</span>
              <div className="flex flex-wrap gap-1">
                {fineTemplates.map((tpl, i) => (
                  <button key={i} onClick={() => { setFineAmount(tpl.amount); setFineReason(tpl.reason) }} disabled={loading}
                    className="px-1.5 py-0.5 rounded bg-slate-700 hover:bg-red-500/100/100/100/100/100/100/100/100/100/100/15 text-[8.5px] font-bold text-slate-400 hover:text-red-400 cursor-pointer active:scale-95 transition-all border-none disabled:opacity-50">
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => handleAction('FINE')} disabled={loading}
              className="w-full py-1.5 bg-red-500/100/100/100/100/100/100 hover:bg-red-600 disabled:bg-red-400 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all border-none flex items-center justify-center gap-1.5">
              {loading ? <><Spinner /> Memproses...</> : 'Terapkan Denda'}
            </button>
          </div>
        )}

        {/* BAN */}
        {activeTab === 'ban' && (
          <div className="tab-content flex flex-col gap-2.5 select-none">
            {selectedUser.lockedAt && (
              <div className="bg-amber-500/100/100/100/100/100/10 border border-amber-200 rounded-lg p-2">
                <p className="text-[9px] font-extrabold text-amber-400 mb-1">🔒 Akun Terkunci</p>
                <p className="text-[8px] text-amber-400 font-semibold leading-relaxed">
                  Login gagal {selectedUser.loginAttempts}x. Akun dikunci otomatis.
                </p>
                <button onClick={handleUnlockAccount} disabled={loading}
                  className="mt-1.5 w-full py-1.5 bg-amber-500/100/100/100/100/100/100 hover:bg-amber-600 disabled:bg-amber-400 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all border-none flex items-center justify-center gap-1.5">
                  {loading ? <><Spinner /> Membuka...</> : '🔓 Buka Kunci Akun'}
                </button>
              </div>
            )}
            <p className="text-[9px] text-red-500 font-bold leading-normal">
              *Memblokir akun mencabut akses masuk user secara instan dan membatalkan penarikan mereka.
            </p>
            <div className="flex flex-col gap-2">
              {selectedUser.isBanned ? (
                <button onClick={() => handleAction('UNBAN')} disabled={loading}
                  className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-500/100/100/100/100/100/100 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-all border-none">
                  {loading ? <><Spinner /> Memproses...</> : 'Buka Blokir Akun'}
                </button>
              ) : (
                <button onClick={() => handleAction('BAN')} disabled={loading}
                  className="w-full py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-red-500/100/100/100/100/100/100 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-all border-none">
                  {loading ? <><Spinner /> Memblokir...</> : 'Blokir Akun Pengguna'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* REPUTATION */}
        {activeTab === 'reputation' && (
          <div className="tab-content flex flex-col gap-2.5">
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <label className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wide select-none">Peran Akun</label>
                <select value={userRole} onChange={(e) => setUserRole(e.target.value)} disabled={loading}
                  className="w-full p-1.5 bg-slate-700 text-slate-200 rounded-lg text-[10px] font-semibold focus:outline-none cursor-pointer border-none disabled:opacity-60">
                  <option value="USER">User / Member Biasa</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-0.5">
                  <label className="text-[8px] font-extrabold text-slate-500 uppercase tracking-wide select-none">Rep Worker</label>
                  <select value={workRep} onChange={(e) => setWorkRep(e.target.value)} disabled={loading}
                    className="w-full p-1.5 bg-slate-700 text-slate-200 rounded-lg text-[10px] font-semibold focus:outline-none cursor-pointer border-none disabled:opacity-60">
                    <option value="NEWBIE">Pemula</option>
                    <option value="ACTIVE">Aktif</option>
                    <option value="PROFESSIONAL">Pro</option>
                    <option value="MASTER">Master</option>
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-[8px] font-extrabold text-slate-500 uppercase tracking-wide select-none">Rep Adv</label>
                  <select value={advRep} onChange={(e) => setAdvRep(e.target.value)} disabled={loading}
                    className="w-full p-1.5 bg-slate-700 text-slate-200 rounded-lg text-[10px] font-semibold focus:outline-none cursor-pointer border-none disabled:opacity-60">
                    <option value="EXCELLENT">Excel</option>
                    <option value="GOOD">Baik</option>
                    <option value="NORMAL">Normal</option>
                    <option value="RISKY">Risiko</option>
                  </select>
                </div>
              </div>
            </div>
            <button onClick={() => handleAction('REPUTATION')} disabled={loading}
              className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-500/100/100/100/100/100/100 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all border-none flex items-center justify-center gap-1.5">
              {loading ? <><Spinner /> Menyimpan...</> : 'Simpan Perubahan'}
            </button>
          </div>
        )}

        {/* BALANCE */}
        {activeTab === 'balance' && (
          <div className="tab-content flex flex-col gap-2.5">
            <div className="flex justify-between items-center text-[9px] font-extrabold select-none bg-slate-900 p-1.5 rounded-lg">
              <span className="text-slate-500">Saldo saat ini:</span>
              <span className="text-emerald-400">{formatCurrency(selectedUser.balance)}</span>
            </div>
            
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-col gap-0.5">
                <label className="text-[9px] font-bold text-slate-500">Nominal Tambah Saldo</label>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-500 select-none">$</span>
                  <input 
                    type="number" 
                    step="0.01"
                    placeholder="Maks $100.00" 
                    value={addBalanceAmount}
                    onChange={(e) => setAddBalanceAmount(e.target.value)} 
                    disabled={loading}
                    className="w-full pl-5 pr-2 py-1.5 bg-slate-700 text-slate-200 placeholder-gray-400 rounded-lg focus:outline-none focus:bg-slate-900 text-[10px] transition-all border-none disabled:opacity-60" 
                  />
                </div>
              </div>
              
              <div className="flex flex-col gap-0.5">
                <label className="text-[9px] font-bold text-slate-500">Keterangan / Alasan</label>
                <input 
                  type="text" 
                  placeholder="Contoh: Bonus pengerjaan" 
                  value={addBalanceReason}
                  onChange={(e) => setAddBalanceReason(e.target.value)} 
                  disabled={loading}
                  className="w-full px-2 py-1.5 bg-slate-700 text-slate-200 placeholder-gray-400 rounded-lg focus:outline-none focus:bg-slate-900 text-[10px] transition-all border-none disabled:opacity-60" 
                />
              </div>

              <div className="flex flex-col gap-0.5">
                <label className="text-[9px] font-bold text-slate-500">Kode OTP Keamanan</label>
                <div className="flex gap-1.5">
                  <input 
                    type="text" 
                    placeholder="6 digit angka" 
                    maxLength={6}
                    value={addBalanceOtp}
                    onChange={(e) => setAddBalanceOtp(e.target.value)} 
                    disabled={loading}
                    className="flex-1 px-2 py-1.5 bg-slate-700 text-slate-200 placeholder-gray-400 rounded-lg focus:outline-none focus:bg-slate-900 text-[10px] transition-all border-none disabled:opacity-60 text-center tracking-[2px] font-extrabold" 
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading || sendingOtp || otpCooldown > 0}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-500 font-bold text-[9px] transition-all shrink-0 border-none cursor-pointer flex items-center justify-center min-w-[75px]"
                  >
                    {sendingOtp ? (
                      <Spinner />
                    ) : otpCooldown > 0 ? (
                      `${otpCooldown}s`
                    ) : (
                      "Kirim OTP"
                    )}
                  </button>
                </div>
              </div>
            </div>

            <button 
              onClick={() => handleAction('ADD_BALANCE')} 
              disabled={loading}
              className="w-full mt-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all border-none flex items-center justify-center gap-1.5"
            >
              {loading ? <><Spinner /> Memproses...</> : 'Tambah Saldo Member'}
            </button>
          </div>
        )}

        {/* PASSWORD */}
        {activeTab === 'password' && (
          <div className="tab-content flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <span className="text-[9px] font-bold text-slate-500 select-none">Password Baru</span>
              <input 
                type="text" 
                placeholder="Minimal 8 karakter..." 
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)} 
                disabled={loading}
                className="w-full px-2 py-1.5 bg-slate-700 text-slate-200 placeholder-gray-400 rounded-lg focus:outline-none focus:bg-slate-900 text-[10px] transition-all border-none disabled:opacity-60" 
              />
            </div>
            <button 
              onClick={() => handleAction('CHANGE_PASSWORD')} 
              disabled={loading}
              className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all border-none flex items-center justify-center gap-1.5"
            >
              {loading ? <><Spinner /> Memproses...</> : 'Reset Password'}
            </button>
          </div>
        )}

      </div>
    </>
  )
}
