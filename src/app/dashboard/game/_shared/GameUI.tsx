export const Keycap = ({ label }: { label: string }) => (
  <span className="inline-flex items-center justify-center px-1.5 py-0.5 min-w-[20px] h-5 text-[9px] font-bold font-sans text-emerald-300 bg-slate-950 border border-emerald-500/35 rounded shadow-[0_1.5px_0_rgba(16,185,129,0.3)] select-none vertical-middle mx-0.5">
    {label}
  </span>
)

export const PCMouseGraphic = () => (
  <span className="inline-flex items-center justify-center w-8 h-8 select-none shrink-0 vertical-middle">
    <svg className="w-6 h-8 text-emerald-400" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="20" height="28" rx="10" stroke="currentColor" strokeWidth="2" />
      <rect x="11" y="8" width="2" height="6" rx="1" fill="currentColor" />
      <path d="M2 12C2 7.58 5.58 4 10 4V14H2V12Z" fill="rgba(52, 211, 153, 0.4)" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 4V14" stroke="currentColor" strokeWidth="2" />
      <path d="M2 14H22" stroke="currentColor" strokeWidth="2" />
    </svg>
  </span>
)
