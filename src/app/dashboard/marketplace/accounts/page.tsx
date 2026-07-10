"use client"

import React, { useEffect, useState } from "react"
import { Users, ShoppingBag, ShieldCheck, Key, PlusCircle, AlertCircle, Info, Loader2, Sparkles, Trophy, Wallet } from "lucide-react"
import toast from "react-hot-toast"

interface Listing {
  id: string
  sellerId: string | null
  title: string
  username: string
  balance: number
  xp: number
  winRate: number
  vipActive: boolean
  price: number
  description: string
  status: string
  email?: string
  password?: string
}

export default function AccountMarketplacePage() {
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"available" | "purchased" | "sell">("available")
  const [listings, setListings] = useState<Listing[]>([])
  const [purchasedListings, setPurchasedListings] = useState<Listing[]>([])
  const [userBalance, setUserBalance] = useState(0)

  // Sell Form States
  const [title, setTitle] = useState("")
  const [username, setUsername] = useState("")
  const [balance, setBalance] = useState("")
  const [xp, setXp] = useState("")
  const [winRate, setWinRate] = useState("75")
  const [vipActive, setVipActive] = useState(false)
  const [price, setPrice] = useState("")
  const [description, setDescription] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submittingSell, setSubmittingSell] = useState(false)

  // Purchase States
  const [purchasingId, setPurchasingId] = useState<string | null>(null)
  const [showConfirmId, setShowConfirmId] = useState<string | null>(null)
  const [lastPurchasedCreds, setLastPurchasedCreds] = useState<{ email: string; pass: string } | null>(null)

  const fetchData = async () => {
    try {
      const [statusRes, listingsRes] = await Promise.all([
        fetch("/api/user/game/status"),
        fetch("/api/user/marketplace/accounts")
      ])

      if (statusRes.ok) {
        const data = await statusRes.json()
        setUserBalance(data.status.balance)
      }

      if (listingsRes.ok) {
        const data = await listingsRes.json()
        setListings(data.available)
        setPurchasedListings(data.purchased)
      }
    } catch (err) {
      console.error(err)
      toast.error("Gagal memuat data pasar akun.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleBuy = async (id: string) => {
    setPurchasingId(id)
    try {
      const res = await fetch("/api/user/marketplace/accounts/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: id })
      })
      const data = await res.json()

      if (res.ok) {
        toast.success("Pembelian sukses! Kredensial akun siap.")
        setLastPurchasedCreds({ email: data.credentials.email, pass: data.credentials.password })
        setShowConfirmId(null)
        await fetchData()
      } else {
        toast.error(data.message || "Gagal melakukan pembelian.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi.")
    } finally {
      setPurchasingId(null)
    }
  }

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !username || !price || !email || !password) {
      toast.error("Mohon isi semua field wajib.")
      return
    }

    setSubmittingSell(true)
    try {
      const res = await fetch("/api/user/marketplace/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          username,
          balance: balance ? Math.round(parseFloat(balance) * 1000) : 0,
          xp: xp ? parseInt(xp, 10) : 0,
          winRate: winRate ? parseFloat(winRate) : 75.0,
          vipActive,
          price: price ? Math.round(parseFloat(price) * 1000) : 0,
          description,
          email,
          password
        })
      })
      const data = await res.json()

      if (res.ok) {
        toast.success("Akun berhasil dipasarkan! 🚀")
        setTitle("")
        setUsername("")
        setBalance("")
        setXp("")
        setWinRate("75")
        setVipActive(false)
        setPrice("")
        setDescription("")
        setEmail("")
        setPassword("")
        setActiveTab("available")
        await fetchData()
      } else {
        toast.error(data.message || "Gagal mendaftarkan akun.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan sistem.")
    } finally {
      setSubmittingSell(false)
    }
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(val)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
        <p className="text-sm text-slate-500 mt-2 font-medium">Memuat Pasar Akun...</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto pb-12 select-none">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            Pasar Akun CuanFlix <ShoppingBag className="w-6 h-6 text-indigo-400" />
          </h1>
          <p className="text-sm text-slate-500 mt-1">Beli akun berperingkat tinggi dengan profit besar, atau jual akun Anda sendiri.</p>
        </div>
        
        <div className="bg-slate-900 border border-white/5 px-4 py-2 rounded-lg shadow-sm flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-400" />
          <div>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Saldo Anda</p>
            <p className="text-base font-black text-emerald-400 leading-tight">
              {formatCurrency(userBalance)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5 gap-4 mb-6">
        <button
          onClick={() => { setActiveTab("available"); setLastPurchasedCreds(null); }}
          className={`pb-3 text-sm font-extrabold transition-all border-b-2 cursor-pointer border-none bg-transparent ${
            activeTab === "available" ? "border-indigo-600 text-indigo-400" : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Semua Akun Dijual ({listings.length})
        </button>
        <button
          onClick={() => { setActiveTab("purchased"); setLastPurchasedCreds(null); }}
          className={`pb-3 text-sm font-extrabold transition-all border-b-2 cursor-pointer border-none bg-transparent ${
            activeTab === "purchased" ? "border-indigo-600 text-indigo-400" : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Akun Dibeli ({purchasedListings.length})
        </button>
        <button
          onClick={() => { setActiveTab("sell"); setLastPurchasedCreds(null); }}
          className={`pb-3 text-sm font-extrabold transition-all border-b-2 cursor-pointer border-none bg-transparent ${
            activeTab === "sell" ? "border-indigo-600 text-indigo-400" : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          <span className="flex items-center gap-1">
            <PlusCircle className="w-4 h-4" /> Jual Akun Saya
          </span>
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === "available" && (
        <>
          {/* Purchased Credentials Info Banner */}
          {lastPurchasedCreds && (
            <div className="bg-emerald-500/100/100/100/100/100/10 border border-emerald-200 text-emerald-300 p-4 rounded-lg mb-8 flex items-start gap-3.5 shadow-sm">
              <Key className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-black">Detail Kredensial Akun Berhasil Dibeli! 🔑</h4>
                <p className="text-xs text-emerald-400 mt-1 leading-relaxed">
                  Gunakan data berikut untuk masuk ke akun baru Anda. Simpan kredensial ini baik-baik.
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs font-mono bg-slate-900 border border-emerald-500/20 p-3 rounded-lg max-w-md">
                  <div>
                    <span className="text-slate-400 font-sans font-bold">Email:</span>{" "}
                    <span className="font-extrabold text-slate-200">{lastPurchasedCreds.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-sans font-bold">Password:</span>{" "}
                    <span className="font-extrabold text-slate-200">{lastPurchasedCreds.pass}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Listings Grid */}
          {listings.length === 0 ? (
            <div className="bg-slate-900 border border-white/5 rounded-lg p-12 text-center text-slate-400">
              <Users className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-bold">Belum ada akun yang terdaftar untuk dijual.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {listings.map((item) => {
                const isSystemBait = item.sellerId === null
                return (
                  <div
                    key={item.id}
                    className={`bg-slate-900 border rounded-lg p-4 flex flex-col justify-between shadow-sm relative overflow-hidden transition-all hover:shadow-md ${
                      isSystemBait ? "border-amber-500/40 bg-gradient-to-b from-amber-500/[0.02] to-transparent" : "border-white/5"
                    }`}
                  >
                    {isSystemBait && (
                      <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-amber-600 text-white font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-bl-xl flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Rekomendasi
                      </div>
                    )}

                    <div>
                      <h3 className="text-base font-extrabold text-slate-200 tracking-tight pr-16">{item.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">Username: @{item.username}</p>

                      <p className="text-xs text-slate-500 mt-3.5 leading-relaxed italic">"{item.description}"</p>

                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <div className="bg-slate-900 border border-white/5 rounded-lg p-2.5">
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Saldo Tersisa</p>
                          <p className="text-sm font-black text-emerald-400 mt-0.5">{formatCurrency(item.balance)}</p>
                        </div>
                        <div className="bg-slate-900 border border-white/5 rounded-lg p-2.5">
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Win Rate Game</p>
                          <p className="text-sm font-black text-slate-200 mt-0.5 flex items-center gap-1">
                            <Trophy className="w-3.5 h-3.5 text-amber-500" /> {item.winRate}%
                          </p>
                        </div>
                        <div className="bg-slate-900 border border-white/5 rounded-lg p-2.5">
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Tingkat XP</p>
                          <p className="text-sm font-black text-indigo-400 mt-0.5">{item.xp.toLocaleString()}</p>
                        </div>
                        <div className="bg-slate-900 border border-white/5 rounded-lg p-2.5">
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">VIP Aktif</p>
                          <p className="text-sm font-black mt-0.5">
                            {item.vipActive ? (
                              <span className="text-amber-400 flex items-center gap-0.5 font-extrabold">
                                <ShieldCheck className="w-3.5 h-3.5" /> Ya
                              </span>
                            ) : (
                              <span className="text-slate-400">Tidak</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/5 flex justify-between items-center">
                      <div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Harga Jual</p>
                        <p className="text-lg font-black text-indigo-400 mt-0.5">{formatCurrency(item.price)}</p>
                      </div>

                      {showConfirmId === item.id ? (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleBuy(item.id)}
                            disabled={purchasingId !== null}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-3 py-2 rounded-lg transition-all cursor-pointer border-none"
                          >
                            {purchasingId === item.id ? "..." : "Ya, Beli"}
                          </button>
                          <button
                            onClick={() => setShowConfirmId(null)}
                            disabled={purchasingId !== null}
                            className="bg-slate-700 hover:bg-slate-200 text-slate-600 font-extrabold text-xs px-3 py-2 rounded-lg transition-all cursor-pointer border-none"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            if (userBalance < item.price) {
                              toast.error("Saldo Anda tidak mencukupi untuk membeli akun ini.")
                              return
                            }
                            setShowConfirmId(item.id)
                          }}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-lg transition-all cursor-pointer border-none"
                        >
                          Beli Akun
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {activeTab === "purchased" && (
        <div className="space-y-4">
          {purchasedListings.length === 0 ? (
            <div className="bg-slate-900 border border-white/5 rounded-lg p-12 text-center text-slate-400">
              <Key className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-bold">Anda belum pernah membeli akun dari pasar.</p>
            </div>
          ) : (
            <div className="bg-slate-900 border border-white/5 rounded-lg overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs md:text-sm">
                  <thead>
                    <tr className="bg-slate-900 border-b border-white/5 font-bold text-slate-500">
                      <th className="p-4">Nama Akun</th>
                      <th className="p-4">Username</th>
                      <th className="p-4">Sisa Saldo</th>
                      <th className="p-4">Harga Beli</th>
                      <th className="p-4">Email Login</th>
                      <th className="p-4">Password</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchasedListings.map((item) => (
                      <tr key={item.id} className="border-b border-white/5 font-medium text-slate-200 hover:bg-slate-900/50">
                        <td className="p-4 font-bold">{item.title}</td>
                        <td className="p-4 text-slate-400">@{item.username}</td>
                        <td className="p-4 text-emerald-400 font-bold">{formatCurrency(item.balance)}</td>
                        <td className="p-4 font-bold">{formatCurrency(item.price)}</td>
                        <td className="p-4 font-mono font-bold text-indigo-400">{item.email}</td>
                        <td className="p-4 font-mono font-bold text-slate-300">{item.password}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "sell" && (
        <div className="bg-slate-900 border border-white/5 rounded-lg p-4 md:p-4 shadow-sm max-w-2xl mx-auto">
          <h2 className="text-lg font-extrabold text-slate-200 mb-2">Daftarkan Akun untuk Dijual</h2>
          <p className="text-xs text-slate-400 mb-6">Pastikan saldo, reputasi, dan detail akun yang dimasukkan akurat agar pembeli tertarik.</p>

          <form onSubmit={handleCreateListing} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Judul Listing *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Akun Cuan Tangga Pro"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Username *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: user_pro12"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Saldo Tersisa (USD)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">XP Akun</label>
                <input
                  type="number"
                  placeholder="0"
                  value={xp}
                  onChange={(e) => setXp(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Win Rate (%)</label>
                <input
                  type="number"
                  placeholder="75"
                  max="100"
                  min="0"
                  value={winRate}
                  onChange={(e) => setWinRate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="flex flex-col justify-end pb-3">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={vipActive}
                    onChange={(e) => setVipActive(e.target.checked)}
                    className="w-4 h-4 text-indigo-400 border-slate-300 rounded"
                  />
                  <span>VIP Aktif</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Deskripsi Akun</label>
              <textarea
                placeholder="Jelaskan kelebihan akun Anda (rekor win game, achievement, bonus terpendam, dll.)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email Akun (Guna Serah Terima) *</label>
                <input
                  type="email"
                  required
                  placeholder="email@login.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Password Akun (Guna Serah Terima) *</label>
                <input
                  type="text"
                  required
                  placeholder="password123"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/5 rounded-lg text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 mt-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <label className="block text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">Harga Jual Yang Diinginkan *</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-slate-400 text-sm font-bold">$</span>
                    <input
                      type="number"
                      required
                      placeholder="10"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 border border-white/5 rounded-lg text-sm font-bold text-slate-200 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingSell}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm px-6 py-3 rounded-lg transition-all cursor-pointer disabled:opacity-50 border-none w-full md:w-auto"
                >
                  {submittingSell ? "Sedang Mendaftarkan..." : "Daftarkan Sekarang"}
                </button>
              </div>
            </div>
          </form>

          <div className="mt-6 bg-slate-900 border border-white/5 rounded-lg p-4 flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
              Ketentuan Penjual: Informasi login yang didaftarkan akan secara otomatis diserahkan secara aman kepada pembeli yang berhasil membayar harga listing Anda. Uang hasil penjualan akan ditambahkan langsung ke saldo dompet Anda setelah dipotong komisi platform (jika ada).
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
