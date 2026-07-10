import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"))
    const limit = 20
    const skip = (page - 1) * limit

    const [bots, total] = await Promise.all([
      prisma.user.findMany({
        where: { isBot: true },
        select: {
          id: true,
          name: true,
          botPersona: true,
          xp: true,
          level: { select: { name: true } },
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.user.count({ where: { isBot: true } }),
    ])

    return NextResponse.json({ bots, total, pages: Math.ceil(total / limit), page })
  } catch (err) {
    console.error("[bot-manager/bots GET]", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { ids, deleteAll } = body

    if (deleteAll === true) {
      const result = await prisma.user.deleteMany({ where: { isBot: true } })
      return NextResponse.json({ success: true, deleted: result.count })
    }

    if (Array.isArray(ids) && ids.length > 0) {
      const result = await prisma.user.deleteMany({
        where: { id: { in: ids }, isBot: true }
      })
      return NextResponse.json({ success: true, deleted: result.count })
    }

    return NextResponse.json({ error: "No target specified" }, { status: 400 })
  } catch (err) {
    console.error("[bot-manager/bots DELETE]", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
