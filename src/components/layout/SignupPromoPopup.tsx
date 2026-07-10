"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Gift } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

export function SignupPromoPopup() {
  const router = useRouter()
  const [signupBonus, setSignupBonus] = useState<number>(300)
  const [showPromo, setShowPromo] = useState(false)

  useEffect(() => {
    // Check if promo was previously closed in this session
    if (typeof window !== "undefined") {
      const isClosed = sessionStorage.getItem("cuanflix_signup_promo_closed")
      if (!isClosed) {
        setShowPromo(true)
      }
    }

    // Fetch dynamic bonus amount from API
    fetch('/api/auth/register-promo')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.signupBonusAmount === 'number') {
          setSignupBonus(data.signupBonusAmount)
        }
      })
      .catch(err => console.error("Failed to load signup promo amount:", err))
  }, [])

  const handleClose = () => {
    setShowPromo(false)
    if (typeof window !== "undefined") {
      sessionStorage.setItem("cuanflix_signup_promo_closed", "true")
    }
  }

  const handleClaim = () => {
    router.push("/register")
  }

  if (!showPromo) return null

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slideUpPromo {
          from {
            transform: translate(-50%, 40px);
            opacity: 0;
          }
          to {
            transform: translate(-50%, 0);
            opacity: 1;
          }
        }
        .promo-popup-anim {
          animation: slideUpPromo 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      ` }} />
      
      <div 
        className="promo-popup-anim"
        style={{
          position: 'fixed',
          bottom: '80px', // slightly higher on mobile to clear the fixed bottom CTA
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 32px)',
          maxWidth: '400px',
          background: 'rgba(15, 23, 42, 0.96)',
          backdropFilter: 'blur(12px)',
          border: '1.5px solid rgba(16, 185, 129, 0.3)',
          borderRadius: '16px',
          padding: '12px 16px',
          boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          zIndex: 9999,
          boxSizing: 'border-box'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'rgba(16, 185, 129, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Gift size={18} className="text-emerald-400" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff' }}>Bonus Saldo Siap Cair!</span>
            <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, lineHeight: '1.4' }}>
              Dapatkan saldo awal <strong style={{ color: '#10b981', fontWeight: 900 }}>{formatCurrency(signupBonus)}</strong> gratis tanpa deposit, langsung masuk akun & siap dicairkan!
            </span>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handleClaim}
            style={{
              background: 'linear-gradient(135deg,#10b981,#059669)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '10px',
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              fontFamily: 'inherit',
              boxShadow: '0 2px 6px rgba(16,185,129,0.2)'
            }}
          >
            Klaim
          </button>
          <button
            type="button"
            onClick={handleClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              fontSize: '16px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '4px',
              lineHeight: 1,
              fontFamily: 'inherit'
            }}
          >
            ×
          </button>
        </div>
      </div>
    </>
  )
}
