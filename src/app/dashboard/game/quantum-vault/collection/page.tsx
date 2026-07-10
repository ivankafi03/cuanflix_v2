"use client"

import React, { useEffect, useState, useRef } from "react"
import * as THREE from "three"
import { Dices, Zap, Wallet, Loader2, Award, Info, Sparkles, Trophy, ArrowLeft, Star, RefreshCw, Layers, Lock, HelpCircle, Eye, X } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { cn } from "@/lib/utils"
import { GameAudio } from "../../_shared/GameAudio"

interface CardDef {
  id: string
  name: string
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC'
  color: string
  glowColor: string
  borderColor: string
  textClass: string
  desc: string
  hp: number
  type: string
  typeColor: string
  attackCost: string
  attackName: string
  attackDmg: string
  attackEffect: string
  weakness: string
  resistance: string
}

const CARDS_LIST: CardDef[] = [
  // COMMON
  { id: 'card_bronze_core', name: 'Earth Essence', rarity: 'COMMON', color: 'from-amber-800 to-stone-900', glowColor: 'rgba(146, 64, 14, 0.25)', borderColor: 'border-amber-700/50', textClass: 'text-amber-400', desc: 'Energi tanah purba yang berdenyut di kedalaman kerak bumi. Kepadatannya mampu menahan guncangan seismik terbesar sekalipun dan memberikan perlindungan abadi bagi kehidupan.', hp: 80, type: 'EARTH', typeColor: '#b45309', attackCost: '❂ ❂', attackName: 'Gaia Impact', attackDmg: '30', attackEffect: 'Melindungi kartu ini dari serangan berikutnya.', weakness: 'ICE x2', resistance: 'LIGHTNING -10' },
  { id: 'card_silver_core', name: 'Water Drop', rarity: 'COMMON', color: 'from-sky-700 to-blue-950', glowColor: 'rgba(2, 132, 199, 0.25)', borderColor: 'border-sky-600/50', textClass: 'text-sky-300', desc: 'Setetes air murni dari mata air abadi Pegunungan Quantum. Meskipun terlihat rapuh, air ini menyimpan kekuatan hidrasi mistis yang mampu menenangkan badai emosi terdalam.', hp: 70, type: 'WATER', typeColor: '#0284c7', attackCost: '❂', attackName: 'Aqua Spray', attackDmg: '20', attackEffect: 'Menyembuhkan 10 HP rekan satu tim.', weakness: 'LIGHTNING x2', resistance: 'FIRE -20' },
  { id: 'card_gold_core', name: 'Fire Spark', rarity: 'COMMON', color: 'from-orange-700 to-red-950', glowColor: 'rgba(234, 88, 12, 0.25)', borderColor: 'border-orange-600/50', textClass: 'text-orange-400', desc: 'Percikan api kecil hasil gesekan batu meteorit pertama. Api ini tidak akan pernah padam oleh tiupan angin biasa dan terus menyala untuk menuntun penjelajah menembus kegelapan.', hp: 70, type: 'FIRE', typeColor: '#ea580c', attackCost: '❂ ❂', attackName: 'Ember Spark', attackDmg: '40', attackEffect: 'Membakar musuh, memberikan +10 dmg per giliran.', weakness: 'WATER x2', resistance: 'NATURE -20' },
  { id: 'card_titanium_core', name: 'Wind Breeze', rarity: 'COMMON', color: 'from-teal-800 to-slate-900', glowColor: 'rgba(13, 148, 136, 0.25)', borderColor: 'border-teal-600/50', textClass: 'text-teal-400', desc: 'Hembusan angin sepoi-sepoi yang membawa aroma musim semi dari lembah tersembunyi. Kecepatan alirannya mampu menyamarkan keberadaan siapa saja yang diberkatinya.', hp: 75, type: 'WIND', typeColor: '#0d9488', attackCost: '❂', attackName: 'Zephyr Slash', attackDmg: '20', attackEffect: 'Meningkatkan kecepatan hindaran kartu ini.', weakness: 'STONE x2', resistance: 'EARTH -10' },
  { id: 'card_carbon_core', name: 'Stone Fragment', rarity: 'COMMON', color: 'from-stone-700 to-neutral-950', glowColor: 'rgba(120, 113, 108, 0.25)', borderColor: 'border-stone-600/50', textClass: 'text-stone-400', desc: 'Serpihan batu granit purbakala yang jatuh dari puncak gunung tertinggi. Sangat keras dan tahan terhadap segala bentuk pelapukan cuaca, menjadikannya bahan dasar perisai terbaik.', hp: 90, type: 'STONE', typeColor: '#57534e', attackCost: '❂ ❂', attackName: 'Rock Throw', attackDmg: '30', attackEffect: 'Mengurangi damage yang diterima sebesar 10.', weakness: 'WATER x2', resistance: 'None' },
  { id: 'card_platinum_core', name: 'Leaf Bud', rarity: 'COMMON', color: 'from-emerald-800 to-stone-900', glowColor: 'rgba(16, 185, 129, 0.25)', borderColor: 'border-emerald-600/50', textClass: 'text-emerald-400', desc: 'Tunas daun hijau muda yang tumbuh di atas tanah berenergi tinggi. Menyerap sinar matahari cosmic untuk memulihkan energi sel-sel hidup yang layu di sekitarnya.', hp: 80, type: 'NATURE', typeColor: '#059669', attackCost: '❂ ❂', attackName: 'Sprout Whip', attackDmg: '30', attackEffect: 'Menyerap 10 HP dari target musuh.', weakness: 'FIRE x2', resistance: 'WATER -10' },
  // RARE
  { id: 'card_sapphire_matrix', name: 'Ice Shard', rarity: 'RARE', color: 'from-cyan-600 to-blue-950', glowColor: 'rgba(6, 182, 212, 0.45)', borderColor: 'border-cyan-500/60', textClass: 'text-cyan-400', desc: 'Pecahan es abadi dari puncak gletser kutub utara Quantum. Dinginnya mutlak, mampu membekukan udara di sekelilingnya menjadi embun kristal berkilau dalam hitungan detik.', hp: 130, type: 'ICE', typeColor: '#06b6d4', attackCost: '❂ ❂ ❂', attackName: 'Frost Spike', attackDmg: '60', attackEffect: 'Membekukan musuh selama 1 giliran.', weakness: 'FIRE x2', resistance: 'WATER -20' },
  { id: 'card_ruby_matrix', name: 'Lightning Spark', rarity: 'RARE', color: 'from-rose-600 to-purple-950', glowColor: 'rgba(225, 29, 72, 0.45)', borderColor: 'border-rose-500/60', textClass: 'text-rose-400', desc: 'Kilatan petir merah yang meletup dari benturan awan ion bertekanan tinggi. Muatan listriknya sangat tidak stabil dan menyimpan daya kejut yang mampu melumpuhkan sirkuit elektronik.', hp: 120, type: 'LIGHTNING', typeColor: '#ca8a04', attackCost: '❂ ❂', attackName: 'Volt Discharge', attackDmg: '50+', attackEffect: 'Lempar koin, jika kepala memberikan +30 damage.', weakness: 'EARTH x2', resistance: 'WIND -10' },
  { id: 'card_topaz_matrix', name: 'Sand Crystal', rarity: 'RARE', color: 'from-amber-600 to-yellow-950', glowColor: 'rgba(217, 119, 6, 0.45)', borderColor: 'border-amber-500/60', textClass: 'text-amber-400', desc: 'Butiran kristal pasir emas yang terbentuk dari erosi ribuan tahun di gurun pasir misterius. Ketika tertiup angin, kristal ini menciptakan ilusi optik fatamorgana yang menyesatkan.', hp: 120, type: 'SAND', typeColor: '#d97706', attackCost: '❂ ❂ ❂', attackName: 'Sand Storm', attackDmg: '50', attackEffect: 'Akurasi serangan musuh turun 50% di giliran berikutnya.', weakness: 'WATER x2', resistance: 'FIRE -10' },
  { id: 'card_amethyst_matrix', name: 'Gravity Orb', rarity: 'RARE', color: 'from-fuchsia-800 to-purple-950', glowColor: 'rgba(217, 70, 239, 0.45)', borderColor: 'border-fuchsia-500/60', textClass: 'text-fuchsia-400', desc: 'Bola energi fuchsia pekat hasil kompresi gravitasi lokal. Tarikan gravitasinya mampu memelintir lintasan proyektil dan membengkokkan dimensi ruang di sekitar pemegangnya.', hp: 140, type: 'GRAVITY', typeColor: '#d946ef', attackCost: '❂ ❂ ❂', attackName: 'Singularity Pull', attackDmg: '60', attackEffect: 'Menarik musuh and melumpuhkan efek skill pasif.', weakness: 'COSMIC x2', resistance: 'None' },
  // EPIC
  { id: 'card_emerald_nexus', name: 'Forest Heart', rarity: 'EPIC', color: 'from-emerald-600 to-emerald-950', glowColor: 'rgba(16, 185, 129, 0.65)', borderColor: 'border-emerald-500/70', textClass: 'text-emerald-400', desc: 'Jantung mistis dari hutan zamrud kuno yang tak pernah terjamah manusia. Detak energinya memancarkan aura restorasi kehidupan prima yang mampu memulihkan luka fisik maupun spiritual.', hp: 200, type: 'LIFE', typeColor: '#10b981', attackCost: '❂ ❂ ❂', attackName: 'Eternal Bloom', attackDmg: '90', attackEffect: 'Menyembuhkan seluruh tim sebesar 50 HP.', weakness: 'DARK x2', resistance: 'LIGHT -20' },
  { id: 'card_diamond_nexus', name: 'Holy Light', rarity: 'EPIC', color: 'from-yellow-500 via-amber-600 to-stone-900', glowColor: 'rgba(234, 179, 8, 0.65)', borderColor: 'border-yellow-500/70', textClass: 'text-yellow-400', desc: 'Sorotan cahaya suci murni yang menembus celah awan dari langit tertinggi. Cahaya ini menghapus segala kutukan, melenyapkan ilusi kegelapan, dan menembus pertahanan terkuat.', hp: 180, type: 'LIGHT', typeColor: '#eab308', attackCost: '❂ ❂ ❂', attackName: 'Divine Judgement', attackDmg: '110', attackEffect: 'Menembus semua pertahanan perisai musuh.', weakness: 'DARK x2', resistance: 'None' },
  { id: 'card_obsidian_nexus', name: 'Shadow Abyss', rarity: 'EPIC', color: 'from-neutral-900 via-purple-950 to-neutral-950', glowColor: 'rgba(168, 85, 247, 0.65)', borderColor: 'border-purple-700/70', textClass: 'text-purple-400', desc: 'Pusaran kegelapan pekat dari dimensi antimateri terdalam. Tidak memancarkan cahaya melainkan menyerap segala bentuk radiasi energi dan melemahkan tekad bertarung musuh.', hp: 220, type: 'DARK', typeColor: '#8b5cf6', attackCost: '❂ ❂ ❂', attackName: 'Abyssal Grasp', attackDmg: '100', attackEffect: 'Menghancurkan 1 energi aktif musuh.', weakness: 'LIGHT x2', resistance: 'None' },
  // LEGENDARY
  { id: 'card_crown_protocol', name: 'Cosmic Crown', rarity: 'LEGENDARY', color: 'from-yellow-500 via-amber-600 to-yellow-800', glowColor: 'rgba(245, 158, 11, 0.85)', borderColor: 'border-yellow-400/90 shadow-[0_0_15px_rgba(245,158,11,0.5)]', textClass: 'text-yellow-400 font-bold', desc: 'Mahkota konstelasi bintang yang tersusun dari debu nebula dan materi gelap. Hanya mereka yang terpilih oleh takdir semesta yang dapat menggunakannya untuk menata orbit bintang.', hp: 350, type: 'COSMIC', typeColor: '#facc15', attackCost: '❂ ❂ ❂ ❂', attackName: 'Supernova Burst', attackDmg: '180', attackEffect: 'Memicu ledakan bintang raksasa yang melukai tim cadangan musuh.', weakness: 'CREATION x2', resistance: 'DARK -30' },
  // MYTHIC
  { id: 'card_quantum_singularity', name: 'Genesis Spark', rarity: 'MYTHIC', color: 'from-indigo-900 via-purple-950 to-black', glowColor: 'rgba(168, 85, 247, 0.95)', borderColor: 'border-fuchsia-500/80 shadow-[0_0_20px_rgba(240,79,250,0.6)]', textClass: 'text-fuchsia-400 font-bold', desc: 'Percikan energi murni pertama yang meledak saat penciptaan dimensi alam semesta dimulai. Mengandung cetak biru seluruh hukum kenyataan dan mampu memanipulasi ruang waktu.', hp: 500, type: 'CREATION', typeColor: '#f43f5e', attackCost: '❂ ❂ ❂ ❂ ❂', attackName: 'Genesis Beam', attackDmg: '300', attackEffect: 'Penciptaan ulang semesta. Musuh langsung KO jika HP di bawah 150.', weakness: 'None', resistance: 'COSMIC -50' }
]

