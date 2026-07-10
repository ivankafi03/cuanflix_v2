"use client"

import React, { useEffect, useState, useRef } from "react"
import * as THREE from "three"
import { Dices, Zap, Wallet, Loader2, Award, Info, Volume2, VolumeX, Sparkles, Trophy, ShieldAlert, ArrowRight, Star, RefreshCw, Layers, Sparkle, Lock, HelpCircle, BatteryCharging, ChevronRight, Eye, Play, Plus, X, List, EyeOff, Activity, Send } from "lucide-react"
import Link from "next/link"
import toast from "react-hot-toast"
import { cn, formatCurrency } from "@/lib/utils"
import { GameAudio } from "../_shared/GameAudio"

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

interface LeaderboardUser {
  rank: number
  id: string
  name: string
  avatar: string | null
  quantumScore: number
  uniqueOwned: number
  legendaryCount: number
  mythicCount: number
  isCurrentUser: boolean
}

interface WinnerLog {
  id: string
  name: string
  cardName: string
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC'
}

const INITIAL_WINNERS: WinnerLog[] = [
  { id: "1", name: "Rian***842", cardName: "Water Drop", rarity: "COMMON" },
  { id: "2", name: "Dewi***291", cardName: "Ice Shard", rarity: "RARE" },
  { id: "3", name: "Budi***703", cardName: "Forest Heart", rarity: "EPIC" },
  { id: "4", name: "Siti***115", cardName: "Earth Essence", rarity: "COMMON" },
  { id: "5", name: "Andi***944", cardName: "Cosmic Crown", rarity: "LEGENDARY" },
]

interface QuantumCard3DProps {
  activeCinematicCard: CardDef | undefined
  drawing: boolean
  revealStage: number
  isFlipped: boolean
}

