import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// Pola teks notifikasi tanpa emoticon
const WITHDRAW_AMOUNTS = [35000, 52500, 75000, 100000, 125000, 150000, 200000, 250000]

function formatRp(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount)
}

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ activity: null })
    }

    // Cek apakah bot diaktifkan
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "BOT_ENABLED" }
    })
    if (!setting || setting.value !== "true") {
      return NextResponse.json({ activity: null })
    }

    // Ambil pengaturan event yang aktif
    const eventSettings = await prisma.systemSetting.findMany({
      where: {
        key: { in: ["BOT_EVENT_REGISTER", "BOT_EVENT_VIP", "BOT_EVENT_WITHDRAW", "BOT_EVENT_TASK"] }
      }
    })

    const eventMap: Record<string, boolean> = {}
    for (const s of eventSettings) {
      eventMap[s.key] = s.value === "true"
    }

    const enabledTypes: string[] = []
    if (eventMap["BOT_EVENT_REGISTER"]) enabledTypes.push("REGISTER")
    if (eventMap["BOT_EVENT_VIP"]) enabledTypes.push("VIP_BUY")
    if (eventMap["BOT_EVENT_WITHDRAW"]) enabledTypes.push("WITHDRAW")
    if (eventMap["BOT_EVENT_TASK"]) enabledTypes.push("TASK_DONE")

    if (enabledTypes.length === 0) {
      return NextResponse.json({ activity: null })
    }

    // Ambil bot acak dari database
    const botCount = await prisma.user.count({ where: { isBot: true } })
    if (botCount === 0) {
      return NextResponse.json({ activity: null })
    }

    const randomSkip = Math.floor(Math.random() * botCount)
    const bot = await prisma.user.findFirst({
      where: { isBot: true },
      select: { name: true, botPersona: true },
      skip: randomSkip,
    })

    if (!bot) return NextResponse.json({ activity: null })

    const type = enabledTypes[Math.floor(Math.random() * enabledTypes.length)]
    const displayName = bot.name

    let message = ""
    let amount: number | null = null

    switch (type) {
      case "REGISTER":
        message = `${displayName} baru saja bergabung di CuanFlix`
        break
      case "VIP_BUY":
        message = `${displayName} baru saja mengaktifkan VIP Pass Premium`
        break
      case "WITHDRAW": {
        amount = WITHDRAW_AMOUNTS[Math.floor(Math.random() * WITHDRAW_AMOUNTS.length)]
        message = `${displayName} berhasil menarik saldo ${formatRp(amount)}`
        break
      }
      case "TASK_DONE":
        message = `${displayName} baru saja menyelesaikan tugas dan mendapat bonus`
        break
    }

    return NextResponse.json({
      activity: { type, message, displayName, amount }
    })
  } catch (err) {
    console.error("[bot-activity GET]", err)
    return NextResponse.json({ activity: null })
  }
}