const RARITY_DETAILS: Record<'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC', { score: number; fragmentValue: number }> = {
  COMMON: { score: 10, fragmentValue: 1 },
  RARE: { score: 50, fragmentValue: 5 },
  EPIC: { score: 200, fragmentValue: 15 },
  LEGENDARY: { score: 1000, fragmentValue: 50 },
  MYTHIC: { score: 5000, fragmentValue: 100 }
}

// Canvas Drawing Helpers for 3D Textures
function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) {
  let rot = (Math.PI / 2) * 3
  let x = cx
  let y = cy
  let step = Math.PI / spikes

  ctx.beginPath()
  ctx.moveTo(cx, cy - outerRadius)
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius
    y = cy + Math.sin(rot) * outerRadius
    ctx.lineTo(x, y)
    rot += step

    x = cx + Math.cos(rot) * innerRadius
    y = cy + Math.sin(rot) * innerRadius
    ctx.lineTo(x, y)
    rot += step
  }
  ctx.lineTo(cx, cy - outerRadius)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath()
  ctx.moveTo(cx, cy - size)
  ctx.quadraticCurveTo(cx, cy, cx + size, cy)
  ctx.quadraticCurveTo(cx, cy, cx, cy + size)
  ctx.quadraticCurveTo(cx, cy, cx - size, cy)
  ctx.quadraticCurveTo(cx, cy, cx, cy - size)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ")
  let line = ""
  let currentY = y

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " "
    const metrics = ctx.measureText(testLine)
    const testWidth = metrics.width
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, x, currentY)
      line = words[n] + " "
      currentY += lineHeight
    } else {
      line = testLine
    }
  }
  ctx.fillText(line, x, currentY)
}

