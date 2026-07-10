const fs = require('fs');
const path = require('path');

const dirs = ['src/app/admin'];
const patterns = [
  'text-emerald-950','text-emerald-900','text-emerald-800','text-emerald-700',
  'text-slate-900','text-slate-800','text-slate-700',
  'text-gray-900','text-gray-800','text-gray-700','text-gray-600','text-gray-500','text-gray-450','text-gray-400',
  'bg-white ',
  'bg-slate-50','bg-gray-50','bg-gray-100',
];

function walk(dir, res=[]) {
  if (!fs.existsSync(dir)) return res;
  for (const e of fs.readdirSync(dir)) {
    const f = path.join(dir, e);
    if (fs.statSync(f).isDirectory()) walk(f, res);
    else if (f.endsWith('.tsx') || f.endsWith('.ts')) res.push(f);
  }
  return res;
}

let files = [];
for (const d of dirs) files.push(...walk(d));

let count = 0;
for (const file of files) {
  const n = file.replace(/\\/g, '/');
  const content = fs.readFileSync(file, 'utf8');
  const found = patterns.filter(p => content.includes(p));
  if (found.length > 0) {
    console.log(n.replace('src/', '') + ': ' + found.join(', '));
    count++;
  }
}
console.log('\nSisa masalah di admin: ' + count + ' file');
