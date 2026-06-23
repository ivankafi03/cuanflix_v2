import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const ALBUM_CARD_IDS = [
  'card_bronze_core',
  'card_silver_core',
  'card_gold_core',
  'card_titanium_core',
  'card_carbon_core',
  'card_platinum_core',
  'card_sapphire_matrix',
  'card_ruby_matrix',
  'card_topaz_matrix',
  'card_amethyst_matrix',
  'card_emerald_nexus',
  'card_diamond_nexus',
  'card_obsidian_nexus',
  'card_crown_protocol'
]

const MYTHIC_CARD_ID = 'card_quantum_singularity'
const ALL_CARD_IDS = [...ALBUM_CARD_IDS, MYTHIC_CARD_ID]

const CARDS_METADATA: Record<string, { label: string; rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC'; score: number; fragmentValue: number }> = {
  card_bronze_core: { label: 'Earth Essence', rarity: 'COMMON', score: 10, fragmentValue: 1 },
  card_silver_core: { label: 'Water Drop', rarity: 'COMMON', score: 10, fragmentValue: 1 },
  card_gold_core: { label: 'Fire Spark', rarity: 'COMMON', score: 10, fragmentValue: 1 },
  card_titanium_core: { label: 'Wind Breeze', rarity: 'COMMON', score: 10, fragmentValue: 1 },
  card_carbon_core: { label: 'Stone Fragment', rarity: 'COMMON', score: 10, fragmentValue: 1 },
  card_platinum_core: { label: 'Leaf Bud', rarity: 'COMMON', score: 10, fragmentValue: 1 },
  card_sapphire_matrix: { label: 'Ice Shard', rarity: 'RARE', score: 50, fragmentValue: 5 },
  card_ruby_matrix: { label: 'Lightning Spark', rarity: 'RARE', score: 50, fragmentValue: 5 },
  card_topaz_matrix: { label: 'Sand Crystal', rarity: 'RARE', score: 50, fragmentValue: 5 },
  card_amethyst_matrix: { label: 'Gravity Orb', rarity: 'RARE', score: 50, fragmentValue: 5 },
  card_emerald_nexus: { label: 'Forest Heart', rarity: 'EPIC', score: 200, fragmentValue: 15 },
  card_diamond_nexus: { label: 'Holy Light', rarity: 'EPIC', score: 200, fragmentValue: 15 },
  card_obsidian_nexus: { label: 'Shadow Abyss', rarity: 'EPIC', score: 200, fragmentValue: 15 },
  card_crown_protocol: { label: 'Cosmic Crown', rarity: 'LEGENDARY', score: 1000, fragmentValue: 50 },
  card_quantum_singularity: { label: 'Genesis Spark', rarity: 'MYTHIC', score: 5000, fragmentValue: 100 }
}