function drawCardBackCanvas(canvas: HTMLCanvasElement, onImageLoaded?: () => void) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height

  ctx.clearRect(0, 0, w, h)

  const imgPath = "/game/quantum-vault/cards/cuanflix_card_back.png"

  if (typeof window !== 'undefined') {
    let img = imageCache[imgPath]
    if (!img) {
      img = new Image()
      img.src = imgPath
      img.onload = () => {
        imageCache[imgPath] = img
        if (onImageLoaded) onImageLoaded()
      }
    }

    if (img && img.complete) {
      const imgRatio = img.width / img.height
      const canvasRatio = w / h
      let sx = 0, sy = 0, sw = img.width, sh = img.height

      if (imgRatio > canvasRatio) {
        sw = img.height * canvasRatio
        sx = (img.width - sw) / 2
      } else {
        sh = img.width / canvasRatio
        sy = (img.height - sh) / 2
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
      return
    }
  }

  // 1. Premium Dark Theme Gradient Background
  const gradient = ctx.createLinearGradient(0, 0, w, h)
  gradient.addColorStop(0, "#04040c")
  gradient.addColorStop(0.5, "#0b0c1e")
  gradient.addColorStop(1, "#020308")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)

  // 2. Cosmic Starry Space
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)"
  for (let i = 0; i < 45; i++) {
    const starX = (Math.sin(i * 987.654) * 0.5 + 0.5) * w
    const starY = (Math.cos(i * 123.456) * 0.5 + 0.5) * h
    const starR = (Math.sin(i * 456.789) * 0.5 + 0.5) * 1.5 + 0.5
    ctx.beginPath()
    ctx.arc(starX, starY, starR, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. Cybernetic grid / circuit background (neon cyan and blue)
  ctx.strokeStyle = "rgba(6, 182, 212, 0.04)"
  ctx.lineWidth = 1
  for (let i = 24; i < w; i += 24) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, h)
    ctx.stroke()
  }
  for (let i = 24; i < h; i += 24) {
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(w, i)
    ctx.stroke()
  }

  // Glowing circuit details in corners
  ctx.save()
  ctx.strokeStyle = "rgba(6, 182, 212, 0.25)"
  ctx.shadowColor = "rgba(6, 182, 212, 0.8)"
  ctx.shadowBlur = 8
  ctx.lineWidth = 2

  // Top Left circuit
  ctx.beginPath()
  ctx.moveTo(25, 60)
  ctx.lineTo(60, 25)
  ctx.lineTo(120, 25)
  ctx.stroke()
  
  ctx.fillStyle = "#22d3ee"
  ctx.beginPath()
  ctx.arc(120, 25, 3, 0, Math.PI * 2)
  ctx.fill()

  // Bottom Right circuit
  ctx.beginPath()
  ctx.moveTo(w - 25, h - 60)
  ctx.lineTo(w - 60, h - 25)
  ctx.lineTo(w - 120, h - 25)
  ctx.stroke()
  
  ctx.beginPath()
  ctx.arc(w - 120, h - 25, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 4. Central reactor visual (Beautiful Modern Custom Cuanflix Core)
  const cx = w / 2
  const cy = h / 2 - 30

  // Ambient Core Glow behind
  ctx.save()
  const radGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120)
  radGlow.addColorStop(0, "rgba(6, 182, 212, 0.2)")
  radGlow.addColorStop(0.5, "rgba(99, 102, 241, 0.05)")
  radGlow.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = radGlow
  ctx.beginPath()
  ctx.arc(cx, cy, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(cx, cy)

  // Pure light visual: Outer glowing circle
  ctx.strokeStyle = "rgba(6, 182, 212, 0.6)"
  ctx.shadowColor = "rgba(6, 182, 212, 0.9)"
  ctx.shadowBlur = 10
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, 75, 0, Math.PI * 2)
  ctx.stroke()

  // Concentric rotating rings
  ctx.strokeStyle = "rgba(99, 102, 241, 0.4)"
  ctx.shadowColor = "rgba(99, 102, 241, 0.6)"
  ctx.shadowBlur = 6
  ctx.lineWidth = 1.5
  ctx.setLineDash([12, 18])
  ctx.beginPath()
  ctx.arc(0, 0, 58, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Concentric dotted inner ring
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 8
  ctx.lineWidth = 1
  ctx.setLineDash([2, 10])
  ctx.beginPath()
  ctx.arc(0, 0, 42, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Outer glowing dots (Quantum Nodes)
  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = "#22d3ee"
  ctx.shadowBlur = 12
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
    const nx = Math.cos(a) * 75
    const ny = Math.sin(a) * 75
    ctx.beginPath()
    ctx.arc(nx, ny, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Draw customized geometric "CF" monogram inside the central core
  ctx.shadowBlur = 15
  ctx.shadowColor = "#ffffff"
  ctx.strokeStyle = "#ffffff"
  ctx.lineWidth = 3.5
  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  // Stylized "C"
  ctx.beginPath()
  ctx.arc(-8, 0, 16, Math.PI * 0.35, Math.PI * 1.65)
  ctx.stroke()

  // Stylized "F"
  ctx.beginPath()
  ctx.moveTo(8, -16)
  ctx.lineTo(8, 16) // Main vertical stem
  ctx.moveTo(8, -16)
  ctx.lineTo(22, -16) // Top horizontal bar
  ctx.moveTo(8, -2)
  ctx.lineTo(19, -2) // Middle horizontal bar
  ctx.stroke()

  // Central glowing core point emitting pure light
  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 20
  ctx.beginPath()
  ctx.arc(0, 0, 6, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

  // 5. Typography at the bottom
  ctx.save()
  ctx.shadowColor = "rgba(6, 182, 212, 0.85)"
  ctx.shadowBlur = 8
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 20px monospace"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText("CUANFLIX", w / 2, h - 140)
  ctx.restore()

  ctx.fillStyle = "#94a3b8"
  ctx.font = "bold 13px monospace"
  ctx.textAlign = "center"
  ctx.fillText("QUANTUM CORE", w / 2, h - 110)

  // Elegant reactor power bar
  ctx.fillStyle = "rgba(6, 182, 212, 0.15)"
  ctx.fillRect(w / 2 - 45, h - 85, 90, 6)
  
  // Power indicator notches
  ctx.fillStyle = "#22d3ee"
  ctx.shadowColor = "#22d3ee"
  ctx.shadowBlur = 6
  ctx.fillRect(w / 2 - 45, h - 85, 40, 6)
}

const imageCache: Record<string, HTMLImageElement> = {}

function drawRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  if (w < 2 * r) r = w / 2
  if (h < 2 * r) r = h / 2
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawCardFrontCanvas(canvas: HTMLCanvasElement, card: CardDef, onImageLoaded?: () => void) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height

  ctx.clearRect(0, 0, w, h)

  let colorStart = "#1e293b"
  let colorEnd = "#0f172a"
  let borderColor = "#475569"
  let textClass = "#cbd5e1"
  
  if (card.id === 'card_bronze_core') { colorStart = "#78350f"; colorEnd = "#271c19"; borderColor = "#b45309"; textClass = "#fbbf24"; }
  else if (card.id === 'card_silver_core') { colorStart = "#0c4a6e"; colorEnd = "#082f49"; borderColor = "#0284c7"; textClass = "#7dd3fc"; }
  else if (card.id === 'card_gold_core') { colorStart = "#ea580c"; colorEnd = "#450a0a"; borderColor = "#ea580c"; textClass = "#fdba74"; }
  else if (card.id === 'card_titanium_core') { colorStart = "#0f766e"; colorEnd = "#0f172a"; borderColor = "#0d9488"; textClass = "#99f6e4"; }
  else if (card.id === 'card_carbon_core') { colorStart = "#44403c"; colorEnd = "#0c0a09"; borderColor = "#57534e"; textClass = "#d6d3d1"; }
  else if (card.id === 'card_platinum_core') { colorStart = "#065f46"; colorEnd = "#022c22"; borderColor = "#059669"; textClass = "#a7f3d0"; }
  else if (card.id === 'card_sapphire_matrix') { colorStart = "#0891b2"; colorEnd = "#083344"; borderColor = "#06b6d4"; textClass = "#a5f3fc"; }
  else if (card.id === 'card_ruby_matrix') { colorStart = "#e11d48"; colorEnd = "#3b0764"; borderColor = "#f43f5e"; textClass = "#fecdd3"; }
  else if (card.id === 'card_topaz_matrix') { colorStart = "#ca8a04"; colorEnd = "#422006"; borderColor = "#eab308"; textClass = "#fef08a"; }
  else if (card.id === 'card_amethyst_matrix') { colorStart = "#86198f"; colorEnd = "#3b0764"; borderColor = "#d946ef"; textClass = "#f5d0fe"; }
  else if (card.id === 'card_emerald_nexus') { colorStart = "#059669"; colorEnd = "#064e3b"; borderColor = "#10b981"; textClass = "#a7f3d0"; }
  else if (card.id === 'card_diamond_nexus') { colorStart = "#eab308"; colorEnd = "#1c1917"; borderColor = "#facc15"; textClass = "#fef08a"; }
  else if (card.id === 'card_obsidian_nexus') { colorStart = "#180828"; colorEnd = "#0a0a0a"; borderColor = "#a855f7"; textClass = "#e9d5ff"; }
  else if (card.id === 'card_crown_protocol') { colorStart = "#d97706"; colorEnd = "#78350f"; borderColor = "#facc15"; textClass = "#fef08a"; }
  else if (card.id === 'card_quantum_singularity') { colorStart = "#312e81"; colorEnd = "#020617"; borderColor = "#d946ef"; textClass = "#f5d0fe"; }

  // 1. Premium Dark Theme Gradient Background (unified with card back, but slightly tinted)
  const gradient = ctx.createLinearGradient(0, 0, w, h)
  gradient.addColorStop(0, "#04040c")
  gradient.addColorStop(0.5, "#0b0c1e")
  gradient.addColorStop(1, "#020308")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)

  // 2. Cosmic Starry Space
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)"
  for (let i = 0; i < 45; i++) {
    const starX = (Math.sin(i * 987.654) * 0.5 + 0.5) * w
    const starY = (Math.cos(i * 123.456) * 0.5 + 0.5) * h
    const starR = (Math.sin(i * 456.789) * 0.5 + 0.5) * 1.5 + 0.5
    ctx.beginPath()
    ctx.arc(starX, starY, starR, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. Central element coordinates
  const cx = w / 2
  const cy = 240

  // 4. Glowing circuit details in corners
  ctx.save()
  ctx.strokeStyle = card.typeColor ? `${card.typeColor}55` : "rgba(6, 182, 212, 0.35)"
  ctx.shadowColor = card.typeColor || "#22d3ee"
  ctx.shadowBlur = 8
  ctx.lineWidth = 2

  // Top Left circuit
  ctx.beginPath()
  ctx.moveTo(25, 60)
  ctx.lineTo(60, 25)
  ctx.lineTo(120, 25)
  ctx.stroke()
  
  ctx.fillStyle = card.typeColor || "#22d3ee"
  ctx.beginPath()
  ctx.arc(120, 25, 3, 0, Math.PI * 2)
  ctx.fill()

  // Bottom Right circuit
  ctx.beginPath()
  ctx.moveTo(w - 25, h - 60)
  ctx.lineTo(w - 60, h - 25)
  ctx.lineTo(w - 120, h - 25)
  ctx.stroke()
  
  ctx.beginPath()
  ctx.arc(w - 120, h - 25, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 5. Cybernetic grid / circuit grid background
  ctx.strokeStyle = card.typeColor ? `${card.typeColor}0d` : "rgba(6, 182, 212, 0.04)"
  ctx.lineWidth = 1
  for (let i = 24; i < w; i += 24) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, h)
    ctx.stroke()
  }
  for (let i = 24; i < h; i += 24) {
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(w, i)
    ctx.stroke()
  }

  // 4. Pokémon Style Header: Name on the left, HP and Type Pill on the right
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 28px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.fillText(card.name, 35, 45)

  // HP
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 22px sans-serif"
  ctx.textAlign = "right"
  ctx.fillText(`${card.hp} HP`, w - 120, 45)

  // Type Pill Badge
  ctx.save()
  ctx.fillStyle = card.typeColor || "#64748b"
  drawRoundRect(ctx, w - 110, 31, 75, 28, 14)
  ctx.fill()
  ctx.strokeStyle = "rgba(255, 255, 255, 0.3)"
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 11px sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(card.type || "NONE", w - 72.5, 45)
  ctx.restore()

  // 5. Rectangular Illustration Frame with Central Reactor Core Background
  const frameX = 25
  const frameY = 75
  const frameW = w - 50
  const frameH = 335

  // Draw the reactor background INSIDE the rectangular frame (clipped to the frame)
  ctx.save()
  ctx.beginPath()
  ctx.rect(frameX, frameY, frameW, frameH)
  ctx.clip()

  // Central reactor visual (Beautiful Modern Custom Element Core)
  // Ambient Core Glow behind
  const radGlowFront = ctx.createRadialGradient(cx, cy, 10, cx, cy, 140)
  radGlowFront.addColorStop(0, card.typeColor ? `${card.typeColor}44` : "rgba(6, 182, 212, 0.25)")
  radGlowFront.addColorStop(0.5, card.typeColor ? `${card.typeColor}11` : "rgba(99, 102, 241, 0.05)")
  radGlowFront.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = radGlowFront
  ctx.beginPath()
  ctx.arc(cx, cy, 140, 0, Math.PI * 2)
  ctx.fill()

  // Draw the reactor rings (Matching the card back design)
  // Outer glowing circle
  ctx.strokeStyle = card.typeColor ? `${card.typeColor}b3` : "rgba(6, 182, 212, 0.7)"
  ctx.shadowColor = card.typeColor || "rgba(6, 182, 212, 0.9)"
  ctx.shadowBlur = 10
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, 80, 0, Math.PI * 2)
  ctx.stroke()

  // Concentric rotating rings
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)"
  ctx.shadowColor = card.typeColor || "#22d3ee"
  ctx.shadowBlur = 8
  ctx.lineWidth = 1.5
  ctx.setLineDash([12, 18])
  ctx.beginPath()
  ctx.arc(cx, cy, 98, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Concentric dotted inner ring
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 8
  ctx.lineWidth = 1
  ctx.setLineDash([2, 10])
  ctx.beginPath()
  ctx.arc(cx, cy, 62, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Outer glowing nodes (Quantum Nodes)
  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = card.typeColor || "#22d3ee"
  ctx.shadowBlur = 12
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
    const nx = cx + Math.cos(a) * 80
    const ny = cy + Math.sin(a) * 80
    ctx.beginPath()
    ctx.arc(nx, ny, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Central glowing core point (emitting pure light)
  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 15
  ctx.beginPath()
  ctx.arc(cx, cy, 5, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

  // Draw the character illustration on top of the reactor core
  const imgPath = `/game/quantum-vault/cards/${card.id}.png`

  if (typeof window !== 'undefined' && imgPath) {
    let img = imageCache[imgPath]
    if (!img) {
      img = new Image()
      img.src = imgPath
      img.onload = () => {
        imageCache[imgPath] = img
        if (onImageLoaded) onImageLoaded()
      }
    }

    if (img && img.complete) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(frameX, frameY, frameW, frameH)
      ctx.clip()
      
      // Aspect-ratio-preserving "cover" crop for rectangular frame
      const imgRatio = img.width / img.height
      const frameRatio = frameW / frameH
      let sx = 0, sy = 0, sw = img.width, sh = img.height
      if (imgRatio > frameRatio) {
        sw = img.height * frameRatio
        sx = (img.width - sw) / 2
      } else {
        sh = img.width / frameRatio
        sy = (img.height - sh) / 2
      }
      ctx.drawImage(img, sx, sy, sw, sh, frameX, frameY, frameW, frameH)
      ctx.restore()
    } else {
      ctx.save()
      ctx.beginPath()
      ctx.rect(frameX, frameY, frameW, frameH)
      ctx.clip()
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)"
      ctx.fillRect(frameX, frameY, frameW, frameH)
      ctx.restore()
    }
  } else {
    ctx.save()
    ctx.beginPath()
    ctx.rect(frameX, frameY, frameW, frameH)
    ctx.clip()
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)"
    ctx.fillRect(frameX, frameY, frameW, frameH)
    ctx.restore()
  }

  // Draw a sleek glowing rectangular border matching element color
  ctx.save()
  ctx.strokeStyle = borderColor
  ctx.lineWidth = 3
  ctx.shadowColor = card.typeColor || "#22d3ee"
  ctx.shadowBlur = 8
  ctx.strokeRect(frameX, frameY, frameW, frameH)
  ctx.restore()

  // Premium semi-transparent contrast glass panel behind details area – sharp 90° corners
  const detailPanelX = 25
  const detailPanelY = 415
  const detailPanelW = w - 50
  const detailPanelH = 287

  ctx.save()
  ctx.fillStyle = "rgba(5, 7, 18, 0.65)"
  ctx.fillRect(detailPanelX, detailPanelY, detailPanelW, detailPanelH)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)"
  ctx.lineWidth = 1.5
  ctx.strokeRect(detailPanelX, detailPanelY, detailPanelW, detailPanelH)
  // Clip everything after this point to the panel bounds
  ctx.beginPath()
  ctx.rect(detailPanelX + 1, detailPanelY + 1, detailPanelW - 2, detailPanelH - 2)
  ctx.clip()
  ctx.restore()

  // 6. Subheader / Species info bar
  const cardIndex = CARDS_LIST.findIndex(c => c.id === card.id) + 1
  const setNum = cardIndex.toString().padStart(2, '0')
  ctx.save()
  const infoBarY = 422
  const gradBar = ctx.createLinearGradient(35, 0, w - 35, 0)
  gradBar.addColorStop(0, "rgba(255, 255, 255, 0)")
  gradBar.addColorStop(0.1, "rgba(255, 255, 255, 0.1)")
  gradBar.addColorStop(0.5, "rgba(255, 255, 255, 0.15)")
  gradBar.addColorStop(0.9, "rgba(255, 255, 255, 0.1)")
  gradBar.addColorStop(1, "rgba(255, 255, 255, 0)")
  ctx.fillStyle = gradBar
  ctx.fillRect(35, infoBarY, w - 70, 20)

  ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
  ctx.font = "italic bold 12px sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(`NO. ${setNum}/15 - Quantum Core Element`, w / 2, infoBarY + 10)
  ctx.restore()

  // 7. Attack Details Area
  const attackY = 465
  const costs = card.attackCost ? card.attackCost.split(" ") : []
  const startX = 47  // enough internal padding so circles (r=10) don't touch the panel edge
  const costSpacing = 24

  // Draw costs
  costs.forEach((cost, idx) => {
    const cx = startX + idx * costSpacing
    const cy = attackY
    ctx.save()
    ctx.fillStyle = card.typeColor || "#64748b"
    ctx.beginPath()
    ctx.arc(cx, cy, 10, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)"
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = "#ffffff"
    ctx.font = "12px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("❂", cx, cy)
    ctx.restore()
  })

  // Attack Name
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 20px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.fillText(card.attackName, startX + costs.length * costSpacing + 8, attackY)

  // Attack Damage
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 22px sans-serif"
  ctx.textAlign = "right"
  ctx.fillText(card.attackDmg, w - 40, attackY)

  // Attack Effect
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)"
  ctx.font = "15px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "top"
  wrapText(ctx, card.attackEffect, 45, attackY + 22, w - 90, 20)

  // 8. Flavor / Description Text Separator
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(45, 550)
  ctx.lineTo(w - 45, 550)
  ctx.stroke()

  // Flavor Text
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)"
  ctx.font = "italic 14px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "top"
  wrapText(ctx, card.desc, 45, 562, w - 90, 18)

  // 9. Weakness, Resistance & Set Footer
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(45, 630)
  ctx.lineTo(w - 45, 630)
  ctx.stroke()

  // Weakness Label & Value
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
  ctx.font = "bold 10px sans-serif"
  ctx.textBaseline = "middle"
  ctx.textAlign = "left"
  ctx.fillText("WEAKNESS", 45, 644)
  ctx.fillStyle = "#ffffff"
  ctx.font = "12px sans-serif"
  ctx.fillText(card.weakness || "None", 45, 658)

  // Resistance Label & Value
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
  ctx.font = "bold 10px sans-serif"
  ctx.fillText("RESISTANCE", 180, 644)
  ctx.fillStyle = "#ffffff"
  ctx.font = "12px sans-serif"
  ctx.fillText(card.resistance || "None", 180, 658)

  // Set & Rarity Shape
  ctx.textAlign = "right"
  ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
  ctx.font = "bold 12px monospace"
  ctx.fillText(`CF-${setNum}/15`, w - 55, 644)

  // Rarity Symbol Shape
  const rx = w - 40
  const ry = 644
  ctx.save()
  if (card.rarity === 'COMMON') {
    ctx.fillStyle = "#94a3b8" // slate-400
    ctx.beginPath()
    ctx.arc(rx, ry, 5, 0, Math.PI * 2)
    ctx.fill()
  } else if (card.rarity === 'RARE') {
    ctx.fillStyle = "#38bdf8" // sky-400
    ctx.beginPath()
    ctx.moveTo(rx, ry - 6)
    ctx.lineTo(rx + 6, ry)
    ctx.lineTo(rx, ry + 6)
    ctx.lineTo(rx - 6, ry)
    ctx.closePath()
    ctx.fill()
  } else if (card.rarity === 'EPIC') {
    ctx.fillStyle = "#c084fc" // purple-400
    ctx.strokeStyle = "#c084fc"
    drawStar(ctx, rx, ry, 5, 7, 3.5)
  } else if (card.rarity === 'LEGENDARY') {
    ctx.fillStyle = "#fbbf24" // amber-400
    ctx.strokeStyle = "#fbbf24"
    drawStar(ctx, rx, ry, 5, 8, 4)
  } else if (card.rarity === 'MYTHIC') {
    ctx.fillStyle = "#f43f5e" // rose-500
    ctx.strokeStyle = "#f43f5e"
    drawSparkle(ctx, rx, ry, 7)
  }
  ctx.restore()

  // Illustrator & Copyright
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)"
  ctx.font = "10px sans-serif"
  ctx.textAlign = "right"
  ctx.fillText("Illus. Cuanflix", w - 40, 688)

  ctx.textAlign = "left"
  ctx.fillText("©2026 Cuanflix Inc. All rights reserved.", 45, 688)
}
// 3D Card Inspector Component
const QuantumCardInspect3D = React.memo(({ card }: { card: CardDef }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  const isDragging = useRef(false)
  const previousMousePosition = useRef({ x: 0, y: 0 })
  const targetRotation = useRef({ x: 0, y: 0.3 })
  const currentRotation = useRef({ x: 0, y: 0.3 })
  const mousePosition = useRef({ x: 0, y: 0 })

  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const cardMeshRef = useRef<THREE.Mesh | null>(null)
  const frontMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const frontTextureRef = useRef<THREE.CanvasTexture | null>(null)
  const backTextureRef = useRef<THREE.CanvasTexture | null>(null)
  const directionalLightRef = useRef<THREE.DirectionalLight | null>(null)

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true
    previousMousePosition.current = {
      x: e.clientX,
      y: e.clientY
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    const bounds = e.currentTarget.getBoundingClientRect()
    const lx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1
    const ly = -((e.clientY - bounds.top) / bounds.height) * 2 + 1
    mousePosition.current = { x: lx, y: ly }

    if (!isDragging.current) return

    const deltaX = e.clientX - previousMousePosition.current.x
    const deltaY = e.clientY - previousMousePosition.current.y

    targetRotation.current.y += deltaX * 0.008
    targetRotation.current.x += deltaY * 0.008
    targetRotation.current.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotation.current.x))

    previousMousePosition.current = {
      x: e.clientX,
      y: e.clientY
    }
  }

  const handleMouseUp = () => {
    isDragging.current = false
  }

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return

    const width = 320
    const height = 440
    
    const scene = new THREE.Scene()
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
    camera.position.z = 5.2
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    })
    renderer.setPixelRatio(window.devicePixelRatio || 1)
    renderer.setSize(width, height)
    rendererRef.current = renderer

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45)
    scene.add(ambientLight)

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 1.5)
    directionalLight1.position.set(2, 3, 5)
    scene.add(directionalLight1)
    directionalLightRef.current = directionalLight1

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.35)
    directionalLight2.position.set(-2, -3, 2)
    scene.add(directionalLight2)

    const fCanvas = document.createElement("canvas")
    fCanvas.width = 512
    fCanvas.height = 728
    
    const redraw = () => {
      drawCardFrontCanvas(fCanvas, card, () => {
        drawCardFrontCanvas(fCanvas, card)
        if (frontTextureRef.current) frontTextureRef.current.needsUpdate = true
      })
      if (frontTextureRef.current) frontTextureRef.current.needsUpdate = true
    }
    redraw()

    const bCanvas = document.createElement("canvas")
    bCanvas.width = 512
    bCanvas.height = 728
    
    const redrawBack = () => {
      drawCardBackCanvas(bCanvas, () => {
        drawCardBackCanvas(bCanvas)
        if (backTextureRef.current) backTextureRef.current.needsUpdate = true
      })
      if (backTextureRef.current) backTextureRef.current.needsUpdate = true
    }
    redrawBack()

    const frontTex = new THREE.CanvasTexture(fCanvas)
    frontTex.colorSpace = THREE.SRGBColorSpace
    frontTextureRef.current = frontTex

    const backTex = new THREE.CanvasTexture(bCanvas)
    backTex.colorSpace = THREE.SRGBColorSpace
    backTextureRef.current = backTex

    const geometry = new THREE.BoxGeometry(2.4, 3.4, 0.08)
    
    const sideMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.8,
      roughness: 0.2,
    })

    const backMaterial = new THREE.MeshStandardMaterial({
      map: backTex,
      roughness: 0.35,
      metalness: 0.1,
    })

    let rarityRoughness = 0.35;
    let rarityMetalness = 0.1;
    if (card.rarity === 'COMMON') {
      rarityRoughness = 0.55;
      rarityMetalness = 0.1;
    } else if (card.rarity === 'RARE') {
      rarityRoughness = 0.45;
      rarityMetalness = 0.3;
    } else if (card.rarity === 'EPIC') {
      rarityRoughness = 0.35;
      rarityMetalness = 0.5;
    } else if (card.rarity === 'LEGENDARY') {
      rarityRoughness = 0.25;
      rarityMetalness = 0.7;
    } else if (card.rarity === 'MYTHIC') {
      rarityRoughness = 0.15;
      rarityMetalness = 0.95;
    }

    const frontMaterial = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: rarityRoughness,
      metalness: rarityMetalness,
    })
    frontMaterialRef.current = frontMaterial

    const materials = [
      sideMaterial,
      sideMaterial,
      sideMaterial,
      sideMaterial,
      frontMaterial,
      backMaterial,
    ]

    const cardMesh = new THREE.Mesh(geometry, materials)
    scene.add(cardMesh)
    cardMeshRef.current = cardMesh

    let animationFrameId: number
    let time = 0.0

    const animate = () => {
      time += 0.015
      
      // Standard material doesn't need uniform updates

      if (directionalLightRef.current) {
        directionalLightRef.current.position.set(
          mousePosition.current.x * 6.0,
          mousePosition.current.y * 6.0,
          4.0
        )
      }

      if (cardMeshRef.current) {
        currentRotation.current.x += (targetRotation.current.x - currentRotation.current.x) * 0.1
        currentRotation.current.y += (targetRotation.current.y - currentRotation.current.y) * 0.1
        
        cardMeshRef.current.rotation.x = currentRotation.current.x
        cardMeshRef.current.rotation.y = currentRotation.current.y
      }

      renderer.render(scene, camera)
      animationFrameId = requestAnimationFrame(animate)
    }

    animate()

    // Setup programmatic Zoom & Swipe Rotate events on the container wrapper
    const container = containerRef.current
    
    // 1. Wheel listener (desktop zoom)
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (cameraRef.current) {
        cameraRef.current.position.z += e.deltaY * 0.005
        cameraRef.current.position.z = Math.max(3.0, Math.min(7.5, cameraRef.current.position.z))
      }
    }

    // 2. Touch listeners (mobile swipe rotate & pinch zoom)
    let initialTouchDist = -1
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging.current = true
        previousMousePosition.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        }
      } else if (e.touches.length === 2) {
        isDragging.current = false // pause rotation during pinch zoom
        initialTouchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        )
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && isDragging.current) {
        e.preventDefault() // block page scroll
        const deltaX = e.touches[0].clientX - previousMousePosition.current.x
        const deltaY = e.touches[0].clientY - previousMousePosition.current.y

        targetRotation.current.y += deltaX * 0.008
        targetRotation.current.x += deltaY * 0.008
        targetRotation.current.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotation.current.x))

        previousMousePosition.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        }
      } else if (e.touches.length === 2 && initialTouchDist > 0 && cameraRef.current) {
        e.preventDefault() // block mobile zoom page
        const currentDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        )
        const diff = currentDist - initialTouchDist
        cameraRef.current.position.z -= diff * 0.015
        cameraRef.current.position.z = Math.max(3.0, Math.min(7.5, cameraRef.current.position.z))
        initialTouchDist = currentDist
      }
    }

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        isDragging.current = false
        initialTouchDist = -1
      } else if (e.touches.length === 1) {
        isDragging.current = true
        previousMousePosition.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        }
        initialTouchDist = -1
      }
    }

    if (container) {
      container.addEventListener("wheel", handleWheel, { passive: false })
      container.addEventListener("touchstart", handleTouchStart, { passive: false })
      container.addEventListener("touchmove", handleTouchMove, { passive: false })
      container.addEventListener("touchend", handleTouchEnd, { passive: false })
    }

    const handleGlobalMouseUp = () => {
      isDragging.current = false
    }
    window.addEventListener("mouseup", handleGlobalMouseUp)
    window.addEventListener("touchend", handleGlobalMouseUp)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener("mouseup", handleGlobalMouseUp)
      window.removeEventListener("touchend", handleGlobalMouseUp)
      if (container) {
        container.removeEventListener("wheel", handleWheel)
        container.removeEventListener("touchstart", handleTouchStart)
        container.removeEventListener("touchmove", handleTouchMove)
        container.removeEventListener("touchend", handleTouchEnd)
      }
      renderer.dispose()
      geometry.dispose()
      sideMaterial.dispose()
      backMaterial.dispose()
      frontMaterial.dispose()
      frontTex.dispose()
      backTex.dispose()
    }
  }, [card])

  return (
    <div 
      ref={containerRef}
      className="card-3d-wrapper flex items-center justify-center"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{
        width: '320px',
        height: '440px',
        perspective: '1000px',
        touchAction: 'none'
      }}
    >
      <canvas 
        ref={canvasRef} 
        style={{
          width: '320px',
          height: '440px',
          display: 'block',
          cursor: 'grab',
          touchAction: 'none'
        }}
      />
    </div>
  )
})
QuantumCardInspect3D.displayName = "QuantumCardInspect3D"


