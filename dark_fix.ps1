# Dark Mode Bulk Color Replace Script
# Replaces ALL light-themed Tailwind color classes with dark-mode equivalents

 = Get-ChildItem -Path "src\app\dashboard" -Recurse -Filter "*.tsx" | Select-Object -ExpandProperty FullName
 += Get-ChildItem -Path "src\app\login" -Recurse -Filter "*.tsx" -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName
 += Get-ChildItem -Path "src\app\register" -Recurse -Filter "*.tsx" -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName
 += Get-ChildItem -Path "src\components" -Recurse -Filter "*.tsx" | Select-Object -ExpandProperty FullName

 = @(
  # Teks terang → teks gelap proper
  @("text-emerald-950", "text-white"),
  @("text-emerald-900", "text-slate-100"),
  @("text-slate-900", "text-slate-100"),
  @("text-gray-900", "text-slate-100"),
  @("text-gray-800", "text-slate-200"),
  @("text-gray-700", "text-slate-300"),
  @("text-gray-600", "text-slate-300"),
  @("text-gray-500", "text-slate-400"),
  @("text-gray-400", "text-slate-500"),
  @("text-gray-300", "text-slate-500"),
  
  # Background putih/terang → background gelap
  @('bg-\[#f8fafc\]', "bg-slate-800"),
  @('bg-\[#f1f5f9\]', "bg-slate-700"),
  @("bg-white(?!/)", "bg-slate-800"),
  @("bg-gray-50", "bg-slate-800"),
  @("bg-gray-100", "bg-slate-700"),
  @("bg-gray-200", "bg-slate-700"),
  
  # Border terang → border gelap
  @("border-gray-200", "border-white/8"),
  @("border-gray-100", "border-white/5"),
  @("border-emerald-100(?!/)", "border-emerald-500/20"),
  @("border-slate-200", "border-white/8"),
  @("border-slate-100", "border-white/5"),
  
  # Hover states terang → hover gelap
  @("hover:bg-gray-50", "hover:bg-slate-700"),
  @("hover:bg-gray-100", "hover:bg-slate-600"),
  @("hover:bg-emerald-50", "hover:bg-emerald-500/10"),
  @("hover:bg-emerald-100", "hover:bg-emerald-500/15"),
  @("hover:text-emerald-700", "hover:text-emerald-400"),
  @("hover:text-emerald-800", "hover:text-emerald-300"),
  @("hover:text-gray-700", "hover:text-slate-300"),
  @("hover:text-gray-900", "hover:text-white"),
  
  # Highlight/active terang → gelap
  @("bg-emerald-50(?!/)", "bg-emerald-500/10"),
  @("bg-emerald-100(?!/)", "bg-emerald-500/15"),
  @("bg-red-50(?!/)", "bg-red-500/10"),
  @("bg-amber-50(?!/)", "bg-amber-500/10"),
  @("bg-blue-50(?!/)", "bg-blue-500/10"),
  @("text-emerald-800", "text-emerald-300"),
  @("text-emerald-700", "text-emerald-400"),
  @("text-emerald-600", "text-emerald-400"),
  @("text-red-700", "text-red-400"),
  @("text-red-600", "text-red-400"),
  @("text-amber-700", "text-amber-400"),
  @("text-amber-600", "text-amber-400"),
  @("text-blue-700", "text-blue-400"),
  @("text-blue-600", "text-blue-400"),
  @("text-violet-700", "text-violet-400"),
  @("text-violet-600", "text-violet-400"),
  @("text-teal-700", "text-teal-400"),
  @("text-teal-600", "text-teal-400"),
  
  # Dividers terang
  @("divide-gray-100", "divide-white/5"),
  @("divide-gray-200", "divide-white/8"),
  @("divide-emerald-100", "divide-white/5")
)

 = 0

foreach ( in ) {
  if (-not  -or -not (Test-Path )) { continue }
  
   = Get-Content  -Raw -Encoding UTF8
   = 
  
  foreach ( in ) {
     = [0]
       = [1]
     =  -replace , 
  }
  
  if ( -ne ) {
    Set-Content   -Encoding UTF8 -NoNewline
    ++
    Write-Host "Updated: "
  }
}

Write-Host ""
Write-Host "=== DONE.  files updated ==="
