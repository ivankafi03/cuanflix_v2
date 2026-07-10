import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import Link from "next/link"
import { SignupPromoPopup } from "@/components/layout/SignupPromoPopup"
import {
  Coins, Users, Play, Star, Smartphone,
  Share2, ClipboardList, Globe, MoreHorizontal,
  ShieldCheck, Zap, Trophy, ArrowRight, CheckCircle2,
  UserPlus, Gamepad2
} from "lucide-react"

export const metadata = {
  title: 'CuanFlix — Kerjakan Tugas, Dapatkan Penghasilan',
  description: 'Platform penghasilan online terpercaya. Follow, like, subscribe, dan ratusan tugas mudah lainnya. Cuan dari HP atau PC kamu!',
}

export default async function HomePage() {
  const session = await auth()
  if (session) redirect("/dashboard")

  const categories = [
    { label: 'Sosial Media', Icon: Users,         bg: 'rgba(244, 63, 94, 0.08)', color: '#f43f5e' },
    { label: 'Tonton Video', Icon: Play,           bg: 'rgba(239, 68, 68, 0.08)', color: '#dc2626' },
    { label: 'Ulasan',       Icon: Star,           bg: 'rgba(245, 158, 11, 0.08)', color: '#d97706' },
    { label: 'Aplikasi',     Icon: Smartphone,     bg: 'rgba(139, 92, 246, 0.08)', color: '#a78bfa' },
    { label: 'Share Link',   Icon: Share2,         bg: 'rgba(255, 255, 255, 0.04)', color: '#059669' },
    { label: 'Game Zone',    Icon: Gamepad2,       bg: 'rgba(14, 165, 233, 0.08)', color: '#38bdf8' },
    { label: 'Website',      Icon: Globe,          bg: 'rgba(255, 255, 255, 0.04)', color: '#10b981' },
    { label: 'Lainnya',      Icon: MoreHorizontal, bg: 'rgba(249, 115, 22, 0.08)', color: '#fb923c' },
  ]

  const stats = [
    { value: '50.000+', label: 'Member Aktif', Icon: Users, color: '#059669', bg: 'rgba(16, 185, 129, 0.08)' },
    { value: '$2M+',  label: 'Total Dibayar', Icon: Coins, color: '#059669', bg: 'rgba(16, 185, 129, 0.08)' },
    { value: '200+',    label: 'Tugas Per Hari', Icon: ClipboardList, color: '#059669', bg: 'rgba(16, 185, 129, 0.08)' },
    { value: '4.9/5',   label: 'Rating Pengguna', Icon: Star, color: '#059669', bg: 'rgba(16, 185, 129, 0.08)' },
  ]

  const reasons = [
    { icon: ShieldCheck, color: '#059669', bg: 'rgba(16, 185, 129, 0.08)', title: 'Pembayaran Dijamin',   desc: 'Dana pengiklan dikunci oleh sistem. Setelah tugas diverifikasi, saldo langsung masuk.' },
    { icon: Zap,         color: '#d97706', bg: 'rgba(245, 158, 11, 0.08)', title: 'Cair Instan',           desc: 'Withdraw ke rekening bank, GoPay, OVO, Dana, atau ShopeePay kapan saja.' },
    { icon: Trophy,      color: '#a78bfa', bg: 'rgba(139, 92, 246, 0.08)', title: 'Bonus & Level Up',      desc: 'Kerjakan misi harian, naik level, dan dapatkan reward eksklusif serta referral.' },
  ]

  return (
    <div style={{ background: '#080b11', minHeight: '100vh', fontFamily: "'Plus Jakarta Sans', sans-serif", color: '#f8fafc', overflowX: 'hidden' }}>
      {/* Google Fonts */}
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');`}</style>

      {/* ══ MOBILE VERSION (Premium Light/Emerald fintech Design - Clean & Fast) ══ */}
      <div className="block md:hidden">
        <div style={{ maxWidth: '480px', margin: '0 auto', padding: '0 14px 80px', background: '#080b11', minHeight: '100vh', position: 'relative' }}>
          
          {/* Subtle Glow effects for Mobile */}
          <div style={{ position: 'absolute', top: '40px', right: '0', width: '220px', height: '220px', background: 'radial-gradient(circle, rgba(16,185,129,0.06) 0%, transparent 70%)', zIndex: 0 }} />

          {/* ── MOBILE TOPBAR ── */}
          <div style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(8,11,17,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '56px', margin: '0 -14px', padding: '0 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src="/api/system/logo" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
              <span style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>CuanFlix</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link href="/login" style={{ fontSize: '12px', fontWeight: 700, color: '#059669', padding: '6px 14px', border: '1.5px solid rgba(255,255,255,0.08)', borderRadius: '99px', textDecoration: 'none', background: '#0f172a' }}>
                Masuk
              </Link>
              <Link href="/register" style={{ fontSize: '12px', fontWeight: 700, color: 'white', padding: '6px 14px', borderRadius: '99px', textDecoration: 'none', background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                Daftar
              </Link>
            </div>
          </div>

          {/* ── MOBILE HERO BANNER ── */}
          <div style={{ position: 'relative', margin: '14px 0 20px', borderRadius: '16px', overflow: 'hidden', background: 'linear-gradient(135deg,#10b981 0%,#059669 60%,#047857 100%)', boxShadow: '0 8px 32px rgba(16,185,129,0.15)' }}>
            <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '120px', height: '120px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%', filter: 'blur(20px)' }} />
            <div style={{ position: 'relative', padding: '24px 20px 20px', zIndex: 1 }}>
              <div style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '2px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.85)', marginBottom: '6px' }}>
                Platform Penghasilan Online
              </div>
              <div style={{ fontSize: '20px', fontWeight: 900, color: 'white', lineHeight: 1.25, marginBottom: '8px' }}>
                Kerjakan Tugas,<br />Dapatkan Penghasilan!
              </div>
              <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.9)', marginBottom: '18px', lineHeight: 1.5 }}>
                Follow, like, subscribe, dan ratusan tugas mudah lainnya. Cuan langsung dari HP kamu!
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Link href="/register" style={{ flex: 1, textAlign: 'center', padding: '10px', background: '#ffffff', color: '#080b11', fontWeight: 900, fontSize: '12px', borderRadius: '8px', textDecoration: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                   Mulai Gratis
                </Link>
                <Link href="/login" style={{ flex: 1, textAlign: 'center', padding: '10px', background: 'rgba(255,255,255,0.12)', color: 'white', fontWeight: 700, fontSize: '12px', borderRadius: '8px', textDecoration: 'none', border: '1px solid rgba(255,255,255,0.2)' }}>
                   Sudah Punya Akun
                </Link>
              </div>
            </div>
          </div>

          {/* ── MOBILE STATS ROW (Creative: Unified Premium Badge) ── */}
          <div style={{ margin: '8px 0 24px', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', background: '#0f172a', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '14px 10px', textAlign: 'center' }}>
              {[
                { value: '50K+', label: 'Member', showBorder: true },
                { value: '$2M+', label: 'Dibayar', showBorder: true },
                { value: '4.9/5', label: 'Rating', showBorder: false },
              ].map((s, i) => (
                <div key={i} style={{ borderRight: s.showBorder ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
                  <div style={{ fontSize: '16px', fontWeight: 900, color: '#10b981', lineHeight: 1.1 }}>{s.value}</div>
                  <div style={{ fontSize: '9px', fontWeight: 750, color: '#94a3b8', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.2px' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── MOBILE CARA KERJA (Creative: Vertical Connected Timeline) ── */}
          <div id="cara-kerja-mob" style={{ marginBottom: '28px', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Bagaimana Cara Kerja?</span>
            </div>
            
            {/* Timeline wrapper */}
            <div style={{ position: 'relative', paddingLeft: '8px' }}>
              {/* Connecting line */}
              <div style={{ position: 'absolute', left: '24px', top: '16px', bottom: '16px', width: '2px', background: 'linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(255,255,255,0.02))' }} />

              {[
                { title: '1. Daftar Akun', desc: 'Daftar gratis dalam 1 menit tanpa modal awal.', Icon: UserPlus, bg: 'rgba(14, 165, 233, 0.08)', color: '#38bdf8' },
                { title: '2. Kerjakan Tugas', desc: 'Pilih tugas harian: follow, tonton video, atau survey.', Icon: Zap, bg: 'rgba(245, 158, 11, 0.08)', color: '#d97706' },
                { title: '3. Tarik Cuan', desc: 'Selesaikan tugas dan tarik saldo instan langsung ke e-wallet.', Icon: Coins, bg: 'rgba(16, 185, 129, 0.08)', color: '#059669' }
              ].map((s, i) => {
                const StepIcon = s.Icon
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: i === 2 ? '0' : '20px', position: 'relative', zIndex: 1 }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: s.bg, border: `2px solid rgba(255,255,255,0.06)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <StepIcon size={14} color={s.color} strokeWidth={2.5} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff', marginBottom: '2px' }}>{s.title}</h3>
                      <p style={{ fontSize: '11px', color: '#94a3b8', lineHeight: 1.45 }}>{s.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── MOBILE CATEGORY GRID ── */}
          <div id="kategori-mob" style={{ marginBottom: '28px', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Kategori Tugas</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px' }}>
              {categories.map((cat, i) => {
                const Icon = cat.Icon
                return (
                  <Link key={i} href="/register" style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: cat.bg }}>
                      <Icon size={20} color={cat.color} strokeWidth={2.2} />
                    </div>
                    <span style={{ fontSize: '10px', fontWeight: 655, color: '#cbd5e1', textAlign: 'center', lineHeight: 1.2 }}>{cat.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* ── MOBILE REASONS SECTION (Creative: Borderless Organic Chips) ── */}
          <div id="kenapa-mob" style={{ marginBottom: '24px', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Kenapa CuanFlix?</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {reasons.map((r, i) => {
                const Icon = r.icon
                return (
                  <div key={i} style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: r.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <Icon size={15} color={r.color} strokeWidth={2.5} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff', marginBottom: '2px' }}>{r.title}</h3>
                      <p style={{ fontSize: '10.5px', color: '#94a3b8', lineHeight: 1.4 }}>{r.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── MOBILE BOTTOM CALL-TO-ACTION ── */}
          <div style={{ margin: '20px 0 10px', background: 'linear-gradient(135deg,#10b981,#059669)', borderRadius: '16px', padding: '24px 20px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ fontSize: '16px', fontWeight: 900, color: 'white', marginBottom: '6px' }}>Siap Mulai Cuan?</div>
              <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.9)', marginBottom: '16px' }}>Daftar gratis sekarang dan mulai hasilkan uang dalam 2 menit</p>
              <Link href="/register" style={{ display: 'inline-block', padding: '10px 28px', background: '#0f172a', color: '#059669', fontWeight: 800, fontSize: '13px', borderRadius: '8px', textDecoration: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                Daftar Gratis Sekarang
              </Link>
            </div>
          </div>

          {/* ── MOBILE FIXED BOTTOM CTA ── */}
          <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: '480px', padding: '12px 14px', background: 'rgba(8,11,17,0.92)', backdropFilter: 'blur(20px)', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '10px', zIndex: 100 }}>
            <Link href="/login" style={{ flex: 1, textAlign: 'center', padding: '11px', border: '1.5px solid rgba(255,255,255,0.08)', borderRadius: '99px', color: '#059669', fontWeight: 700, fontSize: '13px', textDecoration: 'none', background: '#0f172a' }}>
              Masuk
            </Link>
            <Link href="/register" style={{ flex: 2, textAlign: 'center', padding: '11px', background: 'linear-gradient(135deg,#10b981,#059669)', borderRadius: '99px', color: 'white', fontWeight: 800, fontSize: '13px', textDecoration: 'none', boxShadow: '0 4px 12px rgba(16,185,129,0.35)' }}>
              Daftar Gratis
            </Link>
          </div>

        </div>
      </div>

      {/* ══ DESKTOP VERSION (Premium, Modern Fintech Design) ══ */}
      <div className="hidden md:block bg-[#080b11] relative overflow-hidden w-full" style={{ position: 'relative', overflowX: 'hidden' }}>
        
        {/* Modern Geometric CSS Grid Overlay */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(to right, rgba(16, 185, 129, 0.02) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 185, 129, 0.02) 1px, transparent 1px)', backgroundSize: '48px 48px', zIndex: 0, pointerEvents: 'none' }} />

        {/* Dynamic Glow Circles */}
        <div style={{ position: 'absolute', top: '5%', right: '5%', width: '450px', height: '450px', background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)', zIndex: 0, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '20%', left: '2%', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(5,150,105,0.06) 0%, transparent 70%)', zIndex: 0, pointerEvents: 'none' }} />

        {/* ── NAVBAR ── */}
        <nav className="sticky top-0 z-50 bg-slate-900/70 backdrop-blur-xl border-b border-emerald-50/50 shadow-sm transition-all duration-300" style={{ position: 'sticky', top: 0, zIndex: 100 }}>
          <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between" style={{ maxWidth: '1280px', margin: '0 auto', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* Logo */}
            <div className="flex items-center gap-3" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center transition-transform duration-300 hover:rotate-12" style={{ width: '40px', height: '40px', borderRadius: '12px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src="/api/system/logo" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
              <span className="text-2xl font-black text-slate-100 tracking-tight" style={{ fontSize: '24px', fontWeight: 900, color: '#ffffff', letterSpacing: '-0.75px' }}>CuanFlix</span>
            </div>

            {/* Nav links */}
            <div className="flex items-center gap-10" style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
              {[['Cara Kerja', '#cara-kerja'], ['Kategori Tugas', '#kategori'], ['Kenapa CuanFlix', '#kenapa']].map(([label, href]) => (
                <a key={href} href={href} className="text-sm font-bold text-slate-400 hover:text-emerald-600 transition-colors duration-200 no-underline" style={{ textDecoration: 'none' }}>
                  {label}
                </a>
              ))}
            </div>

            {/* CTA buttons */}
            <div className="flex items-center gap-4" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <Link href="/login" className="font-bold text-sm px-6 py-3 rounded-full hover:text-emerald-600 hover:bg-slate-950 transition-all duration-200 inline-flex items-center no-underline" style={{ color: '#94a3b8', textDecoration: 'none' }}>
                Masuk
              </Link>
              <Link href="/register" className="text-white font-extrabold text-sm px-6 py-3.5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-md shadow-emerald-500/10 hover:shadow-lg hover:shadow-emerald-500/20 hover:-translate-y-0.5 transition-all duration-200 inline-flex items-center gap-2 no-underline" style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', textDecoration: 'none', borderRadius: '99px' }}>
                Daftar Gratis <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </nav>

        {/* ── HERO SECTION ── */}
        <section className="px-8 py-20 max-w-7xl mx-auto relative z-10" style={{ maxWidth: '1280px', margin: '0 auto', padding: '90px 32px 100px', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '64px', alignItems: 'center' }}>
            
            {/* Left Column (Content) */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <div className="inline-flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-xl mb-8" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '12px', padding: '8px 16px', marginBottom: '32px' }}>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#a7f3d0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Platform Penghasilan Online Terpercaya</span>
              </div>

              <h1 className="text-5xl lg:text-[60px] font-black text-slate-100 leading-[1.12] mb-6 tracking-tight" style={{ fontWeight: 900, color: '#ffffff', letterSpacing: '-2px', marginBottom: '24px' }}>
                Kerjakan Tugas Mudah,<br />
                <span className="bg-gradient-to-r from-emerald-400 via-emerald-600 to-teal-700 bg-clip-text text-transparent" style={{ background: 'linear-gradient(135deg, #34d399 0%, #059669 50%, #0f766e 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  Hasilkan Saldo Instan!
                </span>
              </h1>

              <p className="text-lg text-slate-500 leading-relaxed mb-10 max-w-[540px]" style={{ fontSize: '17px', color: '#94a3b8', lineHeight: 1.8, marginBottom: '40px' }}>
                Ikuti ratusan misi harian: follow sosial media, tonton video, survey, atau download aplikasi. Cuan dari rumah kapan saja, cair langsung ke wallet e-wallet Anda.
              </p>

              <div className="flex gap-4 items-center mb-10" style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '48px' }}>
                <Link href="/register" className="inline-flex items-center gap-2 px-8 py-4.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-extrabold text-base rounded-2xl shadow-xl shadow-emerald-500/10 hover:shadow-2xl hover:shadow-emerald-500/20 hover:-translate-y-1 transition-all duration-300 no-underline" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '16px 36px', background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', fontWeight: 800, fontSize: '16px', borderRadius: '16px', textDecoration: 'none' }}>
                  Mulai Kerja Sekarang <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="inline-flex items-center gap-2 px-7 py-4.5 bg-slate-900 text-slate-350 hover:text-emerald-600 hover:bg-slate-950 font-bold text-base rounded-2xl border border-white/5/60 shadow-sm hover:shadow hover:-translate-y-0.5 transition-all duration-300 no-underline" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '16px 32px', color: '#f8fafc', fontWeight: 700, fontSize: '16px', borderRadius: '16px', textDecoration: 'none', background: '#0f172a' }}>
                  Sudah Punya Akun
                </Link>
              </div>

              <div className="flex gap-8 flex-wrap" style={{ display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
                {['Daftar Gratis 100%', 'Tanpa Jaminan / Modal', 'Penarikan Instan'].map(text => (
                  <div key={text} className="flex items-center gap-2.5" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle2 size={13} color="#059669" className="stroke-[3]" />
                    </div>
                    <span className="text-sm font-semibold text-slate-650" style={{ fontSize: '14.5px', fontWeight: 600, color: '#f8fafc' }}>{text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column (Visual Premium Mockup) */}
            <div style={{ position: 'relative', width: '100%' }}>
              {/* Backglows */}
              <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '180px', height: '180px', background: 'rgba(52,211,153,0.12)', borderRadius: '50%', filter: 'blur(30px)', zIndex: 0 }} />
              <div style={{ position: 'absolute', bottom: '-30px', left: '-30px', width: '220px', height: '220px', background: 'rgba(16,185,129,0.08)', borderRadius: '50%', filter: 'blur(40px)', zIndex: 0 }} />
              
              {/* Mockup Dashboard Container */}
              <div className="relative z-10 bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-white/60 shadow-[0_32px_64px_-12px_rgba(16,185,129,0.12)] hover:-translate-y-1.5 transition-all duration-500 overflow-hidden w-full max-w-[420px] mx-auto" style={{ position: 'relative', zIndex: 1, borderRadius: '24px', overflow: 'hidden', width: '100%', maxWidth: '420px', marginLeft: 'auto', marginRight: 'auto' }}>
                {/* Browser Title Bar */}
                <div style={{ background: '#0f172a', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '16px 24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="flex gap-1.5" style={{ display: 'flex', gap: '6px' }}>
                    <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#ef4444' }} />
                    <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#f59e0b' }} />
                    <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#10b981' }} />
                  </div>
                  <div style={{ margin: '0 auto', background: '#0f172a', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '99px', fontSize: '11px', padding: '4px 36px', color: '#64748b', fontWeight: 650, boxShadow: '0 1px 2px rgba(0,0,0,0.01)' }}>
                    cuanflix.com/dashboard
                  </div>
                </div>

                {/* Dashboard Panel Interior */}
                <div style={{ padding: '32px', background: '#080b11' }}>
                  
                  {/* Dashboard Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div>
                      <div style={{ fontSize: '9px', fontWeight: 800, color: '#94a3b8', letterSpacing: '1px' }}>DASHBOARD UTAMA</div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff', marginTop: '2px' }}>Halo, Ivan Freelancer</div>
                    </div>
                    <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid #a7f3d0', padding: '6px 12px', borderRadius: '99px', fontSize: '10px', fontWeight: 800, color: '#047857', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Star size={10} className="fill-emerald-600 stroke-emerald-600" /> Premium Member
                    </div>
                  </div>

                  {/* Balance / Stats Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px', marginBottom: '24px' }}>
                    {/* Wallet */}
                    <div style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', borderRadius: '16px', padding: '20px', color: 'white', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 20px rgba(16,185,129,0.18)' }}>
                      <div style={{ position: 'relative', zIndex: 10 }}>
                        <div style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(16, 185, 129, 0.08)', marginBottom: '4px', letterSpacing: '0.5px' }}>SALDO UTAMA</div>
                        <div style={{ fontSize: '22px', fontWeight: 900, marginBottom: '12px', letterSpacing: '-0.5px' }}>$354.20</div>
                        <div style={{ display: 'inline-block', fontSize: '10px', fontWeight: 800, background: '#0f172a', color: '#059669', padding: '6px 16px', borderRadius: '10px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                          Tarik Saldo
                        </div>
                      </div>
                    </div>

                    {/* Task Stats */}
                    <div style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.01)' }}>
                      <div style={{ fontSize: '9px', fontWeight: 700, color: '#64748b', marginBottom: '4px', letterSpacing: '0.5px' }}>TUGAS SELESAI</div>
                      <div style={{ fontSize: '20px', fontWeight: 900, color: '#ffffff', marginBottom: '2px' }}>148 Tugas</div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#059669' }}>+12 Hari Ini</div>
                    </div>
                  </div>

                  {/* Tasks List mockup */}
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff', marginBottom: '14px' }}>Tugas Baru Rekomendasi</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {[
                        { cat: 'Sosial Media', desc: 'Follow Instagram @cuanflix.id', pay: '$2.50', bg: 'linear-gradient(135deg,#f43f5e,#ec4899)', label: 'IG' },
                        { cat: 'Tonton Video', desc: 'Subscribe YouTube Channel CuanFlix', pay: '$3.50', bg: 'linear-gradient(135deg,#dc2626,#f87171)', label: 'YT' },
                        { cat: 'Share Link', desc: 'Share Link Artikel Tips Freelance', pay: '$2.00', bg: 'linear-gradient(135deg,#10b981,#059669)', label: 'SH' },
                      ].map((item, i) => (
                        <div key={i} style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '14px', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.01)' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10.5px', fontWeight: 900, color: 'white', flexShrink: 0 }}>
                            {item.label}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.desc}
                            </div>
                            <div style={{ fontSize: '9.5px', color: '#64748b', fontWeight: 600, marginTop: '1px' }}>{item.cat}</div>
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 800, color: '#059669', flexShrink: 0 }}>
                            {item.pay}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ── STATS BAR ── */}
        <section className="px-8 relative z-20" style={{ position: 'relative', zIndex: 20, marginTop: '-30px', padding: '0 32px' }}>
          <div className="max-w-7xl mx-auto bg-slate-900/85 backdrop-blur-2xl rounded-3xl border border-white/5 p-8 shadow-[0_24px_50px_-12px_rgba(16,185,129,0.06)] grid grid-cols-1 md:grid-cols-4 gap-8" style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', borderRadius: '24px' }}>
            {stats.map((s, i) => {
              const StatIcon = s.Icon
              return (
                <div key={i} className="flex items-center justify-center gap-5 hover:-translate-y-0.5 transition-transform duration-200" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669', flexShrink: 0 }}>
                    <StatIcon size={20} strokeWidth={2.5} />
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '26px', fontWeight: 900, color: '#ffffff', lineHeight: 1.1, letterSpacing: '-0.5px' }}>{s.value}</div>
                    <div style={{ fontSize: '12px', fontWeight: 750, color: '#64748b', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* ── CARA KERJA SECTION ── */}
        <section id="cara-kerja" className="px-8 py-28 max-w-6xl mx-auto relative z-10" style={{ maxWidth: '1140px', margin: '0 auto', padding: '110px 0 100px' }}>
          <div style={{ textAlign: 'center', marginBottom: '64px' }}>
            <h2 style={{ fontSize: '38px', fontWeight: 900, color: '#ffffff', marginBottom: '16px', letterSpacing: '-0.75px' }}>Bagaimana Cara Kerja CuanFlix?</h2>
            <p style={{ fontSize: '16.5px', color: '#94a3b8', maxWidth: '500px', margin: '0 auto', lineHeight: 1.7 }}>Hanya perlu 3 langkah mudah untuk mendaftar dan mulai menghasilkan cuan harian.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px' }}>
            {[
              { step: '01', title: 'Daftar Gratis', desc: 'Buat akun Anda dalam 1 menit saja. Tanpa modal, tanpa jaminan, dan siap langsung bekerja.', Icon: UserPlus },
              { step: '02', title: 'Pilih & Kerjakan Misi', desc: 'Pilih dari ratusan tugas mudah harian. Kumpulkan bukti pengerjaan dan kirim langsung di platform.', Icon: Zap },
              { step: '03', title: 'Tarik Uang Tunai', desc: 'Setelah tugas dikonfirmasi, saldo Anda langsung bertambah. Cairkan e-wallet atau bank instan.', Icon: Coins }
            ].map((s, i) => {
              const StepIcon = s.Icon
              return (
                <div key={i} className="bg-slate-900 rounded-3xl p-10 flex flex-col items-center text-center border border-white/5 hover:border-emerald-500/30 shadow-[0_12px_36px_rgba(0,0,0,0.015)] hover:shadow-[0_24px_48px_rgba(16,185,129,0.05)] hover:-translate-y-1.5 transition-all duration-300 relative overflow-hidden" style={{ borderRadius: '24px', padding: '48px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
                  {/* Subtle decorative background indicator */}
                  <span style={{ position: 'absolute', top: '16px', right: '24px', fontSize: '48px', fontWeight: 950, color: 'rgba(255,255,255,0.03)', zIndex: 0 }}>
                    {s.step}
                  </span>
                  
                  <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669', marginBottom: '24px', zIndex: 1, position: 'relative' }}>
                    <StepIcon size={24} strokeWidth={2.5} />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff', marginBottom: '12px', zIndex: 1, position: 'relative' }}>{s.title}</h3>
                  <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.7, zIndex: 1, position: 'relative' }}>{s.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* ── KATEGORI TUGAS SECTION ── */}
        <section id="kategori" className="px-8 py-24 bg-gradient-to-b from-[#080b11] to-[#090d16]" style={{ padding: '100px 0' }}>
          <div className="max-w-6xl mx-auto" style={{ maxWidth: '1140px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '64px' }}>
              <h2 style={{ fontSize: '38px', fontWeight: 900, color: '#ffffff', marginBottom: '16px', letterSpacing: '-0.75px' }}>Jenis Misi Cuan Yang Tersedia</h2>
              <p style={{ fontSize: '16.5px', color: '#94a3b8', maxWidth: '500px', margin: '0 auto', lineHeight: 1.7 }}>Ratusan misi mikro diupdate setiap hari. Kerjakan tugas sesuai dengan minat Anda.</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', padding: '0 16px' }}>
              {categories.map((cat, i) => {
                const Icon = cat.Icon
                return (
                  <Link
                    key={i}
                    href="/register"
                    className="flex items-center gap-4 bg-slate-900 border border-white/5 rounded-2xl p-5 hover:border-emerald-500/30 transition-all duration-300 no-underline"
                    style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '16px', background: '#0f172a', borderRadius: '16px', padding: '20px 24px' }}
                  >
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: cat.bg, flexShrink: 0 }}>
                      <Icon size={20} color={cat.color} strokeWidth={2.5} />
                    </div>
                    <span style={{ fontSize: '14.5px', fontWeight: 800, color: '#f8fafc' }}>{cat.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── KENAPA CUANFLIX SECTION ── */}
        <section id="kenapa" className="px-8 py-28 bg-slate-900" style={{ padding: '110px 0' }}>
          <div className="max-w-6xl mx-auto" style={{ maxWidth: '1140px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '64px' }}>
              <h2 style={{ fontSize: '38px', fontWeight: 900, color: '#ffffff', marginBottom: '16px', letterSpacing: '-0.75px' }}>Mengapa Harus CuanFlix?</h2>
              <p style={{ fontSize: '16.5px', color: '#94a3b8', maxWidth: '500px', margin: '0 auto', lineHeight: 1.7 }}>Kami mengedepankan keamanan transaksi, kecepatan withdraw, dan keadilan peninjauan tugas.</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px' }}>
              {reasons.map((r, i) => {
                const Icon = r.icon
                return (
                  <div key={i} className="bg-slate-950/50 border border-white/5 rounded-3xl p-10 flex flex-col items-center text-center hover:bg-slate-900 hover:border-emerald-500/30 hover:shadow-[0_24px_48px_rgba(16,185,129,0.05)] hover:-translate-y-1 transition-all duration-300 relative overflow-hidden" style={{ borderRadius: '24px', padding: '48px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: r.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: r.color, marginBottom: '24px', flexShrink: 0 }}>
                      <Icon size={24} strokeWidth={2.5} />
                    </div>
                    <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff', marginBottom: '12px' }}>{r.title}</h3>
                    <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.7 }}>{r.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── CTA BOTTOM SECTION ── */}
        <section className="px-8 py-20 bg-slate-900" style={{ padding: '80px 32px' }}>
          <div className="max-w-6xl mx-auto bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 rounded-3xl py-24 px-16 text-center relative overflow-hidden shadow-2xl" style={{ maxWidth: '1140px', margin: '0 auto', borderRadius: '24px', padding: '80px 64px', textAlign: 'center', position: 'relative', overflow: 'hidden', boxShadow: '0 24px 60px rgba(16,185,129,0.12)' }}>
            {/* Mesh highlights */}
            <div style={{ position: 'absolute', top: '-48px', right: '-48px', width: '384px', height: '384px', background: 'rgba(16,185,129,0.08)', borderRadius: '50%', filter: 'blur(80px)' }} />
            <div style={{ position: 'absolute', bottom: '-64px', left: '-64px', width: '320px', height: '320px', background: 'rgba(52,211,153,0.05)', borderRadius: '50%', filter: 'blur(60px)' }} />
            
            <div className="relative max-w-2xl mx-auto z-10" style={{ position: 'relative', maxWidth: '680px', margin: '0 auto', zIndex: 10 }}>
              <h2 className="text-4xl md:text-5xl font-black text-white mb-6 tracking-tight leading-tight" style={{ fontSize: '42px', fontWeight: 900, color: 'white', letterSpacing: '-1px', lineHeight: 1.15 }}>
                Siap Mulai Mengumpulkan Cuan?
              </h2>
              <p className="text-lg text-emerald-100/80 mb-10 leading-relaxed" style={{ fontSize: '17px', color: 'rgba(236, 253, 245, 0.8)', marginBottom: '40px', lineHeight: 1.75 }}>
                Bergabung sekarang dengan 50.000+ freelancer aktif. Mulai kerja mikro, hasilkan uang tambahan, dan nikmati penarikan saldo instan.
              </p>
              <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link href="/register" className="inline-flex items-center gap-2 px-9 py-4.5 bg-slate-900 text-white font-extrabold text-base rounded-2xl shadow-lg hover:shadow-xl hover:bg-slate-950 hover:-translate-y-0.5 transition-all duration-300 no-underline" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '16px 36px', background: '#0f172a', color: '#059669', fontWeight: 800, fontSize: '16px', borderRadius: '16px', textDecoration: 'none' }}>
                  Daftar Akun Gratis <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="inline-flex items-center gap-2 px-8 py-4.5 bg-slate-900/10 hover:bg-slate-900/15 text-white font-bold text-base rounded-2xl hover:-translate-y-0.5 transition-all duration-300 no-underline" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '16px 32px', color: 'white', fontWeight: 700, fontSize: '16px', borderRadius: '16px', textDecoration: 'none', background: 'rgba(255,255,255,0.08)' }}>
                  Sudah Punya Akun
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer className="px-8 pt-24 pb-16 bg-slate-950 text-slate-400" style={{ background: '#090d16', padding: '100px 32px 64px', color: '#94a3b8' }}>
          <div className="max-w-6xl mx-auto" style={{ maxWidth: '1140px', margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr 1fr 1fr', gap: '64px', marginBottom: '80px' }}>
              {/* Col 1: Brand */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '12px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src="/api/system/logo" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                  <span className="text-2xl font-black text-white tracking-tight" style={{ fontSize: '24px', fontWeight: 900, color: 'white', letterSpacing: '-0.5px' }}>CuanFlix</span>
                </div>
                <p style={{ fontSize: '14.5px', color: '#64748b', lineHeight: 1.7, maxWidth: '360px' }}>
                  Platform microtask #1 di Indonesia. Hubungkan pengiklan dengan pekerja online secara aman, terpercaya, dan instan.
                </p>
              </div>
              
              {/* Dummy spacing column spacer */}
              <div />
              
              {/* Col 2: Navigation Links */}
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'white', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '24px' }}>Halaman</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {[['Cara Kerja', '#cara-kerja'], ['Kategori Tugas', '#kategori'], ['Kenapa CuanFlix', '#kenapa']].map(([label, href]) => (
                    <a key={label} href={href} className="text-base font-semibold text-slate-500 hover:text-emerald-400 transition-colors duration-200 no-underline" style={{ fontSize: '14.5px', fontWeight: 600, color: '#64748b', textDecoration: 'none' }}>
                      {label}
                    </a>
                  ))}
                </div>
              </div>

              {/* Col 3: Legal & Support */}
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'white', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '24px' }}>Bantuan & Legal</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {['Syarat & Ketentuan', 'Kebijakan Privasi', 'Pusat Bantuan', 'Hubungi Kami'].map(link => (
                    <Link key={link} href="/register" className="text-base font-semibold text-slate-500 hover:text-emerald-400 transition-colors duration-200 no-underline" style={{ fontSize: '14.5px', fontWeight: 650, color: '#64748b', textDecoration: 'none' }}>
                      {link}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom bar */}
            <div style={{ borderTop: '1px solid #111827', paddingTop: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ fontSize: '13.5px', color: '#4b5563' }}>© 2026 CuanFlix. Seluruh hak cipta dilindungi.</p>
              <p style={{ fontSize: '13.5px', color: '#4b5563' }}>Dibuat untuk Freelancer Indonesia.</p>
            </div>
          </div>
        </footer>
      </div>

      <SignupPromoPopup />
    </div>
  )
}