const CardCanvas = React.memo(({ card, className, width = 512, height = 728 }: { card: CardDef; className?: string; width?: number; height?: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const redraw = () => {
      drawCardFrontCanvas(canvas, card, () => {
        drawCardFrontCanvas(canvas, card)
      })
    }
    redraw()
  }, [card])

  return (
    <canvas 
      ref={canvasRef}
      width={width}
      height={height}
      className={cn("quantum-card-canvas", className)}
    />
  )
})
CardCanvas.displayName = "CardCanvas"


const CardBackCanvas = React.memo(({ className, width = 512, height = 728 }: { className?: string; width?: number; height?: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawCardBackCanvas(canvas, () => {
      drawCardBackCanvas(canvas)
    })
  }, [])

  return (
    <canvas 
      ref={canvasRef}
      width={width}
      height={height}
      className={cn("quantum-card-canvas", className)}
    />
  )
})
CardBackCanvas.displayName = "CardBackCanvas"


const CollectionCard = React.memo(({ card, qty, onClick }: { card: CardDef; qty: number; onClick: () => void }) => {
  const owned = qty >= 1
  const cardRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!owned) return
    const cardEl = cardRef.current
    if (!cardEl) return
    const bounds = cardEl.getBoundingClientRect()
    const x = e.clientX - bounds.left
    const y = e.clientY - bounds.top
    const px = (x / bounds.width) * 100
    const py = (y / bounds.height) * 100

    cardEl.style.setProperty("--mx", `${px}%`)
    cardEl.style.setProperty("--my", `${py}%`)

    // Subtle 3D tilt on hover
    const tiltX = (py - 50) / 4.5
    const tiltY = -(px - 50) / 4.5
    cardEl.style.setProperty("--rx", `${tiltX}deg`)
    cardEl.style.setProperty("--ry", `${tiltY}deg`)
  }

  const handleMouseLeave = () => {
    if (!owned) return
    const cardEl = cardRef.current
    if (!cardEl) return
    cardEl.style.setProperty("--mx", `50%`)
    cardEl.style.setProperty("--my", `50%`)
    cardEl.style.setProperty("--rx", `0deg`)
    cardEl.style.setProperty("--ry", `0deg`)
  }

  // Generate dynamic gradient for holographic shimmer
  const getHoloStyle = (rarity: string) => {
    switch (rarity) {
      case 'COMMON':
        return {
          background: `radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.22) 0%, transparent 60%)`,
          mixBlendMode: 'color-dodge' as const,
        }
      case 'RARE':
        return {
          background: `
            radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(6, 182, 212, 0.45) 0%, rgba(37, 99, 235, 0.2) 40%, transparent 70%),
            linear-gradient(135deg, transparent 30%, rgba(6, 182, 212, 0.3) var(--mx, 50%), transparent 70%)
          `,
          mixBlendMode: 'color-dodge' as const,
        }
      case 'EPIC':
        return {
          background: `
            radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(168, 85, 247, 0.5) 0%, rgba(16, 185, 129, 0.3) 50%, transparent 80%),
            linear-gradient(45deg, transparent 20%, rgba(168, 85, 247, 0.35) var(--mx, 50%), rgba(16, 185, 129, 0.35) calc(var(--mx, 50%) + 15%), transparent 80%)
          `,
          mixBlendMode: 'color-dodge' as const,
        }
      case 'LEGENDARY':
        return {
          background: `
            radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(253, 224, 71, 0.6) 0%, rgba(217, 119, 6, 0.3) 40%, transparent 80%),
            linear-gradient(100deg, rgba(251, 191, 36, 0.3) var(--mx, 50%), rgba(245, 158, 11, 0.3) calc(var(--mx, 50%) + 10%), transparent calc(var(--mx, 50%) + 20%))
          `,
          mixBlendMode: 'color-dodge' as const,
        }
      case 'MYTHIC':
        return {
          background: `
            radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(255, 0, 128, 0.5) 0%, rgba(0, 255, 255, 0.4) 33%, rgba(255, 255, 0, 0.3) 66%, transparent 100%),
            linear-gradient(135deg, rgba(255, 0, 0, 0.2) 0%, rgba(255, 255, 0, 0.2) 20%, rgba(0, 255, 0, 0.2) 40%, rgba(0, 255, 255, 0.2) 60%, rgba(0, 0, 255, 0.2) 80%, rgba(255, 0, 255, 0.2) 100%)
          `,
          mixBlendMode: 'color-dodge' as const,
        }
      default:
        return {}
    }
  }

  const holoStyle = getHoloStyle(card.rarity)

  return (
    <div 
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "quantum-collection-card relative rounded-lg overflow-hidden transition-transform transition-shadow duration-300 aspect-[0.703] cursor-pointer shadow-md group hover:-translate-y-2 hover:shadow-2xl flex flex-col select-none border bg-slate-950",
        owned ? card.borderColor : "border-neutral-800"
      )}
      style={{
        transform: 'perspective(1000px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) scale3d(1, 1, 1)',
        transition: 'transform 0.15s ease-out, box-shadow 0.3s ease, border-color 0.3s ease',
      }}
    >
      {owned ? (
        <CardCanvas 
          card={card}
          className="w-full h-full block"
        />
      ) : (
        <CardBackCanvas 
          className="w-full h-full block opacity-75 grayscale brightness-[0.7]"
        />
      )}
      {/* Quantity badge overlay */}
      {owned && (
        <span className="absolute top-3.5 right-3.5 px-2 py-0.5 bg-slate-950/80 rounded text-[10px] font-black text-white border border-white/5 font-mono z-10 font-sans">
          x{qty}
        </span>
      )}
      {/* Lock icon overlay if not owned */}
      {!owned && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 z-10 pointer-events-none">
          <div className="p-3 rounded-full bg-black/60 border border-neutral-700/50 text-slate-500 shadow-md">
            <Lock className="w-5 h-5 text-slate-400" />
          </div>
          <span className="text-[9px] font-black font-mono text-slate-450 mt-2 bg-black/60 px-2 py-0.5 rounded border border-neutral-700/50 tracking-wider">LOCKED</span>
        </div>
      )}
      {/* Holographic foil overlay */}
      {owned && (
        <div 
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20"
          style={holoStyle}
        />
      )}
    </div>
  )
})
CollectionCard.displayName = "CollectionCard"


