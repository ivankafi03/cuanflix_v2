"use client"
import { useState, useEffect, useRef, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { ShieldAlert, KeyRound, Mail, ArrowLeft, RefreshCw, CheckCircle } from "lucide-react"
import Link from "next/link"

function VerifyOtpContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailParam = searchParams?.get("email") || ""

  const [email, setEmail] = useState(emailParam)
  const [otp, setOtp] = useState(["", "", "", "", "", ""])
  const [loading, setLoading] = useState(false)

  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam)
    }
  }, [emailParam])

  // Auto-focus first input box
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus()
    }
  }, [])

  function handleChange(value: string, index: number) {
    if (isNaN(Number(value))) return // Allow only numbers

    const newOtp = [...otp]
    newOtp[index] = value.substring(value.length - 1) // Keep only last character
    setOtp(newOtp)

    // Move to next input if filled
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, index: number) {
    // Handle backspace to focus previous input
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    const pastedData = e.clipboardData.getData("text").trim()
    if (pastedData.length === 6 && !isNaN(Number(pastedData))) {
      const chars = pastedData.split("")
      setOtp(chars)
      inputRefs.current[5]?.focus()
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    const code = otp.join("")
    if (!email) {
      toast.error("Alamat email harus diisi")
      return
    }
    if (code.length < 6) {
      toast.error("Silakan lengkapi 6-digit kode OTP")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: code }),
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Verifikasi gagal")
      } else {
        toast.success("Akun berhasil diverifikasi! 🎉")
        router.push("/login?verified=true")
      }
    } catch {
      toast.error("Terjadi kesalahan server")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 16px", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
        .otp-box:focus {
          border-color: #10b981 !important;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.15) !important;
          background: white !important;
        }
      `}</style>

      <div style={{ width: "100%", maxWidth: "440px", background: "white", border: "1px solid #e2e8f0", borderRadius: "24px", padding: "32px 28px", boxShadow: "0 8px 32px rgba(16,185,129,0.08)" }}>
        
        {/* Back Link */}
        <Link href="/login" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#6b7280", fontWeight: 600, textDecoration: "none", marginBottom: "20px", transition: "color 0.2s" }} className="hover:text-[#10b981]">
          <ArrowLeft size={14} />
          Kembali ke Login
        </Link>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div style={{ display: "inline-flex", width: "48px", height: "48px", borderRadius: "16px", background: "linear-gradient(135deg, rgba(16,185,129,0.1), rgba(5,150,105,0.1))", border: "1px solid rgba(16,185,129,0.2)", alignItems: "center", justifyContent: "center", color: "#10b981", marginBottom: "12px" }}>
            <KeyRound size={22} strokeWidth={2} />
          </div>
          <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginBottom: "6px" }}>Verifikasi Kode Keamanan</h2>
          <p style={{ fontSize: "12px", color: "#6b7280", lineHeight: "1.6", fontWeight: 500 }}>
            Demi keamanan, sistem kami mendeteksi jaringan bersama (Shared IP). Silakan masukkan kode OTP yang dikirimkan.
          </p>
        </div>

        <form onSubmit={handleVerify} method="POST" action="javascript:void(0);" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Email input field (only shows editable if not preset or user wants to correct it) */}
          <div>
            <label style={{ fontSize: "10px", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "5px", display: "block" }}>Alamat Email</label>
            <div style={{ position: "relative" }}>
              <Mail size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
              <input 
                type="email" 
                placeholder="nama@email.com" 
                required 
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={!!emailParam}
                style={{ 
                  width: "100%", 
                  paddingLeft: "36px", 
                  paddingRight: "14px", 
                  paddingTop: "11px", 
                  paddingBottom: "11px", 
                  borderRadius: "14px", 
                  border: "1.5px solid #e2e8f0", 
                  background: emailParam ? "#f1f5f9" : "#f8fafc", 
                  color: emailParam ? "#6b7280" : "#0f172a", 
                  fontSize: "13px", 
                  boxSizing: "border-box", 
                  outline: "none", 
                  fontFamily: "inherit" 
                }} 
              />
            </div>
          </div>

          {/* OTP boxes */}
          <div>
            <label style={{ fontSize: "10px", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: "8px", display: "block" }}>Masukkan 6-Digit OTP</label>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={el => { inputRefs.current[idx] = el }}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={e => handleChange(e.target.value, idx)}
                  onKeyDown={e => handleKeyDown(e, idx)}
                  onPaste={handlePaste}
                  className="otp-box"
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "12px",
                    border: "2px solid #e2e8f0",
                    background: "#f8fafc",
                    textAlign: "center",
                    fontSize: "18px",
                    fontWeight: "800",
                    color: "#0f172a",
                    boxSizing: "border-box",
                    outline: "none",
                    transition: "all 0.15s"
                  }}
                />
              ))}
            </div>
          </div>

          {/* Alert Notice */}
          <div style={{ background: "rgba(16,185,129,0.04)", border: "1px solid rgba(16,185,129,0.12)", borderRadius: "14px", padding: "10px 14px", display: "flex", gap: "10px", color: "#047857" }}>
            <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
            <p style={{ fontSize: "11px", margin: 0, lineHeight: "1.5", fontWeight: 500 }}>
              Kode OTP dikirimkan via email simulasi. Hubungi pengundang jika Anda mendaftar melalui referral WiFi bersama.
            </p>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{ 
              width: "100%", 
              padding: "12px", 
              background: loading ? "#e2e8f0" : "linear-gradient(135deg,#10b981,#059669)", 
              color: "white", 
              fontWeight: 800, 
              fontSize: "13px", 
              borderRadius: "14px", 
              border: "none", 
              cursor: loading ? "not-allowed" : "pointer", 
              boxShadow: "0 4px 16px rgba(16,185,129,0.25)", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center", 
              gap: "6px", 
              fontFamily: "inherit" 
            }}
          >
            {loading ? "Memverifikasi..." : "Verifikasi & Aktifkan Akun"}
          </button>
        </form>



      </div>
    </div>
  )
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8fafc" }}>
        <p style={{ fontSize: "14px", fontWeight: 600, color: "#10b981" }}>Memuat halaman verifikasi...</p>
      </div>
    }>
      <VerifyOtpContent />
    </Suspense>
  )
}
