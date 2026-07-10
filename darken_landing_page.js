const fs = require('fs');

const files = [
  'src/app/page.tsx',
  'src/app/login/page.tsx',
  'src/app/register/page.tsx'
];

const replaces = [
  // ── BACKGROUND ──
  ["background: '#ffffff'", "background: '#080b11'"],
  ["background: '#fff'", "background: '#080b11'"],
  ["background: '#f8fafc'", "background: '#0f172a'"],
  ["background: '#f1f5f9'", "background: '#1e293b'"],
  ["background: '#ecfdf5'", "background: 'rgba(16, 185, 129, 0.08)'"],
  ["background: 'white'", "background: '#0f172a'"],
  ["background: 'rgba(255,255,255,0.92)'", "background: 'rgba(8,11,17,0.85)'"],
  ["background: 'rgba(252, 253, 253, 0.4)'", "background: '#080b11'"],
  ["background: 'rgba(248, 250, 252, 0.85)'", "background: '#0f172a'"],
  ["background: 'rgba(255, 255, 255, 0.08)'", "background: 'rgba(255, 255, 255, 0.03)'"],
  ["bg-white", "bg-slate-900"],
  ["bg-slate-50", "bg-slate-950"],
  ["bg-slate-100", "bg-slate-900"],
  ["bg-gray-50", "bg-slate-950"],
  ["bg-gray-100", "bg-slate-900"],
  
  // ── TEXT COLOR ──
  ["color: '#334155'", "color: '#f8fafc'"],
  ["color: '#0f172a'", "color: '#ffffff'"],
  ["color: '#475569'", "color: '#94a3b8'"],
  ["color: '#64748b'", "color: '#64748b'"],
  ["color: '#065f46'", "color: '#a7f3d0'"],
  ["color: '#1e293b'", "color: '#f1f5f9'"],
  ["text-slate-900", "text-slate-100"],
  ["text-slate-800", "text-slate-200"],
  ["text-slate-700", "text-slate-350"],
  ["text-slate-600", "text-slate-400"],
  ["text-gray-900", "text-white"],
  ["text-gray-800", "text-slate-200"],
  ["text-gray-700", "text-slate-300"],
  ["text-gray-600", "text-slate-400"],
  ["text-emerald-950", "text-white"],
  ["text-emerald-900", "text-emerald-200"],
  
  // ── BORDERS ──
  ["border: '1.5px solid #e2e8f0'", "border: '1.5px solid rgba(255,255,255,0.08)'"],
  ["border: '1px solid #e2e8f0'", "border: '1px solid rgba(255,255,255,0.06)'"],
  ["border: '1px solid #d1fae5'", "border: '1px solid rgba(16,185,129,0.15)'"],
  ["border: '1px solid rgba(226, 232, 240, 0.4)'", "border: '1px solid rgba(255,255,255,0.05)'"],
  ["border: '1px solid rgba(226, 232, 240, 0.5)'", "border: '1px solid rgba(255,255,255,0.05)'"],
  ["border: '1px solid rgba(226, 232, 240, 0.7)'", "border: '1px solid rgba(255,255,255,0.05)'"],
  ["border: '1px solid rgba(226, 232, 240, 0.6)'", "border: '1px solid rgba(255,255,255,0.05)'"],
  ["borderBottom: '1px solid #e2e8f0'", "borderBottom: '1px solid rgba(255,255,255,0.06)'"],
  ["borderBottom: '1px solid rgba(226, 232, 240, 0.5)'", "borderBottom: '1px solid rgba(255,255,255,0.05)'"],
  ["border-slate-200", "border-white/5"],
  ["border-slate-100", "border-white/5"],
  ["border-gray-200", "border-white/5"],
  ["border-gray-100", "border-white/5"],
  
  // ── OTHER ASSETS ──
  ["#ecfdf5", "rgba(16, 185, 129, 0.08)"],
  ["#fce7f3", "rgba(244, 63, 94, 0.08)"],
  ["#fee2e2", "rgba(239, 68, 68, 0.08)"],
  ["#fef3c7", "rgba(245, 158, 11, 0.08)"],
  ["#ede9fe", "rgba(139, 92, 246, 0.08)"],
  ["#e0f2fe", "rgba(14, 165, 233, 0.08)"],
  ["#fff7ed", "rgba(249, 115, 22, 0.08)"],
  ["#be185d", "#f43f5e"],
  ["#7c3aed", "#a78bfa"],
  ["#ea580c", "#fb923c"],
  ["#0284c7", "#38bdf8"]
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, 'utf8');
  const original = content;
  
  replaces.forEach(([from, to]) => {
    content = content.split(from).join(to);
  });
  
  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`✅ Darkened: ${file}`);
  }
});

console.log('All files darkened!');
