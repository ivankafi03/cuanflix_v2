const fs = require('fs');
const path = require('path');

// Semua pasangan replace — urutan dari spesifik ke umum
const replacements = [
  // ── BORDER STROKE CLEANUP & CONSISTENCY (WHITE/5 MINIMALIST) ──
  ['border border-white/8/80/80', 'border border-white/5'],
  ['border border-white/8/80',    'border border-white/5'],
  ['border border-white/8/60',    'border border-white/5'],
  ['border border-white/8/55',    'border border-white/5'],
  ['border border-white/8/50',    'border border-white/5'],
  ['border border-white/8/40',    'border border-white/5'],
  ['border border-white/8',       'border border-white/5'],
  ['border-white/8/80/80',        'border-white/5'],
  ['border-white/8/80',           'border-white/5'],
  ['border-white/8/60',           'border-white/5'],
  ['border-white/8/55',           'border-white/5'],
  ['border-white/8/50',           'border-white/5'],
  ['border-white/8/40',           'border-white/5'],
  ['border-white/8',              'border-white/5'],
  ['border border-white/10',      'border border-white/5'],
  ['border-white/10',             'border-white/5'],
  ['border-emerald-500/20/50',    'border-white/5'], // Clean double-replace in warning banner

  // ── COMPACTNESS & CARD DARKNESS CONSISTENCY & ROUNDED DERAJAT KECIL ──
  // ── COMPACTNESS & CARD DARKNESS CONSISTENCY & ROUNDED DERAJAT KECIL ──
  ['rounded-3xl',       'rounded-xl'],
  ['rounded-2xl',       'rounded-lg'],
  ['rounded-xl',        'rounded-lg'], 
  ['bg-slate-950/40',   'bg-slate-900'],
  ['bg-slate-950/50',   'bg-slate-900'],
  ['bg-slate-950/60',   'bg-slate-900'],
  ['bg-slate-850',      'bg-slate-900'],
  ['bg-slate-800',      'bg-slate-900'],
  ['p-6',               'p-4'],
  ['p-5',               'p-4'],
  ['p-8',               'p-5'],
  ['gap-6',             'gap-4'],
  ['gap-8',             'gap-5'],
  ['gap-y-6',           'gap-y-4'],
  ['gap-x-6',           'gap-x-4'],

  // ── HARDCODED DARK TEXTS → LIGHT THEME COMPATIBLE ──
  ['text-[#0f172a]',    'text-slate-200'],
  ['text-[#6b7280]',    'text-slate-400'],
  ['text-[#b06000]',    'text-amber-500'],
  ['bg-[#f8fafc]',       'bg-slate-950/40'],
  ['bg-[#e2e8f0]',       'bg-slate-950/40'],
  ['border-[#e2e8f0]',   'border-white/5'],
  ['text-[#c5221f]',     'text-red-400'],
  ['bg-[#fee2e2]',       'bg-red-500/10'],
  ['bg-[#fef3c7]',       'bg-amber-500/10'],

  // ── TEKS GELAP → TERANG (yang terlewat sebelumnya) ──
  ['text-slate-900',    'text-slate-100'],
  ['text-slate-800',    'text-slate-200'],
  ['text-slate-700',    'text-slate-300'],
  ['text-emerald-950',  'text-white'],
  ['text-emerald-900',  'text-emerald-200'],
  ['text-emerald-800',  'text-emerald-300'],
  ['text-emerald-700',  'text-emerald-400'],
  ['text-emerald-600',  'text-emerald-400'],
  ['text-gray-900',     'text-slate-100'],
  ['text-gray-800',     'text-slate-200'],
  ['text-gray-700',     'text-slate-300'],
  ['text-gray-600',     'text-slate-300'],
  ['text-gray-500',     'text-slate-400'],
  ['text-gray-400',     'text-slate-500'],
  ['text-zinc-900',     'text-slate-100'],
  ['text-zinc-800',     'text-slate-200'],
  ['text-zinc-700',     'text-slate-300'],

  // ── BACKGROUND PUTIH/TERANG → DARK ──
  // Hati-hati: bg-white di dalam string className harus di-match dengan spasi/quote/kurung setelahnya
  ['bg-slate-50',       'bg-slate-950'],
  ['bg-slate-100',      'bg-slate-900'],
  ['bg-white ',         'bg-slate-900 '],
  ['bg-white"',         'bg-slate-900"'],
  ["bg-white'",         "bg-slate-900'"],
  ['bg-white\n',        'bg-slate-900\n'],
  ['bg-white\r',        'bg-slate-900\r'],
  ['bg-white)',         'bg-slate-900)'],
  ['bg-white}',         'bg-slate-900}'],
  ['bg-gray-50',        'bg-slate-950'],
  ['bg-gray-100',       'bg-slate-900'],
  ['bg-gray-200',       'bg-slate-800'],
  ['bg-zinc-50',        'bg-slate-950'],
  ['bg-zinc-100',       'bg-slate-900'],

  // ── BORDER TERANG ──
  ['border-slate-200',      'border-white/5'],
  ['border-slate-100',      'border-white/5'],
  ['border-slate-50',       'border-white/5'],
  ['border-gray-300',       'border-white/8'],
  ['border-gray-200',       'border-white/5'],
  ['border-gray-100',       'border-white/5'],
  ['border-emerald-100/40', 'border-emerald-500/15'],
  ['border-emerald-100/30', 'border-emerald-500/15'],
  ['border-emerald-100/20', 'border-emerald-500/10'],
  ['border-emerald-100',    'border-emerald-500/20'],
  ['border-red-100',        'border-red-500/20'],
  ['border-amber-100',      'border-amber-500/20'],
  ['border-blue-100',       'border-blue-500/20'],

  // ── HOVER STATES ──
  ['hover:bg-slate-50',        'hover:bg-slate-700'],
  ['hover:bg-slate-100',       'hover:bg-slate-600'],
  ['hover:bg-gray-50',         'hover:bg-slate-700'],
  ['hover:bg-gray-100',        'hover:bg-slate-600'],
  ['hover:bg-white',           'hover:bg-slate-700'],
  ['hover:bg-emerald-50',      'hover:bg-emerald-500/10'],
  ['hover:bg-emerald-100',     'hover:bg-emerald-500/15'],
  ['hover:bg-red-50',          'hover:bg-red-500/10'],
  ['hover:text-emerald-700',   'hover:text-emerald-300'],
  ['hover:text-emerald-800',   'hover:text-emerald-300'],
  ['hover:text-gray-700',      'hover:text-slate-300'],
  ['hover:text-gray-900',      'hover:text-white'],
  ['hover:text-slate-700',     'hover:text-slate-200'],
  ['hover:text-slate-900',     'hover:text-white'],
  ['hover:border-emerald-200', 'hover:border-emerald-500/40'],
  ['hover:border-slate-300',   'hover:border-white/20'],

  // ── HIGHLIGHT / STATUS BACKGROUNDS ──
  ['bg-emerald-50',    'bg-emerald-500/10'],
  ['bg-emerald-100',   'bg-emerald-500/15'],
  ['bg-red-50',        'bg-red-500/10'],
  ['bg-red-100',       'bg-red-500/15'],
  ['bg-amber-50',      'bg-amber-500/10'],
  ['bg-amber-100',     'bg-amber-500/15'],
  ['bg-blue-50',       'bg-blue-500/10'],
  ['bg-blue-100',      'bg-blue-500/15'],
  ['bg-violet-50',     'bg-violet-500/10'],
  ['bg-violet-100',    'bg-violet-500/15'],
  ['bg-teal-50',       'bg-teal-500/10'],
  ['bg-teal-100',      'bg-teal-500/15'],

  // ── WARNA TEKS STATUS ──
  ['text-red-700',     'text-red-400'],
  ['text-red-600',     'text-red-400'],
  ['text-amber-700',   'text-amber-400'],
  ['text-amber-600',   'text-amber-400'],
  ['text-blue-700',    'text-blue-400'],
  ['text-blue-600',    'text-blue-400'],
  ['text-violet-700',  'text-violet-400'],
  ['text-violet-600',  'text-violet-400'],
  ['text-teal-700',    'text-teal-400'],
  ['text-teal-600',    'text-teal-400'],
  ['text-indigo-700',  'text-indigo-400'],
  ['text-indigo-600',  'text-indigo-400'],

  // ── DIVIDE ──
  ['divide-gray-100',    'divide-white/5'],
  ['divide-gray-200',    'divide-white/8'],
  ['divide-slate-100',   'divide-white/5'],
  ['divide-slate-200',   'divide-white/8'],
  ['divide-emerald-100', 'divide-white/5'],

  // ── RING ──
  ['ring-gray-200',      'ring-white/10'],
  ['ring-slate-200',     'ring-white/10'],
  ['ring-emerald-100',   'ring-emerald-500/20'],
];

// Folder yang dicakup (lebih luas dari sebelumnya)
const targetDirs = [
  'src/app/dashboard',
  'src/app/login',
  'src/app/register',
  'src/app/verify-otp',
  'src/app/banned',
  'src/app/admin',
  'src/components',
];

// File/pattern yang TIDAK boleh diubah
const SKIP_PATTERNS = [
  'globals.css',
  'cuanplinko/page.tsx',
  'cuanpoker/page.tsx',
  'ThemeToggle.tsx',
  'GameGraphic.tsx',
];

function walk(dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full, result);
    else if (full.endsWith('.tsx') || full.endsWith('.ts')) result.push(full);
  }
  return result;
}

let allFiles = [];
for (const d of targetDirs) allFiles.push(...walk(d));

let changed = 0, skipped = 0;

for (const file of allFiles) {
  const normalFile = file.replace(/\\/g, '/');
  if (SKIP_PATTERNS.some(p => normalFile.includes(p))) {
    skipped++;
    continue;
  }

  let content = fs.readFileSync(file, 'utf8');
  const original = content;

  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`✅ ${normalFile.replace('src/', '')}`);
    changed++;
  }
}

console.log(`\n=== SELESAI: ${changed} file diupdate, ${skipped} dilewati ===`);
