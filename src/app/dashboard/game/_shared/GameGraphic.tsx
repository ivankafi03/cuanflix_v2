export const GameGraphic = ({ type }: { type: string }) => {
  switch (type) {
    case "coin":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <span className="w-5 h-5 rounded-full bg-gradient-to-br from-yellow-350 via-amber-450 to-amber-650 border border-white/50 shadow-[0_0_8px_rgba(234,179,8,0.8)] flex items-center justify-center">
            <span className="w-3.5 h-3.5 rounded-full border border-white/20 flex items-center justify-center text-[7px] font-black text-amber-100/90 leading-none">Rp</span>
          </span>
        </span>
      )
    case "green-coin":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <span className="w-5 h-5 rounded-full bg-gradient-to-br from-emerald-300 via-emerald-500 to-emerald-700 border border-white/50 shadow-[0_0_8px_rgba(16,185,129,0.8)] flex items-center justify-center">
            <span className="w-3.5 h-3.5 rounded-full border border-white/20 flex items-center justify-center text-[8px] font-black text-emerald-100/90 leading-none">$</span>
          </span>
        </span>
      )
    case "dollar":
      return (
        <span className="inline-flex items-center justify-center relative w-7 h-5 shrink-0 select-none vertical-middle">
          <span className="w-6.5 h-4.5 rounded bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-750 border border-white/30 shadow-[0_0_6px_rgba(16,185,129,0.6)] flex items-center justify-center text-[8px] font-black text-white leading-none">$</span>
        </span>
      )
    case "piggy":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(236,72,153,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 13.5C19 16.54 16.54 19 13.5 19H9.5C6.46 19 4 16.54 4 13.5C4 10.46 6.46 8 9.5 8H13.5C16.54 8 19 10.46 19 13.5Z" fill="#ec4899" />
            <path d="M21 12C21 13.1 20.1 14 19 14V11C20.1 11 21 11.9 21 12Z" fill="#f472b6" />
            <path d="M9 8L7 5H10L9 8Z" fill="#f472b6" />
            <rect x="6.5" y="18" width="2.5" height="3" rx="0.5" fill="#db2777" />
            <rect x="13.5" y="18" width="2.5" height="3" rx="0.5" fill="#db2777" />
            <circle cx="15.5" cy="11.5" r="0.75" fill="#1e293b" />
          </svg>
        </span>
      )
    case "heart":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 fill-rose-500 drop-shadow-[0_1.5px_5px_rgba(244,63,94,0.7)]" viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </span>
      )
    case "bomb":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(244,63,94,0.5)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="11" cy="13" r="7" fill="#1e293b" stroke="#475569" strokeWidth="1" />
            <circle cx="11" cy="13" r="3.5" fill="#ef4444" />
            <path d="M11 6C11 4 14 3.5 15 2" stroke="#e11d48" strokeWidth="2" strokeLinecap="round" />
            <circle cx="15" cy="2" r="1.25" fill="#fbbf24" />
          </svg>
        </span>
      )
    case "alien":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5.5 h-5.5 drop-shadow-[0_1.5px_4px_rgba(168,85,247,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 12C6 8.5 8.5 6 12 6C15.5 6 18 8.5 18 12H6Z" fill="#a855f7" />
            <ellipse cx="12" cy="13.5" rx="9" ry="3.5" fill="#7c3aed" stroke="#c084fc" strokeWidth="1" />
            <circle cx="8" cy="13.5" r="0.75" fill="#fbbf24" />
            <circle cx="12" cy="13.5" r="0.75" fill="#fbbf24" />
            <circle cx="16" cy="13.5" r="0.75" fill="#fbbf24" />
          </svg>
        </span>
      )
    case "asteroid":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(148,163,184,0.5)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3C8.5 3 5 4.5 4 8C3 11.5 5 15.5 8 18C11 20.5 15.5 20.5 18 17C20.5 13.5 20.5 8.5 17 5C15.5 3.8 13.8 3 12 3Z" fill="#94a3b8" stroke="#64748b" strokeWidth="1" />
            <circle cx="9" cy="8" r="1.5" fill="#64748b" />
            <circle cx="15" cy="12" r="2" fill="#64748b" />
            <circle cx="11" cy="15" r="1" fill="#64748b" />
          </svg>
        </span>
      )
    case "spike":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(244,63,94,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 22H22L12 2Z" fill="url(#spike-grad)" stroke="#ffe4e6" strokeWidth="1" />
            <defs>
              <linearGradient id="spike-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#9f1239" />
              </linearGradient>
            </defs>
          </svg>
        </span>
      )
    case "booster":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_5px_rgba(236,72,153,0.7)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L6 18H18L12 3Z" fill="#ec4899" />
            <path d="M10 18L12 22L14 18H10Z" fill="#f59e0b" />
          </svg>
        </span>
      )
    case "diamond":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 fill-cyan-400 drop-shadow-[0_1.5px_4px_rgba(34,211,238,0.6)]" viewBox="0 0 24 24">
            <path d="M12 2L2 12l10 10 10-10L12 2zm0 3.65L18.35 12 12 18.35 5.65 12 12 5.65z" />
          </svg>
        </span>
      )
    case "crown":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 fill-amber-400 stroke-amber-600 stroke-1 drop-shadow-[0_1.5px_4px_rgba(245,158,11,0.6)]" viewBox="0 0 24 24">
            <path d="M2 19h20v2H2v-2zm1-3v-6l4 3 5-7 5 7 4-3v6H3z" />
          </svg>
        </span>
      )
    case "apple":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(239,68,68,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 5C9 5 6 7 6 11.5C6 16.5 9.5 19.5 12 19.5C14.5 19.5 18 16.5 18 11.5C18 7 15 5 12 5Z" fill="#ef4444" />
            <path d="M12 5C12.5 3.5 13.5 3 14.5 3" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
      )
    case "green-apple":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(34,197,94,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 5C9 5 6 7 6 11.5C6 16.5 9.5 19.5 12 19.5C14.5 19.5 18 16.5 18 11.5C18 7 15 5 12 5Z" fill="#22c55e" />
            <path d="M12 5C11.5 3.5 10.5 3 9.5 3" stroke="#15803d" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
      )
    case "target":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(239,68,68,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="9" stroke="#ef4444" strokeWidth="2" />
            <circle cx="12" cy="12" r="5" fill="#ef4444" opacity="0.3" stroke="#ef4444" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2" fill="#ef4444" />
          </svg>
        </span>
      )
    case "arrow":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(251,191,36,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L12 17M12 3L7 8M12 3L17 8" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="10" y="17" width="4" height="4" rx="1" fill="#a16207" />
          </svg>
        </span>
      )
    case "card-spade":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(15,23,42,0.7)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="2" width="20" height="20" rx="3" fill="#1e293b" stroke="#334155" strokeWidth="1" />
            <path d="M12 4L17 9C17 11.5 14.5 13 12 11C9.5 13 7 11.5 7 9L12 4Z" fill="white" />
            <path d="M10.5 11C10.5 13 9 14 9 15H15C15 14 13.5 13 13.5 11H10.5Z" fill="white" />
          </svg>
        </span>
      )
    case "chip":
      return (
        <span className="inline-flex items-center justify-center relative w-6 h-6 shrink-0 select-none vertical-middle">
          <svg className="w-5 h-5 drop-shadow-[0_1.5px_4px_rgba(99,102,241,0.6)]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="12" cy="12" rx="10" ry="6" fill="#4f46e5" stroke="#818cf8" strokeWidth="1.5" />
            <ellipse cx="12" cy="10.5" rx="10" ry="6" fill="#6366f1" stroke="#818cf8" strokeWidth="1" />
            <text x="12" y="13" textAnchor="middle" fill="white" fontSize="5" fontWeight="bold">CHIP</text>
          </svg>
        </span>
      )
    default:
      return null
  }
}
