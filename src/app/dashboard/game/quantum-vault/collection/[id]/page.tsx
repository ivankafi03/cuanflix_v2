"use client"

import React, { useEffect, useState, useRef } from "react"
import * as THREE from "three"
import { ArrowLeft, Sparkles, Eye, RefreshCw, Loader2, Info, Lock, X } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import toast from "react-hot-toast"
import { cn } from "@/lib/utils"
import { GameAudio } from "../../../_shared/GameAudio"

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
  { id: 'card_amethyst_matrix', name: 'Gravity Orb', rarity: 'RARE', color: 'from-fuchsia-800 to-purple-950', glowColor: 'rgba(217, 70, 239, 0.45)', borderColor: 'border-fuchsia-500/60', textClass: 'text-fuchsia-400', desc: 'Bola energi fuchsia pekat hasil kompresi gravitasi lokal. Tarikan gravitasinya mampu memelintir lintasan proyektil dan membengkokkan dimensi ruang di sekitar pemegangnya.', hp: 140, type: 'GRAVITY', typeColor: '#d946ef', attackCost: '❂ ❂ ❂', attackName: 'Singularity Pull', attackDmg: '60', attackEffect: 'Menarik musuh dan melumpuhkan efek skill pasif.', weakness: 'COSMIC x2', resistance: 'None' },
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

