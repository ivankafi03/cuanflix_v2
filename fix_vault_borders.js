const fs = require('fs');
const path = require('path');

const targetFiles = [
  'src/app/dashboard/game/quantum-vault/page.tsx',
  'src/app/dashboard/game/quantum-vault/collection/page.tsx',
  'src/app/dashboard/game/quantum-vault/guide/page.tsx',
];

for (const file of targetFiles) {
  if (!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');
  const original = content;

  // Ganti border-slate-150 ke border-white/5
  content = content.split('border-slate-150').join('border-white/5');
  // Ganti border-slate-850 ke border-white/5
  content = content.split('border-slate-850').join('border-white/5');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`✅ Updated: ${file}`);
  }
}
console.log('Done!');