const getHUDStyles = (rarity: string) => {
  switch (rarity) {
    case 'COMMON':
      return {
        text: 'text-slate-400',
        border: 'border-white/50/25',
        borderHover: 'hover:border-slate-400/50',
        borderFocus: 'border-white/50',
        bg: 'bg-slate-900',
        glow: 'rgba(148, 163, 184, 0.4)',
        glowClass: 'shadow-[0_0_15px_rgba(148,163,184,0.15)] shadow-slate-500/20',
        gridLine: 'rgba(148, 163, 184, 0.08)',
        radarCircle: 'border-white/50/10',
        radarCircleDashed: 'border-white/50/15',
        scanline: 'bg-slate-400/35 shadow-[0_0_10px_rgba(148,163,184,0.8)]',
        color: '#94a3b8',
        pulse: 'bg-slate-400',
      }
    case 'RARE':
      return {
        text: 'text-cyan-400',
        border: 'border-cyan-500/25',
        borderHover: 'hover:border-cyan-400/50',
        borderFocus: 'border-cyan-500',
        bg: 'bg-cyan-950/40',
        glow: 'rgba(6, 182, 212, 0.4)',
        glowClass: 'shadow-[0_0_15px_rgba(6,182,212,0.15)] shadow-cyan-500/20',
        gridLine: 'rgba(6, 182, 212, 0.08)',
        radarCircle: 'border-cyan-500/10',
        radarCircleDashed: 'border-cyan-500/15',
        scanline: 'bg-cyan-400/35 shadow-[0_0_10px_rgba(6,182,212,0.8)]',
        color: '#06b6d4',
        pulse: 'bg-cyan-400',
      }
    case 'EPIC':
      return {
        text: 'text-purple-400',
        border: 'border-purple-500/25',
        borderHover: 'hover:border-purple-400/50',
        borderFocus: 'border-purple-500',
        bg: 'bg-purple-950/40',
        glow: 'rgba(168, 85, 247, 0.4)',
        glowClass: 'shadow-[0_0_15px_rgba(168,85,247,0.15)] shadow-purple-500/20',
        gridLine: 'rgba(168, 85, 247, 0.08)',
        radarCircle: 'border-purple-500/10',
        radarCircleDashed: 'border-purple-500/15',
        scanline: 'bg-purple-400/35 shadow-[0_0_10px_rgba(168,85,247,0.8)]',
        color: '#a855f7',
        pulse: 'bg-purple-400',
      }
    case 'LEGENDARY':
      return {
        text: 'text-yellow-400',
        border: 'border-yellow-500/25',
        borderHover: 'hover:border-yellow-400/50',
        borderFocus: 'border-yellow-500',
        bg: 'bg-yellow-950/40',
        glow: 'rgba(234, 179, 8, 0.4)',
        glowClass: 'shadow-[0_0_15px_rgba(234,179,8,0.2)] shadow-yellow-500/20',
        gridLine: 'rgba(234, 179, 8, 0.08)',
        radarCircle: 'border-yellow-500/10',
        radarCircleDashed: 'border-yellow-500/15',
        scanline: 'bg-yellow-400/35 shadow-[0_0_10px_rgba(234,179,8,0.8)]',
        color: '#eab308',
        pulse: 'bg-yellow-400',
      }
    case 'MYTHIC':
      return {
        text: 'text-fuchsia-400',
        border: 'border-fuchsia-500/25',
        borderHover: 'hover:border-fuchsia-400/50',
        borderFocus: 'border-fuchsia-500',
        bg: 'bg-fuchsia-950/40',
        glow: 'rgba(217, 70, 239, 0.4)',
        glowClass: 'shadow-[0_0_15px_rgba(217,70,239,0.25)] shadow-fuchsia-500/20',
        gridLine: 'rgba(217, 70, 239, 0.08)',
        radarCircle: 'border-fuchsia-500/10',
        radarCircleDashed: 'border-fuchsia-500/15',
        scanline: 'bg-fuchsia-400/35 shadow-[0_0_10px_rgba(217,70,239,0.8)]',
        color: '#d946ef',
        pulse: 'bg-fuchsia-500',
      }
    default:
      return {
        text: 'text-neutral-400',
        border: 'border-neutral-800',
        borderHover: 'hover:border-neutral-700',
        borderFocus: 'border-neutral-600',
        bg: 'bg-neutral-900/40',
        glow: 'rgba(255,255,255,0.1)',
        glowClass: '',
        gridLine: 'rgba(255,255,255,0.02)',
        radarCircle: 'border-neutral-800/10',
        radarCircleDashed: 'border-neutral-800/15',
        scanline: 'bg-neutral-400/35',
        color: '#ffffff',
        pulse: 'bg-neutral-400',
      }
  }
}


