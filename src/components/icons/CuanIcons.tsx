import React from 'react'

/**
 * CuanFlix Brand Icons — custom SVG icon set
 * Dirancang khusus untuk identitas CuanFlix, bukan icon library generik.
 */

interface IconProps {
  size?: number
  color?: string
  strokeWidth?: number
  className?: string
  style?: React.CSSProperties
}

// Shorthand untuk props SVG yang berulang
const svgProps = (size: number, color: string, sw: number, className?: string, style?: React.CSSProperties) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
  stroke: color, strokeWidth: sw,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  className, style,
})

// ── SOSIAL MEDIA ─────────────────────────────────────────────
// Dua gelembung percakapan + dot engagement
export function IconSosial({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M8 12a5 5 0 0 1 5-5h1a5 5 0 0 1 5 5v1a5 5 0 0 1-5 5h-1l-3 2v-2a5 5 0 0 1-2-4v-2z" />
      <path d="M8 12H5a5 5 0 0 1 0-10h1a5 5 0 0 1 5 5" />
      <circle cx="14" cy="12" r="1" fill={color} stroke="none" />
      <circle cx="17" cy="12" r="1" fill={color} stroke="none" />
    </svg>
  )
}

// ── TONTON VIDEO ─────────────────────────────────────────────
// Layar + play triangle + strip film bawah
export function IconVideo({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <rect x="2" y="4" width="20" height="13" rx="3" />
      <path d="M10 9l5 2.5L10 14V9z" fill={color} stroke={color} strokeWidth={strokeWidth} />
      <path d="M2 19h20" />
      <path d="M6 19v2M10 19v2M14 19v2M18 19v2" />
    </svg>
  )
}

// ── LIKE / ULASAN ────────────────────────────────────────────
// Bintang dengan centang di dalam
export function IconUlasan({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.5l-4.8 2.4.9-5.4L4.2 7.7l5.4-.8L12 2z" />
      <path d="M9 12l2 2 4-4" strokeWidth={strokeWidth * 1.1} />
    </svg>
  )
}

// ── INSTALL APLIKASI ─────────────────────────────────────────
// Ponsel + panah unduh + titik home
export function IconAplikasi({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <rect x="5" y="2" width="14" height="20" rx="3" />
      <path d="M12 7v6M9 10l3 3 3-3" />
      <circle cx="12" cy="18" r="1" fill={color} stroke="none" />
    </svg>
  )
}

// ── SHARE LINK ───────────────────────────────────────────────
// Tiga titik terhubung seperti jaringan sosial
export function IconShare({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.7 10.7l6.6-4.4M8.7 13.3l6.6 4.4" />
    </svg>
  )
}

// ── SURVEI & RISET ───────────────────────────────────────────
// Clipboard dengan cheklist bergaya
export function IconSurvei({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12l1.5 1.5L14 10" />
      <path d="M9 17h6" />
    </svg>
  )
}

// ── KUNJUNGI WEBSITE ─────────────────────────────────────────
// Browser window + kursor kustom + dot navigasi
export function IconWebsite({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <rect x="2" y="3" width="20" height="16" rx="2" />
      <path d="M2 7h20" />
      <circle cx="6" cy="5" r=".8" fill={color} stroke="none" />
      <circle cx="9" cy="5" r=".8" fill={color} stroke="none" />
      <circle cx="12" cy="5" r=".8" fill={color} stroke="none" />
      <path d="M13 13l3 3-1.5.5L13 18l-.5-1.5L9 18l3-3-1-3z" />
    </svg>
  )
}

// ── LAINNYA ──────────────────────────────────────────────────
// Hexagon + tanda plus — menandakan "lebih banyak"
export function IconLainnya({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M12 2l3 5h6l-3 5 3 5h-6l-3 5-3-5H3l3-5-3-5h6z" />
      <path d="M12 9v6M9 12h6" />
    </svg>
  )
}

// ── JOIN GRUP / KOMUNITAS ────────────────────────────────────
// Tiga silhouette saling terhubung
export function IconKomunitas({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <circle cx="12" cy="7" r="3" />
      <circle cx="5" cy="10" r="2.5" />
      <circle cx="19" cy="10" r="2.5" />
      <path d="M1 20a5 5 0 0 1 8-4" />
      <path d="M23 20a5 5 0 0 0-8-4" />
      <path d="M8 20a5 5 0 0 1 8 0" />
    </svg>
  )
}

