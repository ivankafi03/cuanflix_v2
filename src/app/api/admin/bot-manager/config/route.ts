import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const BOT_DEFAULT_SETTINGS: Record<string, string> = {
  BOT_ENABLED: "false",
  BOT_INTERVAL_MIN: "60",
  BOT_INTERVAL_MAX: "180",
  BOT_EVENT_REGISTER: "true",
  BOT_EVENT_VIP: "true",
  BOT_EVENT_WITHDRAW: "true",
  BOT_EVENT_TASK: "true",
  BOT_CUSTOM_NAMES: "",
}

export async function GET() {
  try {
    const session = await auth()
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: Object.keys(BOT_DEFAULT_SETTINGS) } }
    })

    const result: Record<string, string> = { ...BOT_DEFAULT_SETTINGS }
    for (const s of settings) {
      result[s.key] = s.value
    }

    const botCount = await prisma.user.count({ where: { isBot: true } })

    return NextResponse.json({
      enabled: result.BOT_ENABLED === "true",
      intervalMin: parseInt(result.BOT_INTERVAL_MIN),
      intervalMax: parseInt(result.BOT_INTERVAL_MAX),
      eventRegister: result.BOT_EVENT_REGISTER === "true",
      eventVip: result.BOT_EVENT_VIP === "true",
      eventWithdraw: result.BOT_EVENT_WITHDRAW === "true",
      eventTask: result.BOT_EVENT_TASK === "true",
      customNames: result.BOT_CUSTOM_NAMES,
      botCount,
    })
  } catch (err) {
    console.error("[bot-manager/config GET]", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const {
      enabled, intervalMin, intervalMax,
      eventRegister, eventVip, eventWithdraw, eventTask, customNames
    } = body

    const settingsToUpsert = [
      { key: "BOT_ENABLED", value: String(!!enabled), label: "Bot Aktivitas Palsu: Status" },
      { key: "BOT_INTERVAL_MIN", value: String(Math.max(10, parseInt(intervalMin) || 60)), label: "Bot: Jeda Minimum (detik)" },
      { key: "BOT_INTERVAL_MAX", value: String(Math.max(20, parseInt(intervalMax) || 180)), label: "Bot: Jeda Maksimum (detik)" },
      { key: "BOT_EVENT_REGISTER", value: String(!!eventRegister), label: "Bot Event: Pendaftaran Baru" },
      { key: "BOT_EVENT_VIP", value: String(!!eventVip), label: "Bot Event: Pembelian VIP" },
      { key: "BOT_EVENT_WITHDRAW", value: String(!!eventWithdraw), label: "Bot Event: Penarikan Saldo" },
      { key: "BOT_EVENT_TASK", value: String(!!eventTask), label: "Bot Event: Penyelesaian Tugas" },
      { key: "BOT_CUSTOM_NAMES", value: String(customNames || ""), label: "Bot: Daftar Nama Kustom" },
    ]

    await Promise.all(
      settingsToUpsert.map(s =>
        prisma.systemSetting.upsert({
          where: { key: s.key },
          update: { value: s.value, label: s.label },
          create: { key: s.key, value: s.value, label: s.label },
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("[bot-manager/config POST]", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
