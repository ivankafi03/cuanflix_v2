import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UlarTanggaStatus } from "@prisma/client"

// ─── Seeded RNG (mulberry32) — must match frontend exactly ───────────────────
function seededRng(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function idToSeed(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) {
    h = (Math.imul(31, h) + id.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

// Generate the same board layout as the frontend for this match ID
function generateBoardEffects(matchId: string): Record<number, number> {
  const seed = idToSeed(matchId)
  const rng = seededRng(seed)
  const effects: Record<number, number> = {}
  const usedSquares = new Set<number>([1, 100])
  const MIN_SPAN = 3

  const rowOf = (sq: number) => Math.floor((sq - 1) / 10)

  const visualColOf = (sq: number) => {
    const zb = sq - 1
    const row = Math.floor(zb / 10)
    const offset = zb % 10
    return row % 2 === 0 ? offset : 9 - offset
  }

  const tryAdd = (from: number, to: number): boolean => {
    if (from < 2 || from > 99 || to < 2 || to > 99) return false
    if (usedSquares.has(from) || usedSquares.has(to)) return false
    if (Math.abs(rowOf(from) - rowOf(to)) < MIN_SPAN) return false
    if (Math.abs(visualColOf(from) - visualColOf(to)) > 7) return false
    usedSquares.add(from)
    usedSquares.add(to)
    effects[from] = to
    return true
  }

  // Ladders
  let cnt = 0, att = 0
  while (cnt < 7 && att < 600) {
    att++
    const fromRow = Math.floor(rng() * 6)
    const maxSpan = Math.min(6, 8 - fromRow)
    if (maxSpan < MIN_SPAN) continue
    const span  = MIN_SPAN + Math.floor(rng() * (maxSpan - MIN_SPAN + 1))
    const toRow = fromRow + span
    const from  = fromRow * 10 + Math.floor(rng() * 10) + 1
    const to    = toRow   * 10 + Math.floor(rng() * 10) + 1
    if (tryAdd(from, to)) cnt++
  }

  // Snakes
  cnt = 0; att = 0
  while (cnt < 7 && att < 600) {
    att++
    const fromRow  = MIN_SPAN + Math.floor(rng() * (9 - MIN_SPAN))
    const maxToRow = fromRow - MIN_SPAN
    const toRow    = Math.floor(rng() * (maxToRow + 1))
    const from     = fromRow * 10 + Math.floor(rng() * 10) + 1
    const to       = toRow   * 10 + Math.floor(rng() * 10) + 1
    if (tryAdd(from, to)) cnt++
  }

  return effects
}

// ─── Process a single turn (shared by player and bot) ────────────────────────
function processTurn(
  currentPos: number,
  opponentPos: number,
  boardEffects: Record<number, number>,
  actorName: string
) {
  const roll = Math.floor(Math.random() * 6) + 1

  let newPos = currentPos + roll
  let logMessage = `${actorName} mengocok dadu dan mendapat ${roll}. Bergerak dari ${currentPos} ke ${newPos}.`

  // Over-roll: must land exactly on 100
  if (newPos > 100) {
    newPos = currentPos
    logMessage = `${actorName} mengocok dadu dan mendapat ${roll}, butuh tepat ${100 - currentPos} untuk menang (posisi tetap di ${currentPos}).`
  }

  // Snake / Ladder effect
  let finalPos = newPos
  let effectType: "none" | "snake" | "ladder" = "none"
  if (boardEffects[newPos] !== undefined) {
    finalPos = boardEffects[newPos]
    if (finalPos > newPos) {
      effectType = "ladder"
      logMessage += ` Naik tangga dari ${newPos} ke ${finalPos}!`
    } else {
      effectType = "snake"
      logMessage += ` Kena ular dari ${newPos} turun ke ${finalPos}!`
    }
  }

  // Sabotage: landing on opponent resets them to 1
  let opponentNewPos = opponentPos
  let deported = false
  if (finalPos === opponentPos && finalPos !== 1) {
    opponentNewPos = 1
    deported = true
    logMessage += ` Menabrak lawan! Mengirim lawan kembali ke petak 1!`
  }

  const isWin = finalPos === 100
  if (isWin) logMessage += ` Mencapai petak 100 dan memenangkan permainan!`

  return { roll, finalPos, opponentNewPos, effectType, deported, isWin, logMessage }
}

// ─── POST /api/game/ulartangga/match/[id]/roll ────────────────────────────────
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (!session || !session.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }
  const userId = session.user.id

  const { id } = await params

  try {
    const match = await prisma.ularTanggaMatch.findUnique({ where: { id } })

    if (!match) {
      return NextResponse.json({ message: "Permainan tidak ditemukan" }, { status: 404 })
    }

    if (match.status !== "PLAYING") {
      return NextResponse.json({ message: "Permainan belum dimulai atau sudah selesai" }, { status: 400 })
    }

    const botUser = await prisma.user.findUnique({ where: { email: "bot@cuanflix.com" } })
    const botId = botUser?.id ?? null

    // Determine if this is a player turn or a bot auto-turn request
    const isPlayerTurn = match.currentTurnId === userId
    const isBotTurn    = botId && match.currentTurnId === botId

    if (!isPlayerTurn && !isBotTurn) {
      return NextResponse.json({ message: "Ini bukan giliran Anda" }, { status: 400 })
    }

    // If it's a bot turn but the caller is not the bot route (they are the player
    // triggering the bot indirectly), allow it only when the opponent is the bot.
    // The frontend will call this endpoint a second time after a short delay when
    // it detects currentTurnId === botId.

    const boardEffects = generateBoardEffects(id)
    const isCreator    = match.creatorId === (isPlayerTurn ? userId : botId!)

    const currentPos  = isCreator ? match.creatorPos : match.joinerPos
    const opponentPos = isCreator ? match.joinerPos  : match.creatorPos
    const opponentId  = isCreator ? match.joinerId!  : match.creatorId
    const actorName   = isBotTurn ? "Bot" : "Anda"

    const { roll, finalPos, opponentNewPos, effectType, deported, isWin, logMessage } =
      processTurn(currentPos, opponentPos, boardEffects, actorName)

    const nextTurnId = isWin ? opponentId : opponentId  // after this turn, always switch

    let status: UlarTanggaStatus = match.status
    let winnerId: string | null = null
    if (isWin) {
      status   = UlarTanggaStatus.FINISHED
      winnerId = isBotTurn ? botId! : userId
    }

    const finalCreatorPos = isCreator ? finalPos      : opponentNewPos
    const finalJoinerPos  = isCreator ? opponentNewPos : finalPos

    // Build history entry
    const history = JSON.parse(match.diceHistory || "[]")
    history.push({
      userId:   isBotTurn ? botId! : userId,
      roll,
      from:     currentPos,
      to:       finalPos,
      effect:   effectType,
      deported,
      message:  logMessage,
      timestamp: new Date().toISOString()
    })

    // Persist state
    await prisma.$transaction(async (tx) => {
      if (isWin && !isBotTurn) {
        const wager = Number(match.wagerAmount)
        if (wager > 0) {
          const totalPool = wager * 2
          const winnings  = totalPool * 0.9
          const commission = totalPool - winnings

          const winnerUser = await tx.user.findUnique({
            where:  { id: userId },
            select: { balance: true }
          })
          if (winnerUser) {
            await tx.user.update({
              where: { id: userId },
              data:  { balance: { increment: winnings } }
            })
            await tx.transaction.create({
              data: {
                userId,
                type:          "TASK_EARNING",
                amount:        winnings,
                balanceBefore: Number(winnerUser.balance),
                balanceAfter:  Number(winnerUser.balance) + winnings,
                description:   "Kemenangan Ular Tangga PvP"
              }
            })
          }

          // Credit Admin platform fee commission
          const adminUser = await tx.user.findFirst({
            where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
          })
          if (adminUser) {
            const adminBefore = Number(adminUser.balance)
            const adminAfter = adminBefore + commission
            await tx.user.update({
              where: { id: adminUser.id },
              data: { balance: adminAfter }
            })
            await tx.transaction.create({
              data: {
                userId: adminUser.id,
                type: "ADMIN_ADJUSTMENT",
                amount: commission,
                balanceBefore: adminBefore,
                balanceAfter: adminAfter,
                description: `Pendapatan Platform: Komisi Kemenangan Ular Tangga Match ${id} 🎲`,
                refId: id
              }
            })
          }
        }
      }

      await tx.ularTanggaMatch.update({
        where: { id },
        data: {
          creatorPos:    finalCreatorPos,
          joinerPos:     finalJoinerPos,
          currentTurnId: nextTurnId,
          status,
          winnerId:      winnerId ?? undefined,
          diceHistory:   JSON.stringify(history),
          lastMoveAt:    new Date()
        }
      })
    })

    return NextResponse.json({
      success:  true,
      roll,
      from:     currentPos,
      to:       finalPos,
      effect:   effectType,
      deported,
      isWin,
      isBotTurn: !!isBotTurn
    })
  } catch (error: any) {
    console.error("Dice roll error:", error)
    return NextResponse.json({ message: "Gagal memproses giliran" }, { status: 500 })
  }
}