// ── TUGAS / WORKSPACE ────────────────────────────────────────
// Kartu tugas dengan checkmark + progress bar
export function IconTugas({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 9l2 2 4-4" />
      <path d="M8 14h5" />
      <path d="M3 18h6" strokeWidth={strokeWidth * 1.5} />
    </svg>
  )
}

// ── SALDO / DOMPET ───────────────────────────────────────────
// Dompet buka dengan koin di dalam
export function IconDompet({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6z" />
      <path d="M16 12h2v4h-2a2 2 0 0 1 0-4z" />
      <path d="M3 10h18" />
      <circle cx="9" cy="15" r="2" />
    </svg>
  )
}

// ── PENGHASILAN / CUAN ───────────────────────────────────────
// Koin + garis naik (earning trend)
export function IconCuan({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <circle cx="9" cy="13" r="6" />
      <path d="M9 10v6M7 12h4" />
      <path d="M14 7l3-3 3 3" />
      <path d="M17 4v9" />
    </svg>
  )
}

// ── MISI / TARGET ────────────────────────────────────────────
// Target + petir CuanFlix di tengah
export function IconMisi({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <path d="M13 9l-2 3h4l-2 3" strokeWidth={strokeWidth * 1.1} />
    </svg>
  )
}

// ── ACHIEVEMENT / TROPHY ─────────────────────────────────────
// Piala unik dengan bintang mini di dalam
export function IconAchievement({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M8 21h8M12 17v4" />
      <path d="M7 4H5a2 2 0 0 0-2 2c0 3.9 2.7 7 6 8" />
      <path d="M17 4h2a2 2 0 0 1 2 2c0 3.9-2.7 7-6 8" />
      <path d="M7 4h10v8a5 5 0 0 1-10 0V4z" />
      <path d="M12 7l.8 1.8 2 .3-1.4 1.3.3 2L12 11.4 9.9 12.4l.3-2L8.8 9.1l2-.3L12 7z" />
    </svg>
  )
}

// ── REFERRAL ─────────────────────────────────────────────────
// Orang memanggil + rantai reward
export function IconReferral({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <circle cx="8" cy="8" r="3" />
      <path d="M4 20a5 5 0 0 1 8 0" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="18" cy="14" r="2" />
      <path d="M11 8.5l5-2" />
      <path d="M11 11.5l5 2" />
    </svg>
  )
}

// ── NOTIFIKASI ───────────────────────────────────────────────
// Lonceng + sinyal aktif
export function IconNotif({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M6 10a6 6 0 1 1 12 0v4l2 2H4l2-2v-4z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
      <path d="M19 4a4 4 0 0 1 0 6" opacity=".4" />
    </svg>
  )
}

// ── PROFIL ───────────────────────────────────────────────────
// Orang dalam hexagon (bukan lingkaran biasa)
export function IconProfil({ size = 24, color = 'currentColor', strokeWidth = 1.8, className, style }: IconProps) {
  return (
    <svg {...svgProps(size, color, strokeWidth, className, style)}>
      <path d="M12 2L3 7v10l9 5 9-5V7L12 2z" />
      <circle cx="12" cy="10" r="2.5" />
      <path d="M7 20a6 6 0 0 1 10 0" />
    </svg>
  )
}

// ── LOGO CUANFLIX ────────────────────────────────────────────
// Petir kustom CuanFlix — solid fill, tidak seperti Lucide Zap
export function IconCuanFlixLogo({ size = 24, color = 'white', className, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      <path d="M14 2L5 13h7l-2 9 9-12h-7l3-8z" fill={color} />
    </svg>
  )
}

// ── KATEGORI INITIAL MAP ─────────────────────────────────────
export const categoryAbbr: Record<string, string> = {
  FOLLOW_INSTAGRAM:  'IG',
  FOLLOW_TIKTOK:     'TT',
  SUBSCRIBE_YOUTUBE: 'YT',
  LIKE_POST:         'LIKE',
  SHARE_LINK:        'BLOG',
  JOIN_TELEGRAM:     'TG',
  JOIN_WHATSAPP:     'WA',
  INSTALL_APP:       'APP',
  VISIT_WEBSITE:     'WEB',
  SURVEY:            'SURVEY',
  WATCH_VIDEO:       'VID',
}
