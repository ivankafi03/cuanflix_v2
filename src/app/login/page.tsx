"use client"
import { useState, useEffect, Suspense } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import Link from "next/link"
import toast from "react-hot-toast"
import { Lock, Mail, User, ArrowRight, LogIn, Coins, Eye, EyeOff, Gift, RefreshCw } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const errorParam = searchParams?.get("error")

  const [loadTime] = useState(Date.now())
  const [addressConfirm, setAddressConfirm] = useState('')
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPw, setShowPw] = useState(false)
  const [showPw2, setShowPw2] = useState(false)
  const [unlockMessage, setUnlockMessage] = useState("Halo Admin, akun saya terkunci karena salah memasukkan kata sandi. Mohon bantu buka kunci akun saya.")
  const [submittingUnlock, setSubmittingUnlock] = useState(false)
  const [unlockSuccess, setUnlockSuccess] = useState(false)

  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [loginAttempts, setLoginAttempts] = useState(0)
  const [registerForm, setRegisterForm] = useState({
    name: '', email: '', password: '', confirmPassword: '', referralCode: '',
  })

  const [signupBonus, setSignupBonus] = useState<number>(300)
  const [showPromo, setShowPromo] = useState(true)

  useEffect(() => {
    fetch('/api/auth/register-promo')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.signupBonusAmount === 'number') {
          setSignupBonus(data.signupBonusAmount)
        }
      })
      .catch(err => console.error("Failed to load promo bonus:", err))
  }, [])

  useEffect(() => {
    const handleGlobalError = (event: ErrorEvent) => {
      fetch('/api/log-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: "global_error",
          message: event.message,
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          error: event.error?.stack || String(event.error)
        })
      }).catch(() => {})
    }
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      fetch('/api/log-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: "unhandled_rejection",
          message: event.reason?.message || "Promise rejection",
          error: event.reason?.stack || String(event.reason)
        })
      }).catch(() => {})
    }
    window.addEventListener('error', handleGlobalError)
    window.addEventListener('unhandledrejection', handleUnhandledRejection)
    return () => {
      window.removeEventListener('error', handleGlobalError)
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    }
  }, [])

  useEffect(() => {
    const isRegister = pathname === "/register"
    const ref = searchParams?.get("ref")
    if (isRegister || ref) {
      setActiveTab('register')
    }
    if (ref) {
      setRegisterForm(p => ({ ...p, referralCode: ref.toUpperCase() }))
    }
  }, [pathname, searchParams])

  async function checkEmailLock(email: string) {
    if (!email) return
    try {
      const emailNormalized = email.toLowerCase().trim()
      const checkRes = await fetch('/api/auth/check-lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailNormalized })
      })
      const checkData = await checkRes.json()
      if (checkData.locked) {
        setErrors(p => ({ ...p, general: 'LOCKED' }))
        setLoginAttempts(checkData.attempts)
      } else if (checkData.attempts > 0) {
        setErrors(p => ({ ...p, general: 'WRONG_PASSWORD' }))
        setLoginAttempts(checkData.attempts)
      } else {
        setErrors(p => {
          if (p.general === 'LOCKED' || p.general === 'WRONG_PASSWORD') {
            const copy = { ...p }
            delete copy.general
            return copy
          }
          return p
        })
        setLoginAttempts(0)
      }
    } catch (err) {
      console.error("Lock check error:", err)
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedEmail = localStorage.getItem("cuanflix_login_email")
      if (savedEmail) {
        setLoginForm(p => ({ ...p, email: savedEmail }))
        checkEmailLock(savedEmail)
      }
    }
  }, [])

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErrors({})
    try {
      const emailNormalized = loginForm.email.toLowerCase().trim()
      const result = await signIn('credentials', {
        email: emailNormalized, password: loginForm.password, redirect: false,
      })
      
      // Kirim hasil login ke endpoint log error untuk dianalisis
      await fetch('/api/log-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: "login_debug",
          result: result ? {
            error: result.error,
            status: result.status,
            ok: result.ok,
            url: result.url
          } : null
        })
      }).catch(() => {})

      if (result?.url && result.url.includes('/verify-otp')) {
        toast.error('Email Anda belum diverifikasi! Mengalihkan ke halaman verifikasi...')
        router.push(result.url)
        return
      }
      if (result?.error) {
        // Selalu cek lock status saat ada error login apapun
        const checkRes = await fetch('/api/auth/check-lock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailNormalized })
        })
        const checkData = await checkRes.json()
        if (checkData.locked) {
          setErrors({ general: 'LOCKED' })
          setLoginAttempts(checkData.attempts)
          return
        }
        // Tampilkan sisa percobaan
        const attemptsLeft = 3 - (checkData.attempts || 0)
        setLoginAttempts(checkData.attempts || 0)
        setErrors({ general: 'WRONG_PASSWORD' })
        if (attemptsLeft > 0) {
          toast.error(`Password salah! Sisa ${attemptsLeft} percobaan sebelum akun dikunci.`)
        }
      } else {
        toast.success('Login berhasil! ')
        setLoginAttempts(0)
        if (typeof window !== "undefined") {
          localStorage.removeItem("cuanflix_login_email")
        }
        router.push('/dashboard'); router.refresh()
      }
    } catch (err) {
      // Kirim error catch ke log error
      await fetch('/api/log-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: "login_catch_error",
          message: err instanceof Error ? err.message : String(err),
          stack: err instanceof Error ? err.stack : undefined
        })
      }).catch(() => {})
      toast.error('Terjadi kesalahan')
    }
    finally { setLoading(false) }
  }

  async function handleUnlockRequestSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!loginForm.email) {
      toast.error("Silakan masukkan email Anda terlebih dahulu.")
      return
    }
    setSubmittingUnlock(true)
    try {
      const res = await fetch("/api/auth/unlock-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginForm.email, message: unlockMessage })
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setUnlockSuccess(true)
        toast.success("Tiket permohonan buka kunci berhasil dikirim!")
      } else {
        toast.error(data.error || "Gagal mengirim tiket permohonan.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan koneksi.")
    } finally {
      setSubmittingUnlock(false)
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErrors({})
    if (registerForm.password !== registerForm.confirmPassword) {
      setErrors({ confirmPassword: 'Password tidak cocok' })
      toast.error('Password tidak cocok')
      setLoading(false); return
    }
    try {
      const emailNormalized = registerForm.email.toLowerCase().trim()
      const res = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...registerForm,
          email: emailNormalized,
          addressConfirm,
          duration: Date.now() - loadTime
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.errors) setErrors(data.errors)
        else toast.error(data.message || 'Registrasi gagal')
      } else {
        toast.success('Akun berhasil dibuat! ')
        if (data.requiresVerification) {
          router.push(`/verify-otp?email=${encodeURIComponent(emailNormalized)}`)
        } else {
          setLoginForm(p => ({ ...p, email: emailNormalized }))
          setActiveTab('login')
        }
      }
    } catch { toast.error('Terjadi kesalahan') }
    finally { setLoading(false) }
  }

  const inputClass = "w-full pl-10 pr-4 py-2.5 rounded-lg text-xs h-11 transition-all outline-none border"
  const inputStyle = { background: '#0f172a', color: '#ffffff', borderColor: 'rgba(255,255,255,0.06)', fontSize: '13px' }
  const inputFocusStyle = { outline: 'none' }
  const labelStyle = { fontSize: '10px', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' as const, letterSpacing: '0.8px', marginBottom: '5px', display: 'block', paddingLeft: '4px' }

  const verifiedParam = searchParams?.get("verified")
  const isLocked = errors.general === 'LOCKED'
  const isWrongPassword = errors.general === 'WRONG_PASSWORD'
  const attemptsLeft = Math.max(0, 3 - loginAttempts)
  const displayedError = (isLocked || isWrongPassword) ? null : (errors.general ||
    (errorParam === "ReferralSelfBlock" 
      ? "Pendaftaran ditolak: Terdeteksi upaya pendaftaran ganda/self-referral pada perangkat yang sama." 
      : errorParam === "AccessDenied"
        ? "Akses ditolak oleh penyedia layanan."
        : null))

  return (
    <div className="flat-no-shadow" style={{ minHeight: '100vh', background: '#080b11', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap'); input:focus { border-color: #10b981 !important; box-shadow: 0 0 0 3px rgba(16,185,129,0.15) !important; } @keyframes slideUp { from { transform: translate(-50%, 40px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }`}</style>

      <div style={{ width: '100%', maxWidth: '400px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '8px', padding: '28px 24px', boxShadow: '0 8px 32px rgba(16,185,129,0.12)' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Coins size={18} color="white" strokeWidth={2} />
            </div>
            <span style={{ fontSize: '20px', fontWeight: 900, color: '#ffffff' }}>CuanFlix</span>
          </div>
          <p style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>Kerjakan Tugas & Dapatkan Penghasilan</p>
        </div>

        {/* Tab switcher */}
        <div style={{ display: 'flex', background: '#1e293b', padding: '4px', borderRadius: '8px', marginBottom: '20px', border: '1px solid rgba(255,255,255,0.06)' }}>
          {(['login', 'register'] as const).map(tab => (
            <button key={tab}
               onClick={() => { setActiveTab(tab); setErrors({}) }}
               style={{
                flex: 1, padding: '8px', borderRadius: '8px', fontSize: '12px', fontWeight: 700,
                border: 'none', cursor: 'pointer', transition: 'all 0.15s',
                background: activeTab === tab ? 'linear-gradient(135deg,#10b981,#059669)' : 'transparent',
                color: activeTab === tab ? 'white' : '#6b7280',
                boxShadow: activeTab === tab ? '0 2px 8px rgba(16,185,129,0.3)' : 'none',
              }}>
              {tab === 'login' ? 'Masuk' : 'Daftar'}
            </button>
          ))}
        </div>

        {/* Promo Bonus Banner (Inline) */}
        {showPromo && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.07)',
            border: '1.5px solid #10b981',
            borderRadius: '12px',
            padding: '12px 14px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '10px',
            boxSizing: 'border-box',
            position: 'relative',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.05)'
          }}>
            <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
              <Gift size={18} className="text-emerald-400 shrink-0 mt-0.5" />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#a7f3d0' }}>Bonus Saldo Siap Cair!</span>
                <span style={{ fontSize: '11px', color: '#ffffff', fontWeight: 650, lineHeight: '1.45', marginTop: '2px' }}>
                  Dapatkan saldo awal <strong style={{ color: '#059669', fontWeight: 900 }}>{formatCurrency(signupBonus)}</strong> gratis tanpa deposit, langsung masuk akun & siap dicairkan!
                </span>
                {activeTab !== 'register' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('register')}
                    style={{
                      alignSelf: 'flex-start',
                      background: 'linear-gradient(135deg,#10b981,#059669)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '5px 10px',
                      fontSize: '9.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      marginTop: '8px',
                      whiteSpace: 'nowrap',
                      fontFamily: 'inherit'
                    }}
                  >
                    Klaim Sekarang
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPromo(false)}
              style={{
                background: 'none',
                border: 'none',
                color: '#059669',
                fontSize: '18px',
                fontWeight: 800,
                cursor: 'pointer',
                padding: '0 4px',
                lineHeight: 1,
                fontFamily: 'inherit',
                opacity: 0.7
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* Verification Success banner */}
        {verifiedParam === "true" && (
          <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', color: '#047857', fontSize: '12px', fontWeight: 600 }}>
             Email berhasil diverifikasi! Silakan masuk ke akun Anda.
          </div>
        )}

        {/* Locked Account Banner */}
        {isLocked && (
          <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1.5px solid #fbbf24', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px' }}>
            <p style={{ fontSize: '13px', fontWeight: 800, color: '#92400e', marginBottom: '4px' }}>🔒 Akun Terkunci</p>
            <p style={{ fontSize: '11px', color: '#78350f', fontWeight: 600, lineHeight: '1.5', marginBottom: '10px' }}>
              Akun ini telah dikunci karena terlalu banyak percobaan login yang salah.
            </p>
            {unlockSuccess ? (
              <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '8px 10px', color: '#047857', fontSize: '11px', fontWeight: 700 }}>
                ✓ Tiket permohonan buka kunci berhasil dikirim ke Admin! Silakan tunggu konfirmasi.
              </div>
            ) : (
              <form onSubmit={handleUnlockRequestSubmit} method="POST" action="javascript:void(0);" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <textarea
                  value={unlockMessage}
                  onChange={(e) => setUnlockMessage(e.target.value)}
                  placeholder="Tulis alasan buka kunci..."
                  style={{
                    width: '100%',
                    padding: '8px',
                    fontSize: '11px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    background: '#080b11',
                    color: '#1f2937',
                    resize: 'none',
                    height: '50px',
                    fontFamily: 'inherit',
                    fontWeight: 500,
                  }}
                  required
                />
                <button
                  type="submit"
                  disabled={submittingUnlock}
                  style={{
                    alignSelf: 'flex-start',
                    padding: '6px 12px',
                    background: '#92400e',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '11px',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: submittingUnlock ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 8px rgba(146,64,14,0.15)',
                  }}
                >
                  {submittingUnlock ? 'Mengirim...' : '✉️ Kirim Tiket ke Admin'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Wrong password warning with attempt counter */}
        {isWrongPassword && (
          <div style={{ background: attemptsLeft === 1 ? '#fff1f2' : 'rgba(249, 115, 22, 0.08)', border: `1.5px solid ${attemptsLeft === 1 ? '#fda4af' : '#fdba74'}`, borderRadius: '10px', padding: '12px 14px', marginBottom: '16px' }}>
            <p style={{ fontSize: '12px', fontWeight: 800, color: attemptsLeft === 1 ? '#be123c' : '#c2410c', marginBottom: '2px' }}>
              {attemptsLeft === 1 ? '⚠️ Peringatan Terakhir!' : '⚠️ Password Salah'}
            </p>
            <p style={{ fontSize: '11px', color: attemptsLeft === 1 ? '#9f1239' : '#9a3412', fontWeight: 600 }}>
              {attemptsLeft === 1
                ? 'Ini adalah percobaan terakhir. Salah sekali lagi, akun Anda akan dikunci!'
                : `Password tidak sesuai. Sisa ${attemptsLeft} percobaan sebelum akun dikunci.`}
            </p>
          </div>
        )}

        {/* Error banner */}
        {displayedError && (
          <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid #fca5a5', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', color: '#dc2626', fontSize: '12px', fontWeight: 600 }}>
             {displayedError}
          </div>
        )}

        {/* ── LOGIN FORM ── */}
        {activeTab === 'login' && (
          <form onSubmit={handleLoginSubmit} method="POST" action="javascript:void(0);" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#e2e8f0' }} />
                <input id="login_email" type="email" placeholder="nama@email.com" required value={loginForm.email}
                  onChange={e => {
                    const val = e.target.value
                    setLoginForm(p => ({ ...p, email: val }))
                    if (typeof window !== "undefined") {
                      localStorage.setItem("cuanflix_login_email", val)
                    }
                  }}
                  onBlur={() => checkEmailLock(loginForm.email)}
                  style={{ ...inputStyle, width: '100%', paddingLeft: '36px', paddingRight: '14px', paddingTop: '10px', paddingBottom: '10px', borderRadius: '8px', border: '1.5px solid rgba(255,255,255,0.08)', background: '#0f172a', color: '#ffffff', fontSize: '13px', boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit' }} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#e2e8f0' }} />
                <input id="login_password" type={showPw ? 'text' : 'password'} placeholder="Password kamu" required value={loginForm.password}
                  onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                  style={{ ...inputStyle, width: '100%', paddingLeft: '36px', paddingRight: '40px', paddingTop: '10px', paddingBottom: '10px', borderRadius: '8px', border: '1.5px solid rgba(255,255,255,0.08)', background: '#0f172a', color: '#ffffff', fontSize: '13px', boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit' }} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#e2e8f0', padding: 0 }}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '12px', background: loading ? '#e2e8f0' : 'linear-gradient(135deg,#10b981,#059669)', color: 'white', fontWeight: 800, fontSize: '13px', borderRadius: '8px', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', boxShadow: '0 4px 16px rgba(16,185,129,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '4px', fontFamily: 'inherit' }}>
              <LogIn size={15} />
              {loading ? 'Masuk...' : 'Masuk ke Platform'}
            </button>

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' }}>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
              <span style={{ fontSize: '10px', color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>atau</span>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
            </div>

            {/* Google Sign In Button */}
            <button
              type="button"
              onClick={async () => {
                setLoading(true)
                try {
                  await signIn("google", { callbackUrl: "/dashboard" })
                } catch (err) {
                  toast.error("Gagal masuk dengan Google")
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
              style={{
                width: '100%',
                padding: '11px',
                background: '#0f172a',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '13px',
                borderRadius: '8px',
                border: '1.5px solid rgba(255,255,255,0.08)',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s',
                fontFamily: 'inherit',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22-.19-.63z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Masuk dengan Google
            </button>

            <p style={{ textAlign: 'center', fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
              Belum punya akun?{' '}
              <button type="button" onClick={() => setActiveTab('register')}
                style={{ color: '#059669', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', padding: 0, fontFamily: 'inherit' }}>
                Daftar gratis
              </button>
            </p>
          </form>
        )}

        {/* ── REGISTER FORM ── */}
        {activeTab === 'register' && (
          <form onSubmit={handleRegisterSubmit} method="POST" action="javascript:void(0);" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Honeypot field (hidden from users, bot trap) */}
            <div style={{ display: 'none', position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
              <input 
                type="text" 
                name="addressConfirm" 
                value={addressConfirm} 
                onChange={e => setAddressConfirm(e.target.value)}
                tabIndex={-1} 
                autoComplete="off" 
              />
            </div>
            {[
              { label: 'Nama Lengkap', key: 'name', type: 'text', icon: User, placeholder: 'John Doe', pw: false },
              { label: 'Email', key: 'email', type: 'email', icon: Mail, placeholder: 'nama@email.com', pw: false },
            ].map(field => {
              const Icon = field.icon
              return (
                <div key={field.key}>
                  <label style={labelStyle}>{field.label}</label>
                  <div style={{ position: 'relative' }}>
                    <Icon size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                    <input id={field.key} type={field.type} placeholder={field.placeholder} required
                      value={(registerForm as any)[field.key]}
                      onChange={e => setRegisterForm(p => ({ ...p, [field.key]: e.target.value }))}
                      style={{ width: '100%', paddingLeft: '36px', paddingRight: '14px', paddingTop: '10px', paddingBottom: '10px', borderRadius: '8px', border: `1.5px solid ${errors[field.key] ? '#fca5a5' : 'rgba(255,255,255,0.06)'}`, background: '#0f172a', color: '#ffffff', fontSize: '13px', boxSizing: 'border-box' as const, outline: 'none', fontFamily: 'inherit' }} />
                  </div>
                  {errors[field.key] && <p style={{ fontSize: '10px', color: '#dc2626', fontWeight: 700, marginTop: '3px', paddingLeft: '4px' }}>{errors[field.key]}</p>}
                </div>
              )
            })}

            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input id="password" type={showPw ? 'text' : 'password'} placeholder="Min. 8 karakter" required value={registerForm.password}
                  onChange={e => setRegisterForm(p => ({ ...p, password: e.target.value }))}
                  style={{ width: '100%', paddingLeft: '36px', paddingRight: '40px', paddingTop: '10px', paddingBottom: '10px', borderRadius: '8px', border: `1.5px solid ${errors.password ? '#fca5a5' : 'rgba(255,255,255,0.06)'}`, background: '#0f172a', color: '#ffffff', fontSize: '13px', boxSizing: 'border-box' as const, outline: 'none', fontFamily: 'inherit' }} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 0 }}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <p style={{ fontSize: '10px', color: '#dc2626', fontWeight: 700, marginTop: '3px', paddingLeft: '4px' }}>{errors.password}</p>}
            </div>

            <div>
              <label style={labelStyle}>Ulangi Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input id="confirmPassword" type={showPw2 ? 'text' : 'password'} placeholder="Ulangi password" required value={registerForm.confirmPassword}
                  onChange={e => setRegisterForm(p => ({ ...p, confirmPassword: e.target.value }))}
                  style={{ width: '100%', paddingLeft: '36px', paddingRight: '40px', paddingTop: '10px', paddingBottom: '10px', borderRadius: '8px', border: `1.5px solid ${errors.confirmPassword ? '#fca5a5' : 'rgba(255,255,255,0.06)'}`, background: '#0f172a', color: '#ffffff', fontSize: '13px', boxSizing: 'border-box' as const, outline: 'none', fontFamily: 'inherit' }} />
                <button type="button" onClick={() => setShowPw2(v => !v)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 0 }}>
                  {showPw2 ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.confirmPassword && <p style={{ fontSize: '10px', color: '#dc2626', fontWeight: 700, marginTop: '3px', paddingLeft: '4px' }}>{errors.confirmPassword}</p>}
            </div>

            <div>
              <label style={labelStyle}>Kode Referral <span style={{ fontWeight: 500, textTransform: 'none' }}>(opsional)</span></label>
              <input id="referralCode" type="text" placeholder="Masukkan kode referral" value={registerForm.referralCode}
                onChange={e => setRegisterForm(p => ({ ...p, referralCode: e.target.value.toUpperCase() }))}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: errors.referralCode ? '1.5px solid #fca5a5' : '1.5px solid rgba(255,255,255,0.06)', background: '#0f172a', color: '#ffffff', fontSize: '13px', boxSizing: 'border-box' as const, outline: 'none', fontFamily: 'inherit' }} />
              {errors.referralCode && <p style={{ fontSize: '10px', color: '#dc2626', fontWeight: 700, marginTop: '3px', paddingLeft: '4px' }}>{errors.referralCode}</p>}
            </div>

            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '12px', background: loading ? '#e2e8f0' : 'linear-gradient(135deg,#10b981,#059669)', color: 'white', fontWeight: 800, fontSize: '13px', borderRadius: '8px', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', boxShadow: '0 4px 16px rgba(16,185,129,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '4px', fontFamily: 'inherit' }}>
              <ArrowRight size={15} />
              {loading ? 'Mendaftar...' : 'Buat Akun Gratis'}
            </button>

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' }}>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
              <span style={{ fontSize: '10px', color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>atau</span>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }}></div>
            </div>

            {/* Google Sign Up Button */}
            <button
              type="button"
              onClick={async () => {
                setLoading(true)
                try {
                  await signIn("google", { callbackUrl: "/dashboard" })
                } catch (err) {
                  toast.error("Gagal mendaftar dengan Google")
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
              style={{
                width: '100%',
                padding: '11px',
                background: '#0f172a',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '13px',
                borderRadius: '8px',
                border: '1.5px solid rgba(255,255,255,0.08)',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s',
                fontFamily: 'inherit',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22-.19-.63z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Daftar dengan Google
            </button>

            <p style={{ textAlign: 'center', fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
              Sudah punya akun?{' '}
              <button type="button" onClick={() => setActiveTab('login')}
                 style={{ color: '#059669', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', padding: 0, fontFamily: 'inherit' }}>
                Masuk di sini
              </button>
            </p>
          </form>
        )}


      </div>


    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
        <p style={{ fontSize: '14px', fontWeight: 600, color: '#10b981' }}>Memuat halaman...</p>
      </div>
    }>
      <LoginFormContent />
    </Suspense>
  )
}