const imageCache: Record<string, HTMLImageElement> = {}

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

  const gradient = ctx.createLinearGradient(0, 0, w, h)
  gradient.addColorStop(0, "#04040c")
  gradient.addColorStop(0.5, "#0b0c1e")
  gradient.addColorStop(1, "#020308")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = "rgba(255, 255, 255, 0.45)"
  for (let i = 0; i < 45; i++) {
    const starX = (Math.sin(i * 987.654) * 0.5 + 0.5) * w
    const starY = (Math.cos(i * 123.456) * 0.5 + 0.5) * h
    const starR = (Math.sin(i * 456.789) * 0.5 + 0.5) * 1.5 + 0.5
    ctx.beginPath()
    ctx.arc(starX, starY, starR, 0, Math.PI * 2)
    ctx.fill()
  }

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

  ctx.save()
  ctx.strokeStyle = "rgba(6, 182, 212, 0.25)"
  ctx.shadowColor = "rgba(6, 182, 212, 0.8)"
  ctx.shadowBlur = 8
  ctx.lineWidth = 2

  ctx.beginPath()
  ctx.moveTo(25, 60)
  ctx.lineTo(60, 25)
  ctx.lineTo(120, 25)
  ctx.stroke()
  
  ctx.fillStyle = "#22d3ee"
  ctx.beginPath()
  ctx.arc(120, 25, 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(w - 25, h - 60)
  ctx.lineTo(w - 60, h - 25)
  ctx.lineTo(w - 120, h - 25)
  ctx.stroke()
  
  ctx.beginPath()
  ctx.arc(w - 120, h - 25, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  const cx = w / 2
  const cy = h / 2 - 30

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

  ctx.strokeStyle = "rgba(6, 182, 212, 0.6)"
  ctx.shadowColor = "rgba(6, 182, 212, 0.9)"
  ctx.shadowBlur = 10
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, 75, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = "rgba(99, 102, 241, 0.4)"
  ctx.shadowColor = "rgba(99, 102, 241, 0.6)"
  ctx.shadowBlur = 6
  ctx.lineWidth = 1.5
  ctx.setLineDash([12, 18])
  ctx.beginPath()
  ctx.arc(0, 0, 58, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 8
  ctx.lineWidth = 1
  ctx.setLineDash([2, 10])
  ctx.beginPath()
  ctx.arc(0, 0, 42, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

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

  ctx.shadowBlur = 15
  ctx.shadowColor = "#ffffff"
  ctx.strokeStyle = "#ffffff"
  ctx.lineWidth = 3.5
  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  ctx.beginPath()
  ctx.arc(-8, 0, 16, Math.PI * 0.35, Math.PI * 1.65)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(8, -16)
  ctx.lineTo(8, 16)
  ctx.moveTo(8, -16)
  ctx.lineTo(22, -16)
  ctx.moveTo(8, -2)
  ctx.lineTo(19, -2)
  ctx.stroke()

  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 20
  ctx.beginPath()
  ctx.arc(0, 0, 6, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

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

  ctx.fillStyle = "rgba(6, 182, 212, 0.15)"
  ctx.fillRect(w / 2 - 45, h - 85, 90, 6)
  
  ctx.fillStyle = "#22d3ee"
  ctx.shadowColor = "#22d3ee"
  ctx.shadowBlur = 6
  ctx.fillRect(w / 2 - 45, h - 85, 40, 6)
}

function drawCardFrontCanvas(canvas: HTMLCanvasElement, card: CardDef, onImageLoaded?: () => void) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height

  ctx.clearRect(0, 0, w, h)

  let borderColor = "#475569"
  
  if (card.id === 'card_bronze_core') { borderColor = "#b45309"; }
  else if (card.id === 'card_silver_core') { borderColor = "#0284c7"; }
  else if (card.id === 'card_gold_core') { borderColor = "#ea580c"; }
  else if (card.id === 'card_titanium_core') { borderColor = "#0d9488"; }
  else if (card.id === 'card_carbon_core') { borderColor = "#57534e"; }
  else if (card.id === 'card_platinum_core') { borderColor = "#059669"; }
  else if (card.id === 'card_sapphire_matrix') { borderColor = "#06b6d4"; }
  else if (card.id === 'card_ruby_matrix') { borderColor = "#f43f5e"; }
  else if (card.id === 'card_topaz_matrix') { borderColor = "#eab308"; }
  else if (card.id === 'card_amethyst_matrix') { borderColor = "#d946ef"; }
  else if (card.id === 'card_emerald_nexus') { borderColor = "#10b981"; }
  else if (card.id === 'card_diamond_nexus') { borderColor = "#facc15"; }
  else if (card.id === 'card_obsidian_nexus') { borderColor = "#a855f7"; }
  else if (card.id === 'card_crown_protocol') { borderColor = "#facc15"; }
  else if (card.id === 'card_quantum_singularity') { borderColor = "#d946ef"; }

  const gradient = ctx.createLinearGradient(0, 0, w, h)
  gradient.addColorStop(0, "#04040c")
  gradient.addColorStop(0.5, "#0b0c1e")
  gradient.addColorStop(1, "#020308")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = "rgba(255, 255, 255, 0.45)"
  for (let i = 0; i < 45; i++) {
    const starX = (Math.sin(i * 987.654) * 0.5 + 0.5) * w
    const starY = (Math.cos(i * 123.456) * 0.5 + 0.5) * h
    const starR = (Math.sin(i * 456.789) * 0.5 + 0.5) * 1.5 + 0.5
    ctx.beginPath()
    ctx.arc(starX, starY, starR, 0, Math.PI * 2)
    ctx.fill()
  }

  const cx = w / 2
  const cy = 240

  ctx.save()
  ctx.strokeStyle = card.typeColor ? `${card.typeColor}55` : "rgba(6, 182, 212, 0.35)"
  ctx.shadowColor = card.typeColor || "#22d3ee"
  ctx.shadowBlur = 8
  ctx.lineWidth = 2

  ctx.beginPath()
  ctx.moveTo(25, 60)
  ctx.lineTo(60, 25)
  ctx.lineTo(120, 25)
  ctx.stroke()
  
  ctx.fillStyle = card.typeColor || "#22d3ee"
  ctx.beginPath()
  ctx.arc(120, 25, 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(w - 25, h - 60)
  ctx.lineTo(w - 60, h - 25)
  ctx.lineTo(w - 120, h - 25)
  ctx.stroke()
  
  ctx.beginPath()
  ctx.arc(w - 120, h - 25, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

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

  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 28px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.fillText(card.name, 35, 45)

  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 22px sans-serif"
  ctx.textAlign = "right"
  ctx.fillText(`${card.hp} HP`, w - 120, 45)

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

  const frameX = 25
  const frameY = 75
  const frameW = w - 50
  const frameH = 335

  ctx.save()
  ctx.beginPath()
  ctx.rect(frameX, frameY, frameW, frameH)
  ctx.clip()

  const radGlowFront = ctx.createRadialGradient(cx, cy, 10, cx, cy, 140)
  radGlowFront.addColorStop(0, card.typeColor ? `${card.typeColor}44` : "rgba(6, 182, 212, 0.25)")
  radGlowFront.addColorStop(0.5, card.typeColor ? `${card.typeColor}11` : "rgba(99, 102, 241, 0.05)")
  radGlowFront.addColorStop(1, "rgba(0, 0, 0, 0)")
  ctx.fillStyle = radGlowFront
  ctx.beginPath()
  ctx.arc(cx, cy, 140, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = card.typeColor ? `${card.typeColor}b3` : "rgba(6, 182, 212, 0.7)"
  ctx.shadowColor = card.typeColor || "rgba(6, 182, 212, 0.9)"
  ctx.shadowBlur = 10
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, 80, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)"
  ctx.shadowColor = card.typeColor || "#22d3ee"
  ctx.shadowBlur = 8
  ctx.lineWidth = 1.5
  ctx.setLineDash([12, 18])
  ctx.beginPath()
  ctx.arc(cx, cy, 98, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 8
  ctx.lineWidth = 1
  ctx.setLineDash([2, 10])
  ctx.beginPath()
  ctx.arc(cx, cy, 62, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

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

  ctx.fillStyle = "#ffffff"
  ctx.shadowColor = "#ffffff"
  ctx.shadowBlur = 15
  ctx.beginPath()
  ctx.arc(cx, cy, 5, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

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

  ctx.save()
  ctx.strokeStyle = borderColor
  ctx.lineWidth = 3
  ctx.shadowColor = card.typeColor || "#22d3ee"
  ctx.shadowBlur = 8
  ctx.strokeRect(frameX, frameY, frameW, frameH)
  ctx.restore()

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
  ctx.beginPath()
  ctx.rect(detailPanelX + 1, detailPanelY + 1, detailPanelW - 2, detailPanelH - 2)
  ctx.clip()
  ctx.restore()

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

  const attackY = 465
  const costs = card.attackCost ? card.attackCost.split(" ") : []
  const startX = 47
  const costSpacing = 24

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

  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 20px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  ctx.fillText(card.attackName, startX + costs.length * costSpacing + 8, attackY)

  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 22px sans-serif"
  ctx.textAlign = "right"
  ctx.fillText(card.attackDmg, w - 40, attackY)

  ctx.fillStyle = "rgba(255, 255, 255, 0.85)"
  ctx.font = "15px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "top"
  wrapText(ctx, card.attackEffect, 45, attackY + 22, w - 90, 20)

  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(45, 550)
  ctx.lineTo(w - 45, 550)
  ctx.stroke()

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)"
  ctx.font = "italic 14px sans-serif"
  ctx.textAlign = "left"
  ctx.textBaseline = "top"
  wrapText(ctx, card.desc, 45, 562, w - 90, 18)

  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(45, 630)
  ctx.lineTo(w - 45, 630)
  ctx.stroke()

  ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
  ctx.font = "bold 10px sans-serif"
  ctx.textBaseline = "middle"
  ctx.textAlign = "left"
  ctx.fillText("WEAKNESS", 45, 644)
  ctx.fillStyle = "#ffffff"
  ctx.font = "12px sans-serif"
  ctx.fillText(card.weakness || "None", 45, 658)

  ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
  ctx.font = "bold 10px sans-serif"
  ctx.fillText("RESISTANCE", 180, 644)
  ctx.fillStyle = "#ffffff"
  ctx.font = "12px sans-serif"
  ctx.fillText(card.resistance || "None", 180, 658)

  ctx.textAlign = "right"
  ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
  ctx.font = "bold 12px monospace"
  ctx.fillText(`CF-${setNum}/15`, w - 55, 644)

  const rx = w - 40
  const ry = 644
  ctx.save()
  if (card.rarity === 'COMMON') {
    ctx.fillStyle = "#94a3b8"
    ctx.beginPath()
    ctx.arc(rx, ry, 5, 0, Math.PI * 2)
    ctx.fill()
  } else if (card.rarity === 'RARE') {
    ctx.fillStyle = "#38bdf8"
    ctx.beginPath()
    ctx.moveTo(rx, ry - 6)
    ctx.lineTo(rx + 6, ry)
    ctx.lineTo(rx, ry + 6)
    ctx.lineTo(rx - 6, ry)
    ctx.closePath()
    ctx.fill()
  } else if (card.rarity === 'EPIC') {
    ctx.fillStyle = "#c084fc"
    ctx.strokeStyle = "#c084fc"
    drawStar(ctx, rx, ry, 5, 7, 3.5)
  } else if (card.rarity === 'LEGENDARY') {
    ctx.fillStyle = "#fbbf24"
    ctx.strokeStyle = "#fbbf24"
    drawStar(ctx, rx, ry, 5, 8, 4)
  } else if (card.rarity === 'MYTHIC') {
    ctx.fillStyle = "#f43f5e"
    ctx.strokeStyle = "#f43f5e"
    drawSparkle(ctx, rx, ry, 7)
  }
  ctx.restore()

  ctx.fillStyle = "rgba(255, 255, 255, 0.4)"
  ctx.font = "10px sans-serif"
  ctx.textAlign = "right"
  ctx.fillText("Illus. Cuanflix", w - 40, 688)

  ctx.textAlign = "left"
  ctx.fillText("©2026 Cuanflix Inc. All rights reserved.", 45, 688)
}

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

    const animate = () => {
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

    const container = containerRef.current
    
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (cameraRef.current) {
        cameraRef.current.position.z += e.deltaY * 0.005
        cameraRef.current.position.z = Math.max(3.0, Math.min(7.5, cameraRef.current.position.z))
      }
    }

    let initialTouchDist = -1
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging.current = true
        previousMousePosition.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        }
      } else if (e.touches.length === 2) {
        isDragging.current = false
        initialTouchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        )
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && isDragging.current) {
        e.preventDefault()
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
        e.preventDefault()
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

const getHUDStyles = (rarity: string) => {
  switch (rarity) {
    case 'COMMON':
      return {
        text: 'text-slate-400',
        border: 'border-slate-500/25',
        borderHover: 'hover:border-slate-400/50',
        borderFocus: 'border-slate-500',
        bg: 'bg-slate-950/40',
        glow: 'rgba(148, 163, 184, 0.4)',
        glowClass: 'shadow-[0_0_15px_rgba(148,163,184,0.15)] shadow-slate-500/20',
        gridLine: 'rgba(148, 163, 184, 0.08)',
        radarCircle: 'border-slate-500/10',
        radarCircleDashed: 'border-slate-500/15',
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

export default function CardDetailPage() {
  const params = useParams()
  const id = params.id as string
  const card = CARDS_LIST.find(c => c.id === id)

  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState(0)
  const [userStatus, setUserStatus] = useState<any>(null)
  const [inspectMode, setInspectMode] = useState(false)
  const [recycling, setRecycling] = useState(false)

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/user/game/status")
      const data = await res.json()
      if (res.ok && data.status) {
        setUserStatus(data.status)
        const cardsCollection = data.status.cards || {}
        setQty(cardsCollection[id] || 0)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
  }, [id])

  const triggerRecycle = async () => {
    if (recycling) return
    setRecycling(true)
    GameAudio.playLaser()

    try {
      const res = await fetch("/api/user/game/luckyspin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RECYCLE", cardId: id })
      })
      const data = await res.json()
      
      if (res.ok && data.status) {
        toast.success(data.message || "Sukses daur ulang duplikat kartu!")
        const cardsCollection = data.status.cards || {}
        setQty(cardsCollection[id] || 0)
        if (userStatus) {
          setUserStatus({
            ...userStatus,
            quantumFragments: data.status.quantumFragments,
            quantumScore: data.status.quantumScore
          })
        }
      } else {
        toast.error(data.message || "Gagal daur ulang kartu.")
      }
    } catch (e) {
      toast.error("Kesalahan jaringan.")
    } finally {
      setRecycling(false)
    }
  }

  if (!card) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4">
        <span className="text-sm font-bold text-red-500 uppercase tracking-wider mb-4">Artefak Tidak Ditemukan</span>
        <Link href="/dashboard/game/quantum-vault/collection" className="text-xs font-bold text-[#10b981] hover:underline">
          Kembali ke Koleksi
        </Link>
      </div>
    )
  }

  const isOwned = qty >= 1
  const isModalDisguised = card.id === 'card_quantum_singularity' && !isOwned

  const rarityBadgeStyle = {
    COMMON: "bg-slate-100 border-slate-250 text-slate-600",
    RARE: "bg-cyan-50 border-cyan-200 text-cyan-600",
    EPIC: "bg-purple-50 border-purple-200 text-purple-650",
    LEGENDARY: "bg-amber-50 border-amber-200 text-amber-600",
    MYTHIC: "bg-rose-50 border-rose-200 text-rose-650"
  }[card.rarity]

  const headingColor = {
    COMMON: "text-slate-700",
    RARE: "text-cyan-600",
    EPIC: "text-purple-600",
    LEGENDARY: "text-amber-600",
    MYTHIC: "text-rose-600"
  }[card.rarity]

  const setIndex = (CARDS_LIST.findIndex(c => c.id === card.id) + 1).toString().padStart(2, '0')

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 animate-spin text-[#10b981] mb-2" />
        <span className="text-xs text-neutral-500 font-bold uppercase tracking-wider font-mono">Loading Details...</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 px-1 py-3 sm:px-3 sm:py-5 md:px-6 md:py-8 font-sans relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('/batik-pattern.png')] bg-repeat opacity-[0.02] pointer-events-none mix-blend-multiply" />

      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* Navigation & Header */}
        <div className="mb-4 sm:mb-6">
          <Link 
            href="/dashboard/game/quantum-vault/collection"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-500 hover:text-[#10b981] transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Kembali ke Koleksi Vault</span>
          </Link>
        </div>

        {/* 2-Column Showroom Content */}
        <div className="w-full bg-white border border-slate-100 rounded-3xl p-5 md:p-8 flex flex-col md:flex-row gap-6 md:gap-8 shadow-sm text-slate-800">
          
          {/* Left Column: Card Canvas Preview */}
          <div className="flex flex-col items-center justify-center shrink-0 w-full md:w-80">
            <div className={cn(
              "w-60 md:w-72 rounded-2xl overflow-hidden border relative aspect-[0.703] select-none bg-slate-100 transition-transform duration-300 hover:scale-[1.02]",
              isOwned ? "border-slate-250 shadow-[0_15px_35px_rgba(0,0,0,0.08)]" : "border-slate-200"
            )}>
              {isOwned ? (
                <CardCanvas 
                  card={card}
                  className="w-full h-full block"
                />
              ) : (
                <CardBackCanvas 
                  className="w-full h-full block opacity-75 grayscale brightness-[0.7]"
                />
              )}
              {!isOwned && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 z-10">
                  <Lock className="w-8 h-8 text-slate-300 mb-2" />
                  <span className="text-[10px] font-black font-mono text-slate-300 tracking-wider">BELUM DIMILIKI</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Detailed Stats & Description */}
          <div className="flex-1 flex flex-col justify-start text-left space-y-5">
            
            {/* Header Information */}
            <div>
              <div className="flex flex-wrap gap-2.5 items-center mb-3">
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-[9px] font-black font-mono tracking-wider border uppercase",
                  rarityBadgeStyle
                )}>
                  {card.rarity}
                </span>
                <span 
                  className="px-2.5 py-0.5 rounded-full text-[9px] font-black font-mono text-white tracking-wider border border-white/10 uppercase"
                  style={{ backgroundColor: isModalDisguised ? "#64748b" : card.typeColor }}
                >
                  {isModalDisguised ? "???" : card.type}
                </span>
                <span className="px-2.5 py-0.5 bg-slate-100 border border-slate-200 rounded-full text-[9px] font-black font-mono text-slate-655 tracking-wider">
                  {isModalDisguised ? "???" : card.hp} HP
                </span>
                <span className="px-2.5 py-0.5 bg-slate-100 border border-slate-200 rounded-full text-[9px] font-black font-mono text-slate-450 tracking-wider ml-auto">
                  CF-{setIndex}/15
                </span>
              </div>

              <h3 className={cn("text-2xl md:text-3xl font-black tracking-wide font-mono", headingColor)}>
                {isModalDisguised ? "CLASSIFIED CORE" : card.name}
              </h3>

              <div className="h-[1px] bg-slate-200 my-4" />

              {/* Lore / Description Block */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 italic leading-relaxed font-sans relative">
                <span className="absolute -top-2.5 left-4 bg-white px-2 text-[9px] font-bold text-slate-400 font-mono tracking-wider uppercase">Deskripsi Vault</span>
                {isOwned ? card.desc : "Artefak Quantum Core element terenkripsi. Buka segel gacha spin untuk mengekstrak data lore elemen ini."}
              </div>
            </div>

            {/* Card Attack & Footer Attributes Grid */}
            <div className="space-y-4">
              {/* Attack Info Panel */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 relative">
                <span className="absolute -top-2.5 left-4 bg-white px-2 text-[9px] font-bold text-slate-400 font-mono tracking-wider uppercase">Spesifikasi Serangan</span>
                <div className="flex justify-between items-center mt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-600 font-black font-mono text-xs tracking-wider">
                      {isModalDisguised ? "❂ ❂ ❂ ❂ ❂" : card.attackCost}
                    </span>
                    <span className="text-slate-800 text-sm font-black font-mono">
                      {isModalDisguised ? "Serangan Terkunci" : card.attackName}
                    </span>
                  </div>
                  <span className="text-slate-900 text-sm font-black font-mono">
                    {isModalDisguised ? "???" : card.attackDmg} DMG
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed font-sans">
                  {isModalDisguised ? "Efek serangan terenkripsi." : card.attackEffect}
                </p>
              </div>

              {/* Weakness & Resistance Stats Panel */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono block">WEAKNESS</span>
                  <span className="text-slate-700 text-xs font-black font-mono block mt-1">
                    {isModalDisguised ? "???" : (card.weakness || "None")}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono block">RESISTANCE</span>
                  <span className="text-slate-700 text-xs font-black font-mono block mt-1">
                    {isModalDisguised ? "???" : (card.resistance || "None")}
                  </span>
                </div>
              </div>
            </div>

            {/* Ownership count */}
            <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono">
              <span className="text-slate-500 font-bold">Kuantitas Terkoleksi:</span>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "font-black text-sm px-2.5 py-0.5 rounded-md",
                  isOwned ? "bg-emerald-50 text-emerald-600 border border-emerald-150" : "bg-slate-200 text-slate-450 border border-slate-300"
                )}>
                  {qty} lembar
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              {isOwned && (
                <button
                  onClick={() => {
                    setInspectMode(true)
                    GameAudio.playClick()
                  }}
                  className="flex-1 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs tracking-wider uppercase transition-all duration-150 cursor-pointer active:scale-95 flex items-center justify-center gap-2 shadow-lg"
                >
                  <Eye className="w-4 h-4 text-[#00e5ff]" />
                  <span>Inspect 3D Model</span>
                </button>
              )}

              {qty > 1 ? (
                <button
                  onClick={triggerRecycle}
                  disabled={recycling}
                  className="flex-1 py-3.5 rounded-2xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs tracking-wider uppercase border border-purple-200 transition-all duration-150 cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                >
                  {recycling ? <Loader2 className="w-4 h-4 animate-spin text-purple-700" /> : <RefreshCw className="w-4 h-4 text-purple-650" />}
                  <span>Daur Ulang (+{RARITY_DETAILS[card.rarity].fragmentValue} Frags)</span>
                </button>
              ) : (
                <div className="flex-1 p-3 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-bold font-mono flex items-center justify-center gap-2 leading-relaxed">
                  <Info className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Butuh min. 2 lembar untuk daur ulang duplikat.</span>
                </div>
              )}
            </div>

          </div>

        </div>

      </div>

      {/* Fullscreen Card Inspection Mode (High-tech HUD Showroom) */}
      {inspectMode && (() => {
        const hud = getHUDStyles(card.rarity)
        return (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050508] animate-fade-in overflow-hidden select-none">
            <div 
              className="absolute inset-0 opacity-[0.18] pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(${hud.gridLine} 1px, transparent 1px), linear-gradient(90deg, ${hud.gridLine} 1px, transparent 1px)`,
                backgroundSize: '24px 24px'
              }}
            />
            <div className={cn("absolute w-[600px] h-[600px] rounded-full border pointer-events-none animate-[spin_40s_linear_infinite]", hud.radarCircle)} />
            <div className={cn("absolute w-[450px] h-[450px] rounded-full border border-dashed pointer-events-none animate-[spin_25s_linear_infinite_reverse]", hud.radarCircleDashed)} />
            <div className={cn("absolute w-[300px] h-[300px] rounded-full border pointer-events-none", hud.radarCircle)} style={{ opacity: 0.5 }} />

            <button 
              onClick={() => {
                setInspectMode(false)
                GameAudio.playClick()
              }}
              className={cn(
                "absolute top-6 right-6 p-3 rounded-full bg-neutral-950/80 border border-neutral-800 text-neutral-400 cursor-pointer transition-all active:scale-90 shadow-lg z-30",
                hud.borderHover,
                `hover:${hud.text}`
              )}
            >
              <X className="w-5 h-5" />
            </button>

            <div className={cn("absolute inset-x-0 h-0.5 animate-[bounce_8s_infinite] pointer-events-none z-10", hud.scanline)} />

            <div className="absolute top-6 left-6 text-left z-20 font-mono">
              <div className="flex items-center gap-2 mb-1">
                <span className={cn("w-2.5 h-2.5 rounded-full animate-ping", hud.pulse)} />
                <span className={cn("text-[10px] font-black tracking-widest uppercase", hud.text)}>QUANTUM SCANNER ACTIVE</span>
              </div>
              <h3 className={cn("text-2xl font-black tracking-wide", card.textClass)}>{card.name}</h3>
              <p className="text-[10px] text-neutral-500 uppercase tracking-widest mt-0.5">VAULT NODE CF-{setIndex}</p>
            </div>

            {/* Left Panel */}
            <div className="absolute left-6 top-28 bottom-28 w-64 bg-neutral-950/45 border border-neutral-850 p-5 rounded-2xl hidden lg:flex flex-col justify-between font-mono z-20 backdrop-blur-md shadow-xl relative overflow-hidden">
              <div className={cn("absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2", hud.border)} />
              <div className={cn("absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2", hud.border)} />
              <div className={cn("absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2", hud.border)} />
              <div className={cn("absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2", hud.border)} />

              <div>
                <div className="border-b border-neutral-800/80 pb-3 mb-4">
                  <span className="text-[10px] text-neutral-400 font-bold block uppercase tracking-wider">SPECTRAL DIAGNOSTICS</span>
                  <span className="text-[9px] text-neutral-600 block mt-0.5 font-sans">Analyzing elemental frequency...</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] text-neutral-500 block uppercase">RARITY INTEGRITY</span>
                    <div className="flex items-center justify-between mt-1">
                      <span className={cn("text-xs font-black uppercase", card.textClass)}>{card.rarity}</span>
                      <span className="text-[10px] text-neutral-400">{RARITY_DETAILS[card.rarity].score} pts</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[9px] text-neutral-500 block uppercase">CORE STRENGTH</span>
                    <div className="w-full bg-neutral-900 h-1.5 rounded-full overflow-hidden mt-1 border border-neutral-850">
                      <div 
                        className="h-full rounded-full" 
                        style={{ width: `${(card.hp / 500) * 100}%`, backgroundColor: hud.color }}
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-[9px] text-neutral-500 block uppercase">ATTACK SPECIFICATION</span>
                    <span className="text-white text-xs font-bold block mt-1">{card.attackName}</span>
                    <span className="text-neutral-400 text-[10px] block mt-0.5 leading-normal font-sans">{card.attackEffect}</span>
                  </div>
                </div>
              </div>

              <div className="text-[9px] text-neutral-500 leading-normal border-t border-neutral-800/80 pt-3">
                <div className="flex justify-between">
                  <span>SYSTEM STATUS:</span>
                  <span className="text-emerald-400 font-bold animate-pulse">ONLINE</span>
                </div>
                <div className="flex justify-between mt-1">
                  <span>ENCRYPTION:</span>
                  <span className={cn("font-bold", hud.text)}>SECURE_SHA256</span>
                </div>
              </div>
            </div>

            {/* Right Panel */}
            <div className="absolute right-6 top-28 bottom-28 w-64 bg-neutral-950/45 border border-neutral-850 p-5 rounded-2xl hidden lg:flex flex-col justify-between font-mono z-20 backdrop-blur-md shadow-xl relative overflow-hidden">
              <div className={cn("absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2", hud.border)} />
              <div className={cn("absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2", hud.border)} />
              <div className={cn("absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2", hud.border)} />
              <div className={cn("absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2", hud.border)} />

              <div>
                <div className="border-b border-neutral-800/80 pb-3 mb-4">
                  <span className="text-[10px] text-neutral-400 font-bold block uppercase tracking-wider">CONSOLE LOGSTREAM</span>
                  <span className="text-[9px] text-neutral-600 block mt-0.5 font-sans">Real-time status diagnostics...</span>
                </div>

                <div className="space-y-2.5 text-[9px] text-slate-400">
                  <div className="text-neutral-600">[23:27:27] init_scanner()...</div>
                  <div className={hud.text}>[23:27:28] bind_node: {card.id}</div>
                  <div className="text-emerald-500">[23:27:28] status: STABLE_STATE</div>
                  <div className="text-indigo-400">[23:27:29] hp_val: {card.hp} HP</div>
                  <div className="text-yellow-500">[23:27:29] energy: {card.type}</div>
                  <div className="text-neutral-600">[23:27:30] foil_blend: DODGE_BLEND_ON</div>
                </div>
              </div>

              <div className="border-t border-neutral-800/80 pt-3 text-[10px] text-neutral-400">
                <span className="block text-[8px] text-neutral-500 mb-1">INTERACTION GUIDELINES</span>
                <span className="font-sans leading-relaxed block text-neutral-400">Drag model to rotate 360°, scroll to zoom in/out. Tap close to return to vault.</span>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-center">
              <div className="absolute w-[290px] h-[410px] pointer-events-none z-0">
                <div className={cn("absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2", hud.border)} />
                <div className={cn("absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2", hud.border)} />
                <div className={cn("absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2", hud.border)} />
                <div className={cn("absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2", hud.border)} />
              </div>
              <QuantumCardInspect3D card={card} />
            </div>

            <p className={cn(
              "absolute bottom-6 text-[9px] font-bold uppercase tracking-wider font-mono z-20 bg-neutral-950/90 px-4 py-2 border rounded-full shadow-lg backdrop-blur-md",
              hud.border,
              hud.text
            )}>
              Gunakan kursor / sentuhan untuk memutar model 3D kartu artefak
            </p>
          </div>
        )
      })()}
    </div>
  )
}