// 2D Vector/Shapes Canvas Helpers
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

  // 1. Background Gradient translation from Tailwind
  let colorStart = "#1e293b"
  let colorEnd = "#0f172a"
  let borderColor = "#475569"
  let textClass = "#cbd5e1"
  
  if (card.id === 'card_bronze_core') { colorStart = "#78350f"; colorEnd = "#451a03"; borderColor = "#b45309"; textClass = "#fbbf24"; }
  else if (card.id === 'card_silver_core') { colorStart = "#475569"; colorEnd = "#0f172a"; borderColor = "#64748b"; textClass = "#cbd5e1"; }
  else if (card.id === 'card_gold_core') { colorStart = "#a16207"; colorEnd = "#422006"; borderColor = "#ca8a04"; textClass = "#fef08a"; }
  else if (card.id === 'card_titanium_core') { colorStart = "#3f3f46"; colorEnd = "#09090b"; borderColor = "#71717a"; textClass = "#e4e4e7"; }
  else if (card.id === 'card_carbon_core') { colorStart = "#262626"; colorEnd = "#000000"; borderColor = "#404040"; textClass = "#a3a3a3"; }
  else if (card.id === 'card_platinum_core') { colorStart = "#115e59"; colorEnd = "#020617"; borderColor = "#0d9488"; textClass = "#99f6e4"; }
  else if (card.id === 'card_sapphire_matrix') { colorStart = "#2563eb"; colorEnd = "#172554"; borderColor = "#3b82f6"; textClass = "#93c5fd"; }
  else if (card.id === 'card_ruby_matrix') { colorStart = "#e11d48"; colorEnd = "#4c0519"; borderColor = "#f43f5e"; textClass = "#fecdd3"; }
  else if (card.id === 'card_topaz_matrix') { colorStart = "#d97706"; colorEnd = "#451a03"; borderColor = "#f59e0b"; textClass = "#fde68a"; }
  else if (card.id === 'card_amethyst_matrix') { colorStart = "#9333ea"; colorEnd = "#3b0764"; borderColor = "#a855f7"; textClass = "#e9d5ff"; }
  else if (card.id === 'card_emerald_nexus') { colorStart = "#059669"; colorEnd = "#064e3b"; borderColor = "#10b981"; textClass = "#a7f3d0"; }
  else if (card.id === 'card_diamond_nexus') { colorStart = "#06b6d4"; colorEnd = "#172554"; borderColor = "#22d3ee"; textClass = "#cffafe"; }
  else if (card.id === 'card_obsidian_nexus') { colorStart = "#1c1917"; colorEnd = "#0a0a0a"; borderColor = "#44403c"; textClass = "#d6d3d1"; }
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
        if (imgPath) imageCache[imgPath] = img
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
      drawFallbackDesign(ctx, card, w, frameY, frameH, textClass)
      ctx.restore()
    }
  } else {
    ctx.save()
    ctx.beginPath()
    ctx.rect(frameX, frameY, frameW, frameH)
    ctx.clip()
    drawFallbackDesign(ctx, card, w, frameY, frameH, textClass)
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
function drawFallbackDesign(ctx: CanvasRenderingContext2D, card: CardDef, w: number, frameY: number, frameH: number, textClass: string) {
  ctx.save()
  ctx.translate(w / 2, frameY + frameH / 2)
  ctx.strokeStyle = textClass
  ctx.fillStyle = textClass + "22"
  ctx.lineWidth = 4
  ctx.lineJoin = "round"
  ctx.lineCap = "round"

  if (card.rarity === 'MYTHIC') {
    ctx.beginPath()
    ctx.arc(0, 0, 80, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 40, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-100, 0)
    ctx.lineTo(100, 0)
    ctx.moveTo(0, -100)
    ctx.lineTo(0, 100)
    ctx.stroke()
  } else if (card.rarity === 'LEGENDARY') {
    ctx.beginPath()
    ctx.moveTo(0, -80)
    ctx.lineTo(60, -50)
    ctx.lineTo(60, 10)
    ctx.quadraticCurveTo(60, 60, 0, 80)
    ctx.quadraticCurveTo(-60, 60, -60, 10)
    ctx.lineTo(-60, -50)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = textClass
    drawStar(ctx, 0, 0, 5, 20, 10)
  } else if (card.rarity === 'EPIC') {
    ctx.beginPath()
    ctx.moveTo(0, -80)
    ctx.lineTo(80, 0)
    ctx.lineTo(0, 80)
    ctx.lineTo(-80, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 20, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  } else if (card.rarity === 'RARE') {
    ctx.beginPath()
    ctx.arc(0, 0, 70, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-50, 0)
    ctx.lineTo(50, 0)
    ctx.moveTo(0, -50)
    ctx.lineTo(0, 50)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.rect(-60, -60, 120, 120)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 25, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

const QuantumCard3D = React.memo(({ activeCinematicCard, drawing, revealStage, isFlipped }: QuantumCard3DProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  const mouseRef = useRef({ x: 0, y: 0 })
  const tiltRef = useRef({ x: 0, y: 0 })
  const currentCardIdRef = useRef<string | null>(null)
  const pendingCardRef = useRef<CardDef | null>(null)
  
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const cardMeshRef = useRef<THREE.Mesh | null>(null)
  const frontMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const frontTextureRef = useRef<THREE.CanvasTexture | null>(null)
  const backTextureRef = useRef<THREE.CanvasTexture | null>(null)
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const flipRotationRef = useRef(0)
  const directionalLightRef = useRef<THREE.DirectionalLight | null>(null)

  useEffect(() => {
    flipRotationRef.current = isFlipped ? Math.PI : 0
  }, [isFlipped])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (drawing && revealStage < 8) return
    const bounds = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - bounds.left) / bounds.width) * 2 - 1
    const y = -((e.clientY - bounds.top) / bounds.height) * 2 + 1
    
    mouseRef.current = { x, y }
    tiltRef.current = {
      x: y * 0.45,
      y: x * 0.45
    }
  }

  const handleMouseLeave = () => {
    mouseRef.current = { x: 0, y: 0 }
    tiltRef.current = { x: 0, y: 0 }
  }

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return

    const width = 240
    const height = 330
    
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

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35)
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
    frontCanvasRef.current = fCanvas

    const bCanvas = document.createElement("canvas")
    bCanvas.width = 512
    bCanvas.height = 728
    backCanvasRef.current = bCanvas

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
    if (activeCinematicCard?.rarity === 'COMMON') {
      rarityRoughness = 0.55;
      rarityMetalness = 0.1;
    } else if (activeCinematicCard?.rarity === 'RARE') {
      rarityRoughness = 0.45;
      rarityMetalness = 0.3;
    } else if (activeCinematicCard?.rarity === 'EPIC') {
      rarityRoughness = 0.35;
      rarityMetalness = 0.5;
    } else if (activeCinematicCard?.rarity === 'LEGENDARY') {
      rarityRoughness = 0.25;
      rarityMetalness = 0.7;
    } else if (activeCinematicCard?.rarity === 'MYTHIC') {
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
    
    let currentRotateX = 0
    let currentRotateY = 0
    let currentFlipY = isFlipped ? Math.PI : 0

    const animate = () => {
      time += 0.015

      // Standard material doesn't need uniform updates

      if (directionalLightRef.current) {
        directionalLightRef.current.position.set(
          mouseRef.current.x * 6.0,
          mouseRef.current.y * 6.0,
          4.0
        )
      }

      if (cardMeshRef.current) {
        currentRotateX += (tiltRef.current.x - currentRotateX) * 0.1
        currentRotateY += (tiltRef.current.y - currentRotateY) * 0.1
        
        currentFlipY += (flipRotationRef.current - currentFlipY) * 0.08
        
        cardMeshRef.current.rotation.x = currentRotateX
        cardMeshRef.current.rotation.y = currentFlipY + currentRotateY

        // If there is a pending card change and the card has flipped past 90 degrees,
        // we can safely update the front texture without the user seeing the change.
        if (pendingCardRef.current && Math.abs(currentFlipY) > Math.PI / 2) {
          const cardToDraw = pendingCardRef.current
          pendingCardRef.current = null
          
          if (frontCanvasRef.current && frontTextureRef.current) {
            const fCanvas = frontCanvasRef.current
            drawCardFrontCanvas(fCanvas, cardToDraw, () => {
              drawCardFrontCanvas(fCanvas, cardToDraw)
              if (frontTextureRef.current) frontTextureRef.current.needsUpdate = true
            })
            if (frontTextureRef.current) frontTextureRef.current.needsUpdate = true
          }
          currentCardIdRef.current = cardToDraw.id
        }
      }

      renderer.render(scene, camera)
      animationFrameId = requestAnimationFrame(animate)
    }

    animate()

    // Programmatic mobile swipe listeners for QuantumCard3D
    const container = containerRef.current
    
    const handleTouchStart = (e: TouchEvent) => {
      if (drawing && revealStage < 8) return
      if (e.touches.length === 1) {
        const bounds = container.getBoundingClientRect()
        const x = ((e.touches[0].clientX - bounds.left) / bounds.width) * 2 - 1
        const y = -((e.touches[0].clientY - bounds.top) / bounds.height) * 2 + 1
        mouseRef.current = { x, y }
        tiltRef.current = {
          x: y * 0.45,
          y: x * 0.45
        }
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (drawing && revealStage < 8) return
      if (e.touches.length === 1) {
        e.preventDefault() // block browser scrolling
        const bounds = container.getBoundingClientRect()
        const x = ((e.touches[0].clientX - bounds.left) / bounds.width) * 2 - 1
        const y = -((e.touches[0].clientY - bounds.top) / bounds.height) * 2 + 1
        mouseRef.current = { x, y }
        tiltRef.current = {
          x: y * 0.45,
          y: x * 0.45
        }
      }
    }

    const handleTouchEnd = () => {
      mouseRef.current = { x: 0, y: 0 }
      tiltRef.current = { x: 0, y: 0 }
    }

    if (container) {
      container.addEventListener("touchstart", handleTouchStart, { passive: false })
      container.addEventListener("touchmove", handleTouchMove, { passive: false })
      container.addEventListener("touchend", handleTouchEnd, { passive: false })
    }

    return () => {
      cancelAnimationFrame(animationFrameId)
      if (container) {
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
  }, [])

  useEffect(() => {
    if (!activeCinematicCard) return

    // If the card is currently flipped (showing the back) or flipping, and we are updating the card ID,
    // we defer the texture redraw until the front of the card is fully hidden.
    // We check if currentCardIdRef.current !== null to make sure it's not the initial mount.
    if (isFlipped && currentCardIdRef.current !== activeCinematicCard.id && currentCardIdRef.current !== null) {
      pendingCardRef.current = activeCinematicCard
    } else {
      pendingCardRef.current = null
      if (frontCanvasRef.current && frontTextureRef.current) {
        const fCanvas = frontCanvasRef.current
        drawCardFrontCanvas(fCanvas, activeCinematicCard, () => {
          drawCardFrontCanvas(fCanvas, activeCinematicCard)
          if (frontTextureRef.current) frontTextureRef.current.needsUpdate = true
        })
        if (frontTextureRef.current) frontTextureRef.current.needsUpdate = true
      }
      currentCardIdRef.current = activeCinematicCard.id
    }
  }, [activeCinematicCard, isFlipped])

  return (
    <div 
      ref={containerRef}
      className={cn(
        "card-3d-wrapper flex items-center justify-center transition-all duration-500",
        drawing && revealStage === 8 && "translate-y-[-20px] scale-105 duration-1000"
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        width: '240px',
        height: '330px',
        perspective: '1000px',
        touchAction: 'none'
      }}
    >
      <canvas 
        ref={canvasRef} 
        style={{
          width: '240px',
          height: '330px',
          display: 'block',
          cursor: drawing ? 'default' : 'pointer',
          touchAction: 'none'
        }}
      />
    </div>
  )
})
QuantumCard3D.displayName = "QuantumCard3D"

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

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35)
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

    let rarityRoughness2 = 0.35;
    let rarityMetalness2 = 0.1;
    if (card.rarity === 'COMMON') {
      rarityRoughness2 = 0.55;
      rarityMetalness2 = 0.1;
    } else if (card.rarity === 'RARE') {
      rarityRoughness2 = 0.45;
      rarityMetalness2 = 0.3;
    } else if (card.rarity === 'EPIC') {
      rarityRoughness2 = 0.35;
      rarityMetalness2 = 0.5;
    } else if (card.rarity === 'LEGENDARY') {
      rarityRoughness2 = 0.25;
      rarityMetalness2 = 0.7;
    } else if (card.rarity === 'MYTHIC') {
      rarityRoughness2 = 0.15;
      rarityMetalness2 = 0.95;
    }

    const frontMaterial = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: rarityRoughness2,
      metalness: rarityMetalness2,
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


    let time2 = 0.0
    const animate = () => {
      time2 += 0.015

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

export default function LuckySpinPage() {
  const [loading, setLoading] = useState(true)
  const [drawing, setDrawing] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [userStatus, setUserStatus] = useState<{
    energy: number
    balance: number
    id: string
    isVip: boolean
    standardKeys: number
    premiumKeys: number
    quantumFragments: number
    quantumScore: number
  } | null>(null)
  
  const [collection, setCollection] = useState<Record<string, number>>({})
  const [winners, setWinners] = useState<WinnerLog[]>(INITIAL_WINNERS)
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([])
  
  // Cinematic states
  const [revealStage, setRevealStage] = useState<number>(0) // 0 = idle, 1..10 = stages
  const [revealedCardId, setRevealedCardId] = useState<string | null>(null)
  const [stageText, setStageText] = useState<string>("")
  const [ambientRarity, setAmbientRarity] = useState<string>("none")
  const [showFlash, setShowFlash] = useState<boolean>(false)
  const [confettiActive, setConfettiActive] = useState(false)
  
  // Modal & Selection states
  const [showRedeemModal, setShowRedeemModal] = useState(false)
  const [selectedCard, setSelectedCard] = useState<CardDef | null>(null)
  const [inspectMode, setInspectMode] = useState<boolean>(false)
  const [isFlipped, setIsFlipped] = useState(true)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [showHelpModal, setShowHelpModal] = useState(false)
  
  // Key shop & Gacha actions state
  const [processingAction, setProcessingAction] = useState<string | null>(null)
  const [recycling, setRecycling] = useState(false)
  const [shuffleIndex, setShuffleIndex] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/user/game/status")
      if (res.ok) {
        const data = await res.json()
        setUserStatus({
          energy: data.status.energy,
          balance: data.status.balance,
          id: data.status.userId || "8888",
          isVip: data.status.isVip || false,
          standardKeys: data.status.standardKeys || 0,
          premiumKeys: data.status.premiumKeys || 0,
          quantumFragments: data.status.quantumFragments || 0,
          quantumScore: data.status.quantumScore || 0
        })
        setCollection(data.status.cards || {})
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch("/api/user/game/leaderboard")
      if (res.ok) {
        const data = await res.json()
        setLeaderboard(data.quantumLeaderboard || [])
      }
    } catch (err) {
      console.error(err)
    }
  }

  const toggleAudio = () => {
    const next = !audioEnabled
    setAudioEnabled(next)
    localStorage.setItem("quantum_vault_audio", String(next))
    GameAudio.enabled = next
  }

  useEffect(() => {
    if (!drawing) return
    const interval = setInterval(() => {
      setShuffleIndex(prev => (prev + 1) % CARDS_LIST.length)
    }, 150)
    return () => clearInterval(interval)
  }, [drawing])

  useEffect(() => {
    const stored = localStorage.getItem("quantum_vault_audio")
    if (stored !== null) {
      setAudioEnabled(stored === "true")
    }
  }, [])

  useEffect(() => {
    GameAudio.enabled = audioEnabled
  }, [audioEnabled])

  useEffect(() => {
    fetchStatus()
    fetchLeaderboard()
  }, [])

  // Simulated live winners update
  useEffect(() => {
    const interval = setInterval(() => {
      const randomId = Math.floor(100 + Math.random() * 900)
      const names = ["Rian", "Dewi", "Budi", "Siti", "Andi", "Mega", "Joko", "Lina", "Hadi", "Yanti", "Eko", "Rina"]
      const randomName = `${names[Math.floor(Math.random() * names.length)]}***${randomId}`
      
      const rand = Math.random()
      let card = CARDS_LIST[0]

      if (rand < 0.65) {
        card = CARDS_LIST[Math.floor(Math.random() * 6)] 
      } else if (rand < 0.895) {
        card = CARDS_LIST[6 + Math.floor(Math.random() * 4)] 
      } else if (rand < 0.994) {
        card = CARDS_LIST[10 + Math.floor(Math.random() * 3)] 
      } else if (rand < 0.999) {
        card = CARDS_LIST[13] 
      } else {
        card = CARDS_LIST[14]
      }

      const newWinner: WinnerLog = {
        id: String(Date.now()),
        name: randomName,
        cardName: card.name,
        rarity: card.rarity
      }

      setWinners(prev => [newWinner, ...prev.slice(0, 4)])
    }, 10000)

    return () => clearInterval(interval)
  }, [])

  // Confetti Particle Effect
  useEffect(() => {
    if (!confettiActive || !canvasRef.current) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    
    let animationFrameId: number
    
    const updateSize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 500
      canvas.height = canvas.parentElement?.clientHeight || 500
    }
    updateSize()
    
    const colors = ["#10b981", "#00e5ff", "#9d4edd", "#fbbf24", "#ffffff"]
    
    interface Particle {
      x: number
      y: number
      size: number
      color: string
      speedX: number
      speedY: number
      rotation: number
      rotationSpeed: number
    }
    
    const particles: Particle[] = Array.from({ length: 120 }).map(() => ({
      x: canvas.width / 2,
      y: canvas.height / 2,
      size: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedX: (Math.random() - 0.5) * 14,
      speedY: (Math.random() - 0.8) * 16 - 3,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 10
    }))
    
    let opacity = 1
    
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      let active = 0
      
      particles.forEach(p => {
        p.x += p.speedX
        p.y += p.speedY
        p.speedY += 0.22
        p.rotation += p.rotationSpeed
        
        if (p.y < canvas.height && p.x > 0 && p.x < canvas.width) {
          active++
        }
        
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate((p.rotation * Math.PI) / 180)
        ctx.globalAlpha = opacity
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
        ctx.restore()
      })
      
      opacity -= 0.007
      
      if (active > 0 && opacity > 0) {
        animationFrameId = requestAnimationFrame(animate)
      } else {
        setConfettiActive(false)
      }
    }
    
    animate()
    
    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [confettiActive])

  // Main card mouse handlers removed to sub-component for re-render performance optimization

  // Cinematic sequence runner (Stages 1-10)
  const runCinematicSequence = async (cardId: string, rarity: string) => {
    setDrawing(true)
    setRevealedCardId(cardId)
    setIsFlipped(true)
    setConfettiActive(false)

    const isLegendary = rarity === 'LEGENDARY'
    const isMythic = rarity === 'MYTHIC'

    // Sound clicks
    GameAudio.playClick()

    // Stage 1: Activation
    setRevealStage(1)
    setStageText("VAULT ACTIVATION: CONNECTING QUANTUM LINK")
    await delay(900)

    // Stage 2: Energy Gathering
    setRevealStage(2)
    setStageText("HARVESTING ENERGY CORES... INITIATING CONVERGENCE")
    if (audioEnabled) GameAudio.playTick()
    await delay(1000)

    // Stage 3: Lasers Synchronization
    setRevealStage(3)
    setStageText("LASER CALIBRATION & CHAMBER SCAN")
    if (audioEnabled) GameAudio.playTick()
    await delay(1000)

    // Stage 4: Quantum Analysis
    setRevealStage(4)
    setStageText("ANALYZING MATRIX SIGNATURES...")
    if (audioEnabled) GameAudio.playTick()
    await delay(900)

    // Stage 5: Rarity Detected
    setRevealStage(5)
    setAmbientRarity(rarity)
    
    if (isMythic) {
      setStageText("WARNING: UNKNOWN SIGNAL DETECTED")
      if (audioEnabled) GameAudio.playLaser()
      await delay(1200)
      setStageText("REALITY BREACH DETECTED: CLASSIFIED DATA")
      if (audioEnabled) GameAudio.playLaser()
      await delay(1200)
    } else if (isLegendary) {
      setStageText("CRITICAL ERROR: LEGENDARY DATA PROFILE INBOUND")
      if (audioEnabled) GameAudio.playPowerUp()
      await delay(1500)
    } else {
      setStageText(`RARITY DETECTED: ${rarity}`)
      if (audioEnabled) GameAudio.playCardFlip()
      await delay(1000)
    }

    // Stage 6: Containment Breach
    setRevealStage(6)
    setStageText("CONTAINMENT INTEGRITY DEGRADING - BREACH IMMINENT")
    if (audioEnabled) GameAudio.playTick()
    await delay(800)

    // Stage 7: Energy Explosion (Flash)
    setRevealStage(7)
    setStageText("ENERGY CRITICAL... RELEASING ARTIFACT")
    setShowFlash(true)
    if (audioEnabled) GameAudio.playExplode()
    setTimeout(() => setShowFlash(false), 300)
    await delay(400)

    // Stage 8: Emergence
    setRevealStage(8)
    setStageText("QUANTUM ARTIFACT EMERGING")
    await delay(1000)

    // Stage 9: Mid-Air Rotation
    setRevealStage(9)
    setStageText("SYNCHRONIZING SYSTEM VECTOR MAPS")
    await delay(1400)

    // Stage 10: Final Reveal (Flip)
    setRevealStage(10)
    setStageText("DECRYPTION COMPLETE")
    setIsFlipped(false)
    
    if (isLegendary || isMythic) {
      GameAudio.playPowerUp()
      setConfettiActive(true)
    } else {
      GameAudio.playWin()
    }
    setDrawing(false)
  }

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

  // API Call: Gacha Pulls
  const triggerGachaPull = async (actionType: 'STANDARD_DRAW' | 'PREMIUM_DRAW') => {
    if (drawing || !userStatus) return
    const keyField = actionType === 'PREMIUM_DRAW' ? 'premiumKeys' : 'standardKeys'

    let currentKeys = userStatus[keyField] || 0

    // Auto-synthesize standard key if energy is enough and standard keys is 0
    if (actionType === 'STANDARD_DRAW' && currentKeys < 1 && userStatus.energy >= 30) {
      setDrawing(true)
      setStageText("SYNTHESIZING KEY...")
      setRevealStage(1)
      try {
        const buyRes = await fetch("/api/user/game/luckyspin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: 'BUY_KEY_ENERGY' })
        })
        const buyData = await buyRes.json()
        if (!buyRes.ok) {
          toast.error(buyData.message || "Gagal menyintesis kunci otomatis.")
          setDrawing(false)
          setRevealStage(0)
          return
        }
        currentKeys = buyData.status.standardKeys
        // Update status state
        setUserStatus(prev => prev ? {
          ...prev,
          energy: buyData.status.energy,
          standardKeys: buyData.status.standardKeys,
        } : null)
      } catch (e) {
        console.error(e)
        toast.error("Gagal menyintesis kunci otomatis.")
        setDrawing(false)
        setRevealStage(0)
        return
      }
    }

    // Auto-synthesize premium key if balance is enough and premium keys is 0
    if (actionType === 'PREMIUM_DRAW' && currentKeys < 1 && userStatus.balance >= 250) {
      setDrawing(true)
      setStageText("SYNTHESIZING KEY...")
      setRevealStage(1)
      try {
        const buyRes = await fetch("/api/user/game/luckyspin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: 'BUY_KEY_BALANCE' })
        })
        const buyData = await buyRes.json()
        if (!buyRes.ok) {
          toast.error(buyData.message || "Gagal membeli kunci premium otomatis.")
          setDrawing(false)
          setRevealStage(0)
          return
        }
        currentKeys = buyData.status.premiumKeys
        // Update status state
        setUserStatus(prev => prev ? {
          ...prev,
          balance: buyData.status.balance,
          premiumKeys: buyData.status.premiumKeys,
        } : null)
      } catch (e) {
        console.error(e)
        toast.error("Gagal membeli kunci premium otomatis.")
        setDrawing(false)
        setRevealStage(0)
        return
      }
    }

    if (currentKeys < 1) {
      toast.error(`Kunci tidak cukup! Silakan beli Kunci terlebih dahulu.`)
      return
    }

    setDrawing(true)

    try {
      const res = await fetch("/api/user/game/luckyspin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionType })
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal memproses penarikan.")
        setDrawing(false)
        setRevealStage(0)
        return
      }

      // Trigger Gacha Cinematic Sequence
      await runCinematicSequence(data.cardId, data.metadata.rarity)

      setUserStatus(prev => prev ? {
        ...prev,
        energy: data.status.energy,
        balance: data.status.balance,
        standardKeys: data.status.standardKeys,
        premiumKeys: data.status.premiumKeys,
        quantumFragments: data.status.quantumFragments,
        quantumScore: data.status.quantumScore
      } : null)
      setCollection(data.status.cards || {})
      fetchLeaderboard()

    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan sistem.")
      setDrawing(false)
      setRevealStage(0)
    }
  }

  // API Call: Recycle Card Duplicates
  const triggerRecycle = async (cardId: string) => {
    if (recycling || !collection[cardId] || collection[cardId] <= 1) return
    setRecycling(true)

    try {
      const res = await fetch("/api/user/game/luckyspin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: 'RECYCLE', cardId })
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal daur ulang.")
        return
      }

      if (audioEnabled) GameAudio.playLaser()
      toast.success(data.message)

      setUserStatus(prev => prev ? {
        ...prev,
        energy: data.status.energy,
        quantumFragments: data.status.quantumFragments,
        quantumScore: data.status.quantumScore
      } : null)
      setCollection(data.status.cards || {})
      fetchLeaderboard()

      // Sync modal detail card
      if (selectedCard && selectedCard.id === cardId) {
        setSelectedCard(prev => prev ? { ...prev } : null)
      }

    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan sistem.")
    } finally {
      setRecycling(false)
    }
  }

  // API Call: Redeem Entire Set
  const triggerRedeem = async () => {
    if (drawing || !userStatus) return
    
    const hasAll = CARDS_LIST.slice(0, 14).every(c => (collection[c.id] || 0) >= 1)
    if (!hasAll) {
      toast.error("Album belum lengkap! Kumpulkan ke-14 kartu album.")
      return
    }

    try {
      const res = await fetch("/api/user/game/luckyspin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: 'REDEEM' })
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal menebus hadiah utama.")
        return
      }

      GameAudio.playPowerUp()
      setConfettiActive(true)
      setShowRedeemModal(true)

      setUserStatus(prev => prev ? {
        ...prev,
        energy: data.status.energy,
        balance: data.status.balance,
        isVip: true,
        quantumScore: data.status.quantumScore
      } : null)
      setCollection(data.status.cards || {})
      setSelectedCard(null)
      fetchLeaderboard()

    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan sistem.")
    }
  }

  // API Call: Key Shop Actions
  const handleKeyShopAction = async (actionType: 'BUY_KEY_ENERGY' | 'BUY_KEY_BALANCE' | 'EXCHANGE_STANDARD' | 'EXCHANGE_PREMIUM') => {
    if (processingAction) return
    setProcessingAction(actionType)

    try {
      const res = await fetch("/api/user/game/luckyspin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionType })
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.message || "Gagal melakukan transaksi kunci.")
        return
      }

      if (audioEnabled) GameAudio.playClick()
      toast.success(data.message)

      setUserStatus(prev => prev ? {
        ...prev,
        energy: data.status.energy,
        balance: data.status.balance,
        standardKeys: data.status.standardKeys,
        premiumKeys: data.status.premiumKeys,
        quantumFragments: data.status.quantumFragments,
        quantumScore: data.status.quantumScore
      } : null)

    } catch (err) {
      console.error(err)
      toast.error("Terjadi kesalahan sistem.")
    } finally {
      setProcessingAction(null)
    }
  }



  const isAlbumComplete = CARDS_LIST.slice(0, 14).every(c => (collection[c.id] || 0) >= 1)
  const albumProgressCount = CARDS_LIST.slice(0, 14).filter(c => (collection[c.id] || 0) >= 1).length
  const albumPercentage = Math.round((albumProgressCount / 14) * 100)

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[550px] bg-[#050505] text-[#10b981]">
        <div className="relative flex items-center justify-center mb-4">
          <Loader2 className="w-12 h-12 text-[#10b981] animate-spin absolute" />
          <div className="w-20 h-20 rounded-full border border-dashed border-[#10b981]/25 animate-spin duration-3000" />
        </div>
        <p className="text-xs font-bold tracking-widest uppercase font-mono">LOADING QUANTUM VAULT DATABASE...</p>
      </div>
    )
  }

  const activeCinematicCard = revealedCardId 
    ? CARDS_LIST.find(c => c.id === revealedCardId) 
    : CARDS_LIST[shuffleIndex]

  return (
    <div className="max-w-6xl mx-auto pb-16 select-none relative min-h-screen text-slate-200">
      
      {/* GLSL and Neon Shader Styles */}
      <style>{`
        .quantum-grid {
          background-size: 32px 32px;
          background-image: 
            linear-gradient(to right, rgba(16, 185, 129, 0.015) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(16, 185, 129, 0.015) 1px, transparent 1px);
        }

        .neon-border-green {
          box-shadow: 0 0 15px rgba(16, 185, 129, 0.2), inset 0 0 10px rgba(16, 185, 129, 0.05);
          border-color: rgba(16, 185, 129, 0.35);
        }

        .neon-border-cyan {
          box-shadow: 0 0 15px rgba(0, 229, 255, 0.2), inset 0 0 10px rgba(0, 229, 255, 0.05);
          border-color: rgba(0, 229, 255, 0.35);
        }

        .neon-border-purple {
          box-shadow: 0 0 20px rgba(157, 78, 221, 0.25), inset 0 0 12px rgba(157, 78, 221, 0.08);
          border-color: rgba(157, 78, 221, 0.35);
        }

        .foil-layer {
          background-image: linear-gradient(
            105deg,
            transparent 30%,
            rgba(255, 255, 255, 0.08) 40%,
            rgba(255, 255, 255, 0.22) 50%,
            rgba(255, 255, 255, 0.08) 60%,
            transparent 70%
          );
          background-size: 200% 200%;
          mix-blend-mode: color-dodge;
        }

        /* 3D Extrusion Layer styling */
        .card-thickness {
          transform: translateZ(-1px);
          background-color: #1e1e2e;
        }
        .card-thickness-2 { transform: translateZ(-2px); background-color: #11111b; }
        .card-thickness-3 { transform: translateZ(-3px); background-color: #0f0f16; }
        .card-thickness-4 { transform: translateZ(-4px); background-color: #07070a; }

        .hologram-static {
          background: repeating-radial-gradient(
            circle,
            rgba(16, 185, 129, 0.05) 0px,
            rgba(0, 0, 0, 0.3) 4px,
            rgba(16, 185, 129, 0.02) 8px
          );
        }

        @keyframes scanningLine {
          0% { top: 0%; opacity: 0.8; }
          50% { opacity: 1; }
          100% { top: 100%; opacity: 0.1; }
        }

        .laser-line {
          animation: scanningLine 1.5s infinite linear;
        }

        @keyframes glitchOffset {
          0%, 100% { transform: translate(0, 0); filter: hue-rotate(0deg); }
          10% { transform: translate(-3px, 2px); }
          20% { transform: translate(2px, -3px); filter: hue-rotate(90deg); }
          30% { transform: translate(-1px, 1px); }
          40% { transform: translate(3px, -1px); filter: hue-rotate(180deg); }
          50% { transform: translate(-2px, 3px); }
        }

        .glitch-active {
          animation: glitchOffset 0.4s infinite steps(2);
        }

        .prism-rgb-glow {
          background: linear-gradient(45deg, #ff0055, #10b981, #00e5ff, #9d4edd, #ff0055);
          background-size: 400% 400%;
          animation: prismSweep 8s infinite linear;
        }

        @keyframes prismSweep {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        .hover-prism-sweep:hover {
          background: linear-gradient(45deg, #ff0055, #10b981, #00e5ff, #9d4edd, #ff0055) !important;
          background-size: 400% 400% !important;
          animation: prismSweep 6s infinite linear !important;
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 bg-transparent p-0">
        <div>
          <h1 className="text-3xl font-black text-slate-100 tracking-tight flex items-center gap-2.5">
            CuanFlix Quantum Vault
            <span className="inline-flex items-center justify-center p-1.5 bg-[#10b981]/10 rounded-lg text-[#10b981] border border-[#10b981]/20 shadow-sm animate-pulse">
              <Layers className="w-6 h-6" />
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium font-sans">Sistem koleksi artefak teknologi masa depan. Hubungkan set album lengkap untuk klaim hadiah utama.</p>
        </div>

        {/* Audio & Leaderboard Buttons */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 w-full sm:w-auto justify-end p-0">
          <button
            onClick={() => {
              setShowHelpModal(true)
              if (audioEnabled) GameAudio.playClick()
            }}
            className="flex items-center justify-center p-2.5 rounded-lg bg-slate-900 border border-white/5 text-slate-500 hover:text-[#10b981] hover:bg-slate-900 transition-all shadow-sm active:scale-95 cursor-pointer"
            title="Panduan Bermain"
          >
            <HelpCircle className="w-4 h-4 text-[#10b981]" />
          </button>

          <button
            onClick={() => {
              setShowLeaderboard(true)
              if (audioEnabled) GameAudio.playClick()
            }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 border border-white/5 text-xs font-bold text-slate-600 hover:text-[#10b981] hover:border-[#10b981]/50 hover:bg-slate-900 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <Trophy className="w-4 h-4 text-[#10b981]" />
            <span>Leaderboard</span>
          </button>

          <button
            onClick={toggleAudio}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 border border-white/5 text-xs font-bold text-slate-500 hover:bg-slate-900 hover:text-slate-300 transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            {audioEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#10b981]" />
                <span className="text-[11px] text-neutral-300">Suara Aktif</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-neutral-500" />
                <span className="text-[11px] text-neutral-500">Mute</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Container Layout */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-1.5 md:gap-4 items-start">
        
        {/* Column 1: Stats (4 Cols on lg, 1 on md) */}
        <div className="lg:col-span-4 md:col-span-1 flex flex-col gap-1.5 md:gap-4 w-full">
          
          {/* User Status Card */}
          <div className="bg-slate-900 border border-white/5 rounded-t-md rounded-b-none md:rounded-md p-4 sm:p-4 shadow-sm">
            <div className="flex justify-between items-center mb-5 border-b border-white/5 pb-3">
              <h3 className="text-xs font-bold text-[#10b981] uppercase tracking-wider font-mono">Vault Node Status</h3>
              <span className="px-2 py-0.5 rounded text-[8px] bg-[#10b981]/10 border border-[#10b981]/30 text-[#10b981] font-bold font-mono animate-pulse">CONNECTED</span>
            </div>

            <div className="flex flex-col gap-4">
              
              {/* Energy Core Capacity */}
              <div className="bg-black/25 rounded-lg p-4 border border-white/5 flex flex-col relative overflow-hidden group">
                <div className="absolute right-[-10px] bottom-[-15px] opacity-[0.03] text-[#10b981] group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                  <Zap className="w-24 h-24 fill-[#10b981]" />
                </div>
                
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#10b981] fill-[#10b981]/20" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Sistem Energi</span>
                  </div>
                  <Link 
                    href="/dashboard/game/refill" 
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#10b981]/10 border border-[#10b981]/20 text-[9px] font-bold text-[#10b981] hover:bg-[#10b981]/20 transition-all cursor-pointer font-sans"
                  >
                    <BatteryCharging className="w-3 h-3 text-[#10b981] animate-pulse" />
                    <span>Isi Energi</span>
                  </Link>
                </div>

                {/* Simple Energy Progress Bar */}
                <div className="flex flex-col gap-1.5 w-full">
                  <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-white/5 relative">
                    <div 
                      className={cn(
                        "h-full rounded-full transition-all duration-700 ease-out",
                        (userStatus?.energy || 0) < 30 
                          ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]" 
                          : "bg-gradient-to-r from-[#10b981] to-[#00e5ff] shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                      )}
                      style={{ width: `${Math.min(userStatus?.energy || 0, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[9px] font-bold text-neutral-500 font-mono tracking-widest mt-0.5">
                    <span>CAPACITY</span>
                    <span>{userStatus?.energy} / 100 NRG</span>
                  </div>
                </div>
              </div>

              {/* Wallet active balance & VIP Status */}
              <div className="bg-gradient-to-br from-black via-[#0d0d11] to-[#041a12] text-white p-4 sm:p-4 rounded-lg border border-emerald-500/20 shadow-[0_8px_30px_rgba(0,0,0,0.4)] relative overflow-hidden flex flex-col justify-between aspect-[1.586] w-full max-w-[360px] mx-auto group select-none hover:shadow-2xl hover:border-emerald-500/35 transition-all duration-300 hover:scale-[1.02]">
                <div 
                  className="absolute inset-0 bg-[url('/batik-pattern.png')] bg-repeat opacity-[0.15] pointer-events-none mix-blend-overlay group-hover:opacity-25 transition-opacity duration-300" 
                  style={{ backgroundSize: "150px 150px" }}
                />
                <div className="absolute top-[-30px] right-[-30px] w-44 h-44 bg-emerald-500/100/100/100/100/100/100/15 rounded-full blur-[40px] pointer-events-none" />
                
                <div className="flex justify-between items-center relative z-10">
                  <span className="text-[10px] font-black tracking-widest bg-gradient-to-r from-white to-[#10b981] bg-clip-text text-transparent font-mono">CUANFLIX DEBIT</span>
                  {userStatus?.isVip ? (
                    <span className="text-[8px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 border border-amber-300 animate-pulse shadow-md">
                      VIP PASS
                    </span>
                  ) : (
                    <span className="text-[8px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#10b981]/15 border border-[#10b981]/25 text-[#10b981]">
                      STANDARD
                    </span>
                  )}
                </div>

                <div className="relative z-10 mt-1">
                  <p className="text-slate-400 text-[8px] font-bold uppercase tracking-[2px] font-mono">SALDO DOMPET</p>
                  <h2 className="text-2xl font-black text-white leading-none mt-0.5 tracking-tight font-mono">
                    {formatCurrency(userStatus?.balance || 0)}
                  </h2>
                </div>

                <div className="flex justify-between items-end relative z-10 pt-1 border-t border-neutral-900">
                  <span className="text-[9px] font-bold text-slate-500 font-mono">
                    ID: ****{userStatus ? userStatus.id.slice(-4) : "8888"}
                  </span>
                  <div className="px-2 py-0.5 rounded bg-[#10b981]/10 border border-[#10b981]/25 text-[#10b981] font-mono text-[8px] font-black tracking-widest">
                    ACTIVE
                  </div>
                </div>
              </div>

              {/* Quantum score display */}
              <div className="grid grid-cols-2 gap-3.5 mt-1">
                <div className="bg-black/25 border border-white/5 rounded-lg p-3 text-center">
                  <p className="text-[8px] text-slate-500 font-bold uppercase font-mono tracking-widest">Quantum Score</p>
                  <p className="text-xl font-black text-[#00e5ff] font-mono mt-0.5">{userStatus?.quantumScore || 0}</p>
                </div>
                <div className="bg-black/25 border border-white/5 rounded-lg p-3 text-center">
                  <p className="text-[8px] text-slate-500 font-bold uppercase font-mono tracking-widest">Quantum Fragments</p>
                  <p className="text-xl font-black text-[#9d4edd] font-mono mt-0.5">{userStatus?.quantumFragments || 0}</p>
                </div>
              </div>

              {/* Redeem Full Set Button (Minimalist) */}
              <button
                onClick={triggerRedeem}
                disabled={drawing || !isAlbumComplete}
                className={cn(
                  "w-full mt-3.5 py-2.5 rounded-lg font-bold text-[10px] uppercase tracking-wider border cursor-pointer transition-all duration-200 flex items-center justify-center gap-1.5",
                  isAlbumComplete 
                    ? "bg-gradient-to-r from-yellow-500 via-amber-500 to-yellow-600 border-yellow-300 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.4)] animate-pulse" 
                    : "bg-black/25 border-white/5 text-slate-500 cursor-not-allowed"
                )}
              >
                <Trophy className={cn("w-3.5 h-3.5", isAlbumComplete ? "text-slate-950 fill-slate-950" : "text-slate-650")} />
                <span>Tukar Album ({albumProgressCount}/14)</span>
              </button>

            </div>
          </div>

        </div>

        {/* Column 2: Holographic Card Chamber (5 Cols on lg, 1 on md) */}
        <div className="lg:col-span-5 md:col-span-1 flex flex-col items-center justify-center w-full bg-slate-900 border border-white/5 rounded-none p-4 sm:p-4 md:p-4 shadow-sm relative overflow-hidden min-h-[550px] arcade-grid">
          
          {/* Confetti Canvas */}
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10 rounded-lg" />

          {/* Flash screen overlay during gacha explosion */}
          {showFlash && (
            <div className="absolute inset-0 bg-slate-900 z-40 animate-fade-out pointer-events-none rounded-lg" />
          )}

          {/* Holographic scanner laser lines for stages */}
          {drawing && (revealStage === 3 || revealStage === 4) && (
            <div className="absolute inset-x-0 h-0.5 bg-[#10b981] opacity-70 laser-line z-20" />
          )}

          {/* Dynamic glitch environment overlay for Mythic reveal */}
          {drawing && revealStage === 5 && ambientRarity === 'MYTHIC' && (
            <div className="absolute inset-0 bg-[#a855f7]/5 mix-blend-color-dodge pointer-events-none z-20 glitch-active" />
          )}

          {/* Quantum Chamber status log */}
          <div className="h-12 flex flex-col items-center justify-center mb-6 w-full z-10 text-center">
            {drawing ? (
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-black text-[#10b981] tracking-widest uppercase font-mono animate-pulse">
                  {stageText}
                </span>
                <span className="text-[8px] font-bold text-neutral-500 font-mono">
                  STAGE {revealStage} / 10
                </span>
              </div>
            ) : revealedCardId ? (
              <div className="bg-[#10b981]/10 border border-[#10b981]/30 text-[#10b981] text-[10px] font-black px-4 py-2 rounded-lg flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>ARTEFAK KUANTUM TERDEKRIPSI</span>
              </div>
            ) : (
              <p className="text-[9px] font-black text-neutral-500 uppercase tracking-widest">SIAPKAN KUNCI UNTUK INITIATE DRAW</p>
            )}
          </div>

          {/* Card Summoning Pod area */}
          <div className={cn(
            "relative w-full flex items-center justify-center z-10 h-76 mb-6",
            drawing && revealStage >= 2 && revealStage <= 4 && "animate-pulse",
            drawing && revealStage === 6 && "scale-105 duration-100",
            drawing && revealStage === 5 && ambientRarity === 'MYTHIC' && "glitch-active"
          )}>
            
            {/* Glowing pedestal beam under the card */}
            <div className="absolute bottom-2 w-36 h-2 bg-[#10b981]/12 blur-md rounded-full transform -skew-x-12 animate-pulse" />

            <QuantumCard3D 
              activeCinematicCard={activeCinematicCard} 
              drawing={drawing} 
              revealStage={revealStage} 
              isFlipped={isFlipped} 
            />

          </div>

          {/* Gacha Draw Controls */}
          <div className="w-full max-w-sm flex flex-col gap-3.5 z-10">
            <div className="grid grid-cols-2 gap-3.5">
              
              {/* Standard Draw Button */}
              <button
                onClick={() => triggerGachaPull('STANDARD_DRAW')}
                disabled={drawing || !userStatus || (userStatus.standardKeys < 1 && userStatus.energy < 30)}
                className={cn(
                  "py-3.5 rounded-lg font-black text-xs uppercase tracking-wider cursor-pointer border-2 transition-all duration-150 active:scale-95 flex flex-col items-center justify-center gap-0.5",
                  drawing 
                    ? "bg-slate-900 border-white/5 text-slate-400 cursor-not-allowed"
                    : userStatus && userStatus.standardKeys >= 1
                      ? "bg-gradient-to-b from-[#10b981] to-[#00e5ff]/80 text-slate-950 border-[#10b981] hover:brightness-110 shadow-[0_0_20px_rgba(16,185,129,0.3)] font-black"
                      : userStatus && userStatus.energy >= 30
                        ? "bg-gradient-to-b from-[#10b981]/80 to-[#10b981]/50 text-slate-100 border-[#10b981]/30 hover:brightness-110 shadow-[0_0_15px_rgba(16,185,129,0.2)] font-black"
                        : "bg-slate-900 border-white/5 text-slate-400 cursor-not-allowed opacity-50"
                )}
              >
                <span>Standard Draw</span>
                <span className="text-[9px] font-bold opacity-80 font-mono">
                  {userStatus && userStatus.standardKeys >= 1 
                    ? `${userStatus.standardKeys} Kunci` 
                    : userStatus && userStatus.energy >= 30 
                      ? "Gunakan 30 NRG" 
                      : "0 Kunci"}
                </span>
              </button>

              {/* Premium Draw Button */}
              <button
                onClick={() => triggerGachaPull('PREMIUM_DRAW')}
                disabled={drawing || !userStatus || (userStatus.premiumKeys < 1 && userStatus.balance < 250)}
                className={cn(
                  "py-3.5 rounded-lg font-black text-xs uppercase tracking-wider cursor-pointer border-2 transition-all duration-150 active:scale-95 flex flex-col items-center justify-center gap-0.5",
                  drawing 
                    ? "bg-slate-900 border-white/5 text-slate-400 cursor-not-allowed"
                    : userStatus && userStatus.premiumKeys >= 1
                      ? "bg-gradient-to-b from-[#9d4edd] to-[#ff0055]/80 text-slate-950 border-[#9d4edd] hover:brightness-110 shadow-[0_0_20px_rgba(157,78,221,0.3)] font-black"
                      : userStatus && userStatus.balance >= 250
                        ? "bg-gradient-to-b from-[#9d4edd]/80 to-[#ff0055]/50 text-slate-100 border-[#9d4edd]/30 hover:brightness-110 shadow-[0_0_15px_rgba(157,78,221,0.2)] font-black"
                        : "bg-slate-900 border-white/5 text-slate-400 cursor-not-allowed opacity-50"
                )}
              >
                <span>Premium Draw</span>
                <span className="text-[9px] font-bold opacity-80 font-mono">
                  {userStatus && userStatus.premiumKeys >= 1 
                    ? `${userStatus.premiumKeys} Kunci` 
                    : userStatus && userStatus.balance >= 250 
                      ? "Gunakan $0.25" 
                      : "0 Kunci"}
                </span>
              </button>

            </div>
          </div>

        </div>

        {/* Column 3: Key Shop (3 Cols on lg, 2 on md) */}
        <div className="lg:col-span-3 md:col-span-2 flex flex-col gap-1.5 md:gap-4 w-full">
          {/* Key Shop Panel */}
          <div className="bg-slate-900 border border-white/5 rounded-t-none rounded-b-md md:rounded-md p-4 sm:p-4 shadow-sm">
            <h3 className="text-xs font-bold text-[#10b981] uppercase tracking-wider font-mono mb-4 flex items-center gap-1.5">
              <span>Beli Kunci</span>
            </h3>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
              {/* Buy Standard Key via Energy */}
              <div className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-black/25 border border-white/5">
                <div>
                  <p className="text-xs font-bold text-slate-200">Standard Key</p>
                  <p className="text-[9px] text-neutral-500 mt-0.5">Beli dengan 30 Energi</p>
                </div>
                <button
                  onClick={() => handleKeyShopAction('BUY_KEY_ENERGY')}
                  disabled={!!processingAction || !userStatus || userStatus.energy < 30}
                  className="w-full py-2 rounded-lg bg-[#10b981]/10 border border-[#10b981]/25 text-[#10b981] hover:bg-[#10b981]/20 font-bold text-[10px] uppercase font-mono transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  Synthesize
                </button>
              </div>

              {/* Buy Premium Key via Balance */}
              <div className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-black/25 border border-white/5">
                <div>
                  <p className="text-xs font-bold text-slate-200">Premium Key</p>
                  <p className="text-[9px] text-neutral-500 mt-0.5">Beli dengan $0.25 Saldo</p>
                </div>
                <button
                  onClick={() => handleKeyShopAction('BUY_KEY_BALANCE')}
                  disabled={!!processingAction || !userStatus || userStatus.balance < 250}
                  className="w-full py-2 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 hover:bg-cyan-100 font-bold text-[10px] uppercase font-mono transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  Synthesize
                </button>
              </div>

              {/* Exchange Standard via 50 Fragments */}
              <div className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-black/25 border border-white/5">
                <div>
                  <p className="text-xs font-bold text-slate-200">Exchange Standard Key</p>
                  <p className="text-[9px] text-neutral-500 mt-0.5">Tukar dengan 50 Fragments</p>
                </div>
                <button
                  onClick={() => handleKeyShopAction('EXCHANGE_STANDARD')}
                  disabled={!!processingAction || !userStatus || userStatus.quantumFragments < 50}
                  className="w-full py-2 rounded-lg bg-slate-700 border border-white/5 text-slate-300 hover:bg-slate-200 font-bold text-[10px] uppercase font-mono transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  Exchange
                </button>
              </div>

              {/* Exchange Premium via 200 Fragments */}
              <div className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-black/25 border border-white/5">
                <div>
                  <p className="text-xs font-bold text-slate-200">Exchange Premium Key</p>
                  <p className="text-[9px] text-neutral-500 mt-0.5">Tukar dengan 200 Fragments</p>
                </div>
                <button
                  onClick={() => handleKeyShopAction('EXCHANGE_PREMIUM')}
                  disabled={!!processingAction || !userStatus || userStatus.quantumFragments < 200}
                  className="w-full py-2 rounded-lg bg-slate-700 border border-white/5 text-slate-300 hover:bg-slate-200 font-bold text-[10px] uppercase font-mono transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  Exchange
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Quantum Vault Collection Link Banner */}
      <div className="mt-1.5 md:mt-4 bg-slate-900 border border-white/5 rounded-lg p-4 md:p-4 shadow-sm relative overflow-hidden transition-all duration-300 hover:shadow-md">
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 text-left w-full md:w-auto">
            <div className="w-14 h-14 rounded-lg bg-black/25 border border-white/5 flex items-center justify-center text-slate-500 shrink-0">
              <Layers className="w-7 h-7 text-[#10b981]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-200 tracking-tight font-mono flex items-center gap-2">
                <span>Quantum Vault Collection</span>
                <span className="relative flex h-2 w-2 ml-1">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10b981]"></span>
                </span>
              </h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-xl">
                Semua kartu elemen fantasi yang Anda miliki disimpan di dalam Vault Koleksi khusus. 
                Lihat album elemen Anda secara visual 100% identik dengan kartu gacha, lakukan daur ulang, atau putar kartu 3D 360° Anda.
              </p>
            </div>
          </div>
          
          <div className="w-full md:w-80 flex flex-col items-end gap-3 shrink-0">
            <div className="w-full flex justify-between items-center text-xs font-mono">
              <span className="text-neutral-500 font-bold uppercase text-[9px]">Completion Progress</span>
              <span className="font-black text-slate-750">{albumProgressCount} / 14 Collected ({albumPercentage}%)</span>
            </div>
            <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden border border-white/5">
              <div 
                className="h-full bg-gradient-to-r from-[#10b981] to-[#00e5ff] rounded-full transition-all duration-1000"
                style={{ width: `${albumPercentage}%` }}
              />
            </div>
            <Link 
              href="/dashboard/game/quantum-vault/collection"
              className="w-full py-3 rounded-lg bg-[#10b981]/10 hover:bg-[#10b981]/15 border border-[#10b981]/25 text-[#10b981] font-bold text-xs tracking-wider uppercase cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5 font-sans"
            >
              <span>Buka Vault Koleksi Kartu</span>
              <ArrowRight className="w-4 h-4 text-[#10b981]" />
            </Link>
          </div>
        </div>
      </div>

      {/* Leaderboard Modal */}
      {showLeaderboard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-white/5 rounded-lg p-4 shadow-xl relative flex flex-col max-h-[90vh]">
            
            <button 
              onClick={() => {
                setShowLeaderboard(false)
                GameAudio.playClick()
              }}
              className="absolute top-4 right-4 text-neutral-500 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-100 tracking-tight flex items-center gap-2 font-mono mb-2 border-b border-white/5 pb-3">
              <Trophy className="w-5 h-5 text-[#10b981]" />
              <span>Quantum Hunters Leaderboard</span>
            </h3>

            <div className="overflow-y-auto pr-1 flex-1 py-2 space-y-2.5">
              {leaderboard.length > 0 ? (
                leaderboard.map((user, idx) => (
                  <div 
                    key={user.id} 
                    className={cn(
                      "flex justify-between items-center p-3.5 rounded-lg border border-white/5 text-xs transition-all",
                      user.isCurrentUser 
                        ? "bg-[#10b981]/5 border-[#10b981]/30 shadow-sm shadow-[#10b981]/5" 
                        : "bg-slate-900 border-white/5"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "w-6 h-6 rounded-lg flex items-center justify-center font-black font-mono text-[10px]",
                        idx === 0 ? "bg-yellow-400 text-slate-950" : idx === 1 ? "bg-slate-300 text-slate-950" : idx === 2 ? "bg-amber-600 text-slate-950" : "bg-neutral-900 text-neutral-400"
                      )}>
                        {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-slate-700 border border-white/5 flex items-center justify-center text-slate-500 font-bold uppercase">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-200 font-sans">{user.name}</p>
                          <p className="text-[9px] text-neutral-500 font-mono">
                            {user.uniqueOwned} / 14 Album | {user.mythicCount} Mythic
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-black text-[#00e5ff] font-mono text-sm">{user.quantumScore}</p>
                      <p className="text-[8px] text-neutral-500 font-mono uppercase font-bold">SCORE</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-neutral-500 text-xs font-mono">
                  Belum ada hunter terdaftar di data core.
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setShowLeaderboard(false)
                GameAudio.playClick()
              }}
              className="mt-4 w-full py-3.5 rounded-lg bg-slate-900 hover:bg-slate-700 border border-white/5 text-slate-200 font-bold text-xs tracking-wider uppercase cursor-pointer transition-all active:scale-95"
            >
              Tutup Database
            </button>

          </div>
        </div>
      )}

      {/* Help / Guide Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md bg-slate-900 border border-white/5 rounded-lg p-5 shadow-xl flex flex-col text-slate-200 z-50">
            <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
              <h3 className="text-xs font-bold text-[#10b981] uppercase tracking-wider font-mono flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#10b981]" />
                <span>Panduan Bermain</span>
              </h3>
              <button 
                onClick={() => {
                  setShowHelpModal(false)
                  GameAudio.playClick()
                }}
                className="text-neutral-500 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex flex-col gap-4 text-xs font-sans leading-relaxed">
              <div className="p-3 bg-black/25 border border-white/5 rounded-lg">
                <p className="font-bold text-slate-200 mb-1">🏆 Hadiah Album Lengkap</p>
                <p className="text-slate-400 text-[11px]">
                  Kumpulkan 14 kartu album unik (Common s.d. Legendary). Set lengkap ditukar langsung dengan <strong>Saldo $15.00 (Rp 225.000)</strong> + <strong>30 Hari VIP Pass</strong>!
                </p>
              </div>
              <div className="p-3 bg-black/25 border border-white/5 rounded-lg">
                <p className="font-bold text-slate-200 mb-1">🔑 Draw Kunci (Gacha)</p>
                <p className="text-slate-400 text-[11px]">
                  Gunakan <strong>Standard Key</strong> (beli dengan 30 Energi) atau <strong>Premium Key</strong> (beli dengan $0.25 saldo) untuk membuka Chamber dan menarik kartu elemen.
                </p>
              </div>
              <div className="p-3 bg-black/25 border border-white/5 rounded-lg">
                <p className="font-bold text-slate-200 mb-1">♻️ Daur Ulang Kartu Duplikat</p>
                <p className="text-slate-400 text-[11px]">
                  Kartu gacha duplikat yang berlebih dapat didaur ulang menjadi <strong>Quantum Fragments</strong> di halaman koleksi untuk ditukar kembali menjadi kunci gratis.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Album Complete / Grand Prize Redeem Success Modal */}
      {showRedeemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md bg-slate-900 border border-white/5 rounded-lg p-4 overflow-hidden shadow-xl text-center flex flex-col items-center">
            
            {/* Sunburst Rays */}
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none rounded-lg z-0">
              <div className="w-[500px] h-[500px] opacity-15 bg-[conic-gradient(from_0deg,transparent_0deg,transparent_15deg,#10b981_15deg,#10b981_30deg,transparent_30deg)] animate-spin-slow" />
            </div>

            <div className="w-16 h-16 rounded-full bg-gradient-to-b from-[#10b981] to-[#00e5ff] flex items-center justify-center shadow-lg relative z-10 mb-4 animate-bounce">
              <Trophy className="w-8 h-8 text-slate-950" />
            </div>

            <h2 className="text-xl font-black text-[#10b981] uppercase tracking-wider relative z-10 font-mono">QUANTUM VAULT UNLOCKED</h2>
            <p className="text-slate-600 text-xs mt-1 font-semibold max-w-[280px] relative z-10 font-sans">
              Selamat! Anda telah memverifikasi ke-14 artefak kuantum utama dan mencairkan hadiah album lengkap.
            </p>

            <div className="my-6 px-6 py-4 bg-slate-900 border border-white/5 rounded-lg relative z-10 shadow-inner w-full flex justify-between items-center font-mono">
              <div className="text-left">
                <span className="text-[8px] text-neutral-500 uppercase tracking-widest font-black block">SALDO DITAMBAHKAN</span>
                <span className="text-2xl font-black text-slate-100">$15.00</span>
              </div>
              <div className="text-right">
                <span className="text-[8px] text-neutral-500 uppercase tracking-widest font-black block">STATUS LAYANAN</span>
                <span className="text-xs font-black text-[#00e5ff]">VIP PASS +30 HARI</span>
              </div>
            </div>

            <button
              onClick={() => {
                setShowRedeemModal(false)
                GameAudio.playClick()
              }}
              className="w-full py-3.5 rounded-lg bg-gradient-to-r from-[#10b981] to-[#00e5ff] hover:brightness-110 text-slate-950 font-bold text-xs tracking-wider uppercase cursor-pointer shadow-lg active:scale-95 z-10 flex items-center justify-center gap-1.5"
            >
              <span>Klaim Hadiah Kuantum</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