function calculateQuantumScore(collection: Record<string, number>): number {
  let score = 0
  ALL_CARD_IDS.forEach(id => {
    const qty = collection[id] || 0
    if (qty > 0) {
      score += qty * CARDS_METADATA[id].score
    }
  })
  return score
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id
  let body: any = {}
  try {
    body = await req.json()
  } catch (e) {
    return NextResponse.json({ message: 'Request body tidak valid' }, { status: 400 })
  }

  const action = body.action

  try {
    // 1. Fetch user game status & user
    const [gameStatus, user] = await Promise.all([
      prisma.userGameStatus.findUnique({ where: { userId } }),
      prisma.user.findUnique({ where: { id: userId }, select: { balance: true, name: true, isBanned: true } })
    ])

    if (!gameStatus || !user) {
      return NextResponse.json({ message: 'Data user tidak ditemukan' }, { status: 404 })
    }

    // Cek status banned
    if ((user as any).isBanned) {
      return NextResponse.json({ message: 'Akun Anda telah dinonaktifkan.' }, { status: 403 })
    }

    // Parse the current card collection
    let collection: Record<string, number> = {}
    try {
      collection = JSON.parse(gameStatus.cardsJson || "{}")
    } catch (e) {
      collection = {}
    }

    // Ensure all keys exist
    ALL_CARD_IDS.forEach(id => {
      if (typeof collection[id] !== 'number') {
        collection[id] = 0
      }
    })

    if (action === 'BUY_KEY_ENERGY') {
      const ENERGY_COST = 30
      if (gameStatus.energy < ENERGY_COST) {
        return NextResponse.json({ message: 'Energi tidak cukup. Butuh 30 Energi.' }, { status: 400 })
      }

      await prisma.$transaction(async (tx) => {
        await tx.userGameStatus.update({
          where: { userId },
          data: {
            energy: { decrement: ENERGY_COST },
            standardKeys: { increment: 1 }
          }
        })
      })

      const updated = await prisma.userGameStatus.findUnique({ where: { userId } })
      return NextResponse.json({
        message: 'Sukses membeli Standard Key.',
        status: {
          energy: updated?.energy || 0,
          balance: Number(user.balance),
          standardKeys: updated?.standardKeys || 0,
          premiumKeys: updated?.premiumKeys || 0,
          quantumFragments: updated?.quantumFragments || 0,
          quantumScore: updated?.quantumScore || 0,
          cards: collection
        }
      })

    } else if (action === 'BUY_KEY_BALANCE') {
      const BALANCE_COST = 250 // $0.25
      const currentBalance = Number(user.balance)
      if (currentBalance < BALANCE_COST) {
        return NextResponse.json({ message: 'Saldo tidak cukup. Butuh $0.25.' }, { status: 400 })
      }

      const balanceBefore = currentBalance
      const balanceAfter = currentBalance - BALANCE_COST

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { balance: { decrement: BALANCE_COST } }
        })
        await tx.userGameStatus.update({
          where: { userId },
          data: { premiumKeys: { increment: 1 } }
        })
        await tx.transaction.create({
          data: {
            userId,
            type: 'ADMIN_ADJUSTMENT',
            amount: -BALANCE_COST,
            balanceBefore,
            balanceAfter,
            description: 'Pembelian Kunci Premium Quantum Vault 💎',
            refId: 'gacha_key_premium'
          }
        })

        // Credit Admin platform fee for Premium Key Purchase
        const adminUser = await tx.user.findFirst({
          where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
        })
        if (adminUser) {
          const adminBefore = Number(adminUser.balance)
          const adminAfter = adminBefore + BALANCE_COST
          await tx.user.update({
            where: { id: adminUser.id },
            data: { balance: adminAfter }
          })
          await tx.transaction.create({
            data: {
              userId: adminUser.id,
              type: "ADMIN_ADJUSTMENT",
              amount: BALANCE_COST,
              balanceBefore: adminBefore,
              balanceAfter: adminAfter,
              description: `Pendapatan Platform: Pembelian Kunci Premium dari ${user.name || 'User'}`,
              refId: 'gacha_key_premium'
            }
          })
        }
      })

      const [updatedStatus, updatedUser] = await Promise.all([
        prisma.userGameStatus.findUnique({ where: { userId } }),
        prisma.user.findUnique({ where: { id: userId }, select: { balance: true } })
      ])

      return NextResponse.json({
        message: 'Sukses membeli Premium Key.',
        status: {
          energy: updatedStatus?.energy || 0,
          balance: updatedUser ? Number(updatedUser.balance) : 0,
          standardKeys: updatedStatus?.standardKeys || 0,
          premiumKeys: updatedStatus?.premiumKeys || 0,
          quantumFragments: updatedStatus?.quantumFragments || 0,
          quantumScore: updatedStatus?.quantumScore || 0,
          cards: collection
        }
      })

    } else if (action === 'EXCHANGE_STANDARD') {
      const FRAG_COST = 50
      if (gameStatus.quantumFragments < FRAG_COST) {
        return NextResponse.json({ message: 'Pecahan Quantum tidak cukup. Butuh 50 Fragments.' }, { status: 400 })
      }

      await prisma.$transaction(async (tx) => {
        await tx.userGameStatus.update({
          where: { userId },
          data: {
            quantumFragments: { decrement: FRAG_COST },
            standardKeys: { increment: 1 }
          }
        })
      })

      const updated = await prisma.userGameStatus.findUnique({ where: { userId } })
      return NextResponse.json({
        message: 'Sukses menukar 50 Pecahan dengan 1 Standard Key.',
        status: {
          energy: updated?.energy || 0,
          balance: Number(user.balance),
          standardKeys: updated?.standardKeys || 0,
          premiumKeys: updated?.premiumKeys || 0,
          quantumFragments: updated?.quantumFragments || 0,
          quantumScore: updated?.quantumScore || 0,
          cards: collection
        }
      })

    } else if (action === 'EXCHANGE_PREMIUM') {
      const FRAG_COST = 200
      if (gameStatus.quantumFragments < FRAG_COST) {
        return NextResponse.json({ message: 'Pecahan Quantum tidak cukup. Butuh 200 Fragments.' }, { status: 400 })
      }

      await prisma.$transaction(async (tx) => {
        await tx.userGameStatus.update({
          where: { userId },
          data: {
            quantumFragments: { decrement: FRAG_COST },
            premiumKeys: { increment: 1 }
          }
        })
      })

      const updated = await prisma.userGameStatus.findUnique({ where: { userId } })
      return NextResponse.json({
        message: 'Sukses menukar 200 Pecahan dengan 1 Premium Key.',
        status: {
          energy: updated?.energy || 0,
          balance: Number(user.balance),
          standardKeys: updated?.standardKeys || 0,
          premiumKeys: updated?.premiumKeys || 0,
          quantumFragments: updated?.quantumFragments || 0,
          quantumScore: updated?.quantumScore || 0,
          cards: collection
        }
      })

    } else if (action === 'STANDARD_DRAW' || action === 'PREMIUM_DRAW') {
      const isPremium = action === 'PREMIUM_DRAW'
      const keyField = isPremium ? 'premiumKeys' : 'standardKeys'
      
      if ((gameStatus[keyField] || 0) < 1) {
        return NextResponse.json({ message: `Tidak memiliki ${isPremium ? 'Premium' : 'Standard'} Key.` }, { status: 400 })
      }

      // Draw algorithm
      const rand = Math.random()
      let rolledCardId = 'card_bronze_core'

      if (isPremium) {
        // Premium Probabilities:
        // RARE (60%): Sapphire, Ruby, Topaz, Amethyst
        // EPIC (34%): Emerald, Diamond, Obsidian
        // LEGENDARY (5%): Crown Protocol
        // MYTHIC (1%): Quantum Singularity
        if (rand < 0.60) {
          const sub = Math.floor(Math.random() * 4)
          rolledCardId = ['card_sapphire_matrix', 'card_ruby_matrix', 'card_topaz_matrix', 'card_amethyst_matrix'][sub]
        } else if (rand < 0.94) {
          const sub = Math.floor(Math.random() * 3)
          rolledCardId = ['card_emerald_nexus', 'card_diamond_nexus', 'card_obsidian_nexus'][sub]
        } else if (rand < 0.99) {
          rolledCardId = 'card_crown_protocol'
        } else {
          rolledCardId = 'card_quantum_singularity'
        }
      } else {
        // Standard Probabilities:
        // COMMON (65%): Bronze, Silver, Gold, Titanium, Carbon, Platinum
        // RARE (24.5%): Sapphire, Ruby, Topaz, Amethyst
        // EPIC (9.9%): Emerald, Diamond, Obsidian
        // LEGENDARY (0.5%): Crown Protocol
        // MYTHIC (0.1%): Quantum Singularity
        if (rand < 0.65) {
          const sub = Math.floor(Math.random() * 6)
          rolledCardId = ['card_bronze_core', 'card_silver_core', 'card_gold_core', 'card_titanium_core', 'card_carbon_core', 'card_platinum_core'][sub]
        } else if (rand < 0.895) {
          const sub = Math.floor(Math.random() * 4)
          rolledCardId = ['card_sapphire_matrix', 'card_ruby_matrix', 'card_topaz_matrix', 'card_amethyst_matrix'][sub]
        } else if (rand < 0.994) {
          const sub = Math.floor(Math.random() * 3)
          rolledCardId = ['card_emerald_nexus', 'card_diamond_nexus', 'card_obsidian_nexus'][sub]
        } else if (rand < 0.999) {
          rolledCardId = 'card_crown_protocol'
        } else {
          rolledCardId = 'card_quantum_singularity'
        }
      }

      collection[rolledCardId] = (collection[rolledCardId] || 0) + 1
      const newScore = calculateQuantumScore(collection)

      await prisma.$transaction(async (tx) => {
        await tx.userGameStatus.update({
          where: { userId },
          data: {
            [keyField]: { decrement: 1 },
            cardsJson: JSON.stringify(collection),
            quantumScore: newScore,
            lastPlayAt: new Date()
          }
        })
      })

      const updated = await prisma.userGameStatus.findUnique({ where: { userId } })
      return NextResponse.json({
        message: `Draw Sukses! Anda mendapatkan ${CARDS_METADATA[rolledCardId].label}.`,
        cardId: rolledCardId,
        metadata: CARDS_METADATA[rolledCardId],
        status: {
          energy: updated?.energy || 0,
          balance: Number(user.balance),
          standardKeys: updated?.standardKeys || 0,
          premiumKeys: updated?.premiumKeys || 0,
          quantumFragments: updated?.quantumFragments || 0,
          quantumScore: updated?.quantumScore || 0,
          cards: collection
        }
      })

    } else if (action === 'RECYCLE') {
      const { cardId } = body
      if (!cardId || !ALL_CARD_IDS.includes(cardId)) {
        return NextResponse.json({ message: 'Kartu tidak valid.' }, { status: 400 })
      }

      const currentQty = collection[cardId] || 0
      if (currentQty <= 1) {
        return NextResponse.json({ message: 'Tidak dapat mendaur ulang kartu utama (min. harus punya 2 lembar).' }, { status: 400 })
      }

      const cardMeta = CARDS_METADATA[cardId]
      const fragRefund = cardMeta.fragmentValue

      collection[cardId] = currentQty - 1
      const newScore = calculateQuantumScore(collection)

      await prisma.$transaction(async (tx) => {
        await tx.userGameStatus.update({
          where: { userId },
          data: {
            cardsJson: JSON.stringify(collection),
            quantumFragments: { increment: fragRefund },
            quantumScore: newScore
          }
        })
      })

      const updated = await prisma.userGameStatus.findUnique({ where: { userId } })
      return NextResponse.json({
        message: `Sukses mendaur ulang 1 duplikat ${cardMeta.label}. Anda memperoleh +${fragRefund} Pecahan Quantum.`,
        status: {
          energy: updated?.energy || 0,
          balance: Number(user.balance),
          standardKeys: updated?.standardKeys || 0,
          premiumKeys: updated?.premiumKeys || 0,
          quantumFragments: updated?.quantumFragments || 0,
          quantumScore: updated?.quantumScore || 0,
          cards: collection
        }
      })

    } else if (action === 'REDEEM') {
      // Check for album completion (Requires 14 album cards, excluding mythic)
      const hasAll = ALBUM_CARD_IDS.every(id => (collection[id] || 0) >= 1)
      if (!hasAll) {
        return NextResponse.json({ message: 'Album belum lengkap! Kumpulkan ke-14 kartu album.' }, { status: 400 })
      }

      // Deduct 1 of each album card
      ALBUM_CARD_IDS.forEach(id => {
        collection[id] = collection[id] - 1
      })

      const newScore = calculateQuantumScore(collection)
      const REWARD_VALUE = 15000 // $15.00
      const currentBalance = Number(user.balance)
      const balanceBefore = currentBalance
      const balanceAfter = currentBalance + REWARD_VALUE

      // Calculate new VIP date
      const now = new Date()
      const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { vipUntil: true } })
      let currentVipUntil = dbUser?.vipUntil ? new Date(dbUser.vipUntil) : null
      let nextVipUntil = new Date()
      if (currentVipUntil && currentVipUntil > now) {
        nextVipUntil = new Date(currentVipUntil.getTime() + 30 * 24 * 60 * 60 * 1000)
      } else {
        nextVipUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      }

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: {
            balance: { increment: REWARD_VALUE },
            vipUntil: nextVipUntil
          }
        })
        await tx.userGameStatus.update({
          where: { userId },
          data: {
            cardsJson: JSON.stringify(collection),
            quantumScore: newScore
          }
        })
        await tx.transaction.create({
          data: {
            userId,
            type: 'ADMIN_ADJUSTMENT',
            amount: REWARD_VALUE,
            balanceBefore,
            balanceAfter,
            description: 'Redeem CuanFlix Quantum Vault Album Terpenuhi! 🏆',
            refId: 'quantum_vault_redeem'
          }
        })
        await tx.notification.create({
          data: {
            userId,
            title: 'Quantum Vault Album Selesai!',
            message: 'Selamat! Album Quantum Vault Anda telah ditukar dengan hadiah $15.00 saldo dan VIP Pass 30 Hari.',
            type: 'SYSTEM'
          }
        })
      })

      const [updatedStatus, updatedUser] = await Promise.all([
        prisma.userGameStatus.findUnique({ where: { userId } }),
        prisma.user.findUnique({ where: { id: userId } })
      ])

      return NextResponse.json({
        message: 'Selamat! Penukaran album sukses. Saldo $15.00 dan VIP 30 Hari telah aktif.',
        status: {
          energy: updatedStatus?.energy || 0,
          balance: updatedUser ? Number(updatedUser.balance) : 0,
          standardKeys: updatedStatus?.standardKeys || 0,
          premiumKeys: updatedStatus?.premiumKeys || 0,
          quantumFragments: updatedStatus?.quantumFragments || 0,
          quantumScore: updatedStatus?.quantumScore || 0,
          cards: collection
        }
      })

    } else {
      return NextResponse.json({ message: 'Aksi tidak dikenal.' }, { status: 400 })
    }

  } catch (error) {
    console.error('Quantum Vault Gacha error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan internal server.' }, { status: 500 })
  }
}