export default function CollectionPage() {
  const [loading, setLoading] = useState(true)
  const [collection, setCollection] = useState<Record<string, number>>({})
  const [userStatus, setUserStatus] = useState<any>(null)
  const router = useRouter()

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/user/game/status")
      const data = await res.json()
      if (res.ok && data.status) {
        setUserStatus(data.status)
        setCollection(data.status.cards || {})
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
  }, [])

  const albumProgressCount = CARDS_LIST.slice(0, 14).filter(c => (collection[c.id] || 0) >= 1).length
  const albumPercentage = Math.round((albumProgressCount / 14) * 100)

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 animate-spin text-[#10b981] mb-2" />
        <span className="text-xs text-neutral-500 font-bold uppercase tracking-wider font-mono">Loading Collection Vault...</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-200 px-1 py-3 sm:px-3 sm:py-5 md:px-6 md:py-8 font-sans relative overflow-hidden">

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Navigation & Header Card */}
        <div className="bg-transparent p-1 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-4 mb-4 sm:mb-6">
          <div className="space-y-1">
            <Link 
              href="/dashboard/game/quantum-vault"
              className="inline-flex items-center gap-2 text-xs font-bold text-neutral-500 hover:text-[#10b981] transition-colors mb-1 group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Kembali ke Gacha Vault</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-black text-slate-100 tracking-tight flex items-center gap-2.5">
              <Layers className="w-8 h-8 text-[#10b981]" />
              <span>Quantum Vault Collection</span>
            </h1>
            <p className="text-xs text-neutral-500">Daftar lengkap artefak elemen fantasi Anda. Klik kartu untuk inspeksi 3D atau mendaur ulang duplikat.</p>
          </div>

          {/* Stats Bar */}
          <div className="flex flex-wrap gap-4 items-center bg-black/25 border border-white/5 rounded-lg p-4 self-start md:self-auto">
            <div className="flex flex-col border-r border-white/5 pr-4">
              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider font-mono">Quantum Score</span>
              <span className="text-lg font-black text-[#10b981] font-mono">{userStatus?.quantumScore || 0}</span>
            </div>
            <div className="flex flex-col border-r border-white/5 pr-4">
              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider font-mono">Pecahan Shard</span>
              <span className="text-lg font-black text-indigo-500 font-mono flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                {userStatus?.quantumFragments || 0}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider font-mono">Progress Album</span>
              <span className="text-xs font-black text-slate-200 font-mono">{albumProgressCount} / 14 Elemen ({albumPercentage}%)</span>
            </div>
          </div>
        </div>

        {/* Album Progress Banner */}
        <div className="bg-slate-900 border border-white/5 rounded-t-md rounded-b-none md:rounded-md p-3.5 sm:p-4 md:p-4 mb-1.5 sm:mb-6 flex flex-col md:flex-row justify-between items-center gap-4 sm:gap-4 shadow-sm">
          <div className="flex items-center gap-4 text-left w-full md:w-auto">
            <div className="w-12 h-12 rounded-lg bg-emerald-500/100/100/100/100/100/10 border border-emerald-500/20 flex items-center justify-center text-[#10b981] shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Penukaran Album Quantum Vault</h3>
              <p className="text-xs text-neutral-500 mt-0.5">Kumpulkan ke-14 elemen album (Common &rarr; Legendary) untuk menukarkannya dengan **$15.00 Saldo + 30 Hari VIP Pass**!</p>
            </div>
          </div>
          <div className="w-full md:w-80 flex flex-col items-end gap-2">
            <div className="w-full bg-slate-700 h-2.5 rounded-full overflow-hidden border border-white/5">
              <div 
                className="h-full bg-gradient-to-r from-[#10b981] to-[#00e5ff] rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                style={{ width: `${albumPercentage}%` }}
              />
            </div>
            <span className="text-[10px] font-bold font-mono text-neutral-400 uppercase">Progres Vault Lengkap: {albumPercentage}%</span>
          </div>
        </div>

        {/* Cards Grid Grouped by Rarity */}
        <div className="flex flex-col gap-1.5 md:gap-6 sm:space-y-8">
          {(['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'] as const).map((rarity) => {
            const cards = CARDS_LIST.filter(c => c.rarity === rarity)
            if (cards.length === 0) return null

            const isMythicOwned = (collection['card_quantum_singularity'] || 0) >= 1
            const isMythicDisguised = rarity === 'MYTHIC' && !isMythicOwned

            const info = {
              COMMON: { chapter: "CHAPTER I", title: "COMMON CORES", desc: "Energi dasar penopang makrokosmos. Sederhana, kokoh, dan tangguh.", textClass: "text-slate-500", borderClass: "border-t-slate-400", dotClass: "bg-slate-400 text-slate-400/40" },
              RARE: { chapter: "CHAPTER II", title: "ELEMENTAL MATRICES", desc: "Formasi kristal bertekanan tinggi yang memancarkan getaran ionik aktif.", textClass: "text-cyan-500", borderClass: "border-t-cyan-500", dotClass: "bg-cyan-500 text-cyan-500/40" },
              EPIC: { chapter: "CHAPTER III", title: "MYSTICAL NEXUSES", desc: "Titik temu aliran sihir purba yang memiliki kekuatan restorasi dan manipulasi pertahanan.", textClass: "text-purple-500", borderClass: "border-t-purple-500", dotClass: "bg-purple-500 text-purple-500/40" },
              LEGENDARY: { chapter: "CHAPTER IV", title: "COSMIC PROTOCOLS", desc: "Mahkota konstelasi bintang yang tersusun dari debu nebula dan materi gelap.", textClass: "text-amber-500", borderClass: "border-t-amber-500", dotClass: "bg-amber-500/100/100/100/100/100/100 text-amber-500/40" },
              MYTHIC: { 
                chapter: "CHAPTER V", 
                title: isMythicDisguised ? "CLASSIFIED PROTOCOL" : "QUANTUM SINGULARITIES", 
                desc: isMythicDisguised ? "Artefak tingkat akhir terenkripsi. Dapatkan kartu Mythic ini untuk membuka datanya." : "Ledakan energi Genesis pertama penciptaan alam semesta yang memanipulasi hukum realitas.", 
                textClass: "text-rose-500", 
                borderClass: "border-t-rose-500", 
                dotClass: "bg-rose-500 text-rose-500/40" 
              }
            }[rarity]

            const roundedClass = rarity === 'MYTHIC' ? 'rounded-t-none rounded-b-md md:rounded-md' : 'rounded-none md:rounded-md'
            return (
              <div 
                key={rarity} 
                className={cn(
                  "bg-slate-900 border border-white/5 p-2 sm:p-4.5 md:p-4.5 shadow-sm border-t-4 space-y-2.5 sm:space-y-3.5 md:space-y-4.5",
                  roundedClass,
                  info.borderClass
                )}
              >
                {/* Rarity Group Header (Sub Bab) */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className={cn(
                      "w-2.5 h-5 rounded-full shadow-[0_0_8px_currentColor]",
                      info.dotClass
                    )} />
                    <div>
                      <span className="text-[10px] font-black font-mono tracking-widest text-neutral-400 block">{info.chapter}</span>
                      <h2 className={cn("text-base font-black tracking-wide uppercase font-mono mt-0.5", info.textClass)}>
                        {info.title}
                      </h2>
                    </div>
                  </div>
                  <p className="text-xs text-neutral-500 max-w-md md:text-right">{info.desc}</p>
                </div>

                {/* Grid layout (exactly 2 cards per row on all screen sizes, max-w-[56rem] for optimal desktop spacing) */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3.5 md:gap-4 max-w-[56rem] mx-auto">
                  {cards.map((card) => {
                    const qty = collection[card.id] || 0
                    return (
                      <CollectionCard 
                        key={card.id}
                        card={card}
                        qty={qty}
                        onClick={() => {
                          router.push(`/dashboard/game/quantum-vault/collection/${card.id}`)
                          GameAudio.playClick()
                        }}
                      />
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

      </div>

    </div>
  )
}
