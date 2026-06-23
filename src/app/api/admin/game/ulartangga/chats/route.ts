import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const matches = await prisma.ularTanggaMatch.findMany({
      where: {
        NOT: [
          { chatHistory: "[]" },
          { chatHistory: "" }
        ]
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        joiner: { select: { id: true, name: true, email: true } }
      },
      orderBy: { updatedAt: "desc" }
    })

    return NextResponse.json({ success: true, matches })
  } catch (error: any) {
    console.error("Admin matches retrieve error:", error)
    return NextResponse.json({ message: "Gagal mengambil data obrolan" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const { matchId, messageId } = await req.json()

    if (!matchId) {
      return NextResponse.json({ message: "ID pertandingan wajib diisi" }, { status: 400 })
    }

    const match = await prisma.ularTanggaMatch.findUnique({
      where: { id: matchId }
    })

    if (!match) {
      return NextResponse.json({ message: "Pertandingan tidak ditemukan" }, { status: 404 })
    }

    if (messageId) {
      // Delete specific message
      let chatHistory = []
      try {
        chatHistory = JSON.parse(match.chatHistory || "[]")
      } catch (e) {
        chatHistory = []
      }

      const updatedHistory = chatHistory.filter((msg: any) => msg.id !== messageId)

      await prisma.ularTanggaMatch.update({
        where: { id: matchId },
        data: {
          chatHistory: JSON.stringify(updatedHistory)
        }
      })

      return NextResponse.json({ success: true, message: "Pesan berhasil dihapus" })
    } else {
      // Clear all chats in the match
      await prisma.ularTanggaMatch.update({
        where: { id: matchId },
        data: {
          chatHistory: "[]"
        }
      })

      return NextResponse.json({ success: true, message: "Seluruh obrolan pertandingan berhasil dibersihkan" })
    }
  } catch (error: any) {
    console.error("Admin chat deletion error:", error)
    return NextResponse.json({ message: "Gagal menghapus obrolan" }, { status: 500 })
  }
}
