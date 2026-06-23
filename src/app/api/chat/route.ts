import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import fs from "fs"
import path from "path"

const chatFilePath = path.join(process.cwd(), "public", "chat-history.json")

function getChatHistory() {
  try {
    // Ensure public folder exists
    const publicDir = path.join(process.cwd(), "public")
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true })
    }

    if (!fs.existsSync(chatFilePath)) {
      const initial: any[] = []
      fs.writeFileSync(chatFilePath, JSON.stringify(initial, null, 2), "utf-8")
      return initial
    }
    const data = fs.readFileSync(chatFilePath, "utf-8")
    return JSON.parse(data)
  } catch (e) {
    console.error("Failed to read chat history:", e)
    return []
  }
}

function saveChatHistory(history: any[]) {
  try {
    const trimmed = history.slice(-150)
    fs.writeFileSync(chatFilePath, JSON.stringify(trimmed, null, 2), "utf-8")
  } catch (e) {
    console.error("Failed to save chat history:", e)
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  const history = getChatHistory()
  return NextResponse.json(history)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  try {
    const { text } = await req.json()
    if (!text || !text.trim()) {
      return NextResponse.json({ message: "Pesan tidak boleh kosong" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id }
    })

    if (!user) return NextResponse.json({ message: "User tidak ditemukan" }, { status: 404 })

    const newMessage = {
      id: `chat-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      avatar: user.avatar || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80`,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    }

    const history = getChatHistory()
    history.push(newMessage)
    saveChatHistory(history)

    return NextResponse.json(newMessage)
  } catch (e) {
    console.error("Failed to send chat message:", e)
    return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const { messageId } = await req.json()
    if (!messageId) {
      return NextResponse.json({ message: "ID pesan dibutuhkan" }, { status: 400 })
    }

    const history = getChatHistory()
    const updatedHistory = history.filter((m: any) => m.id !== messageId)

    if (history.length === updatedHistory.length) {
      return NextResponse.json({ message: "Pesan tidak ditemukan" }, { status: 404 })
    }

    saveChatHistory(updatedHistory)
    return NextResponse.json({ message: "Pesan berhasil dihapus untuk semua" })
  } catch (e) {
    console.error("Failed to delete chat message:", e)
    return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 })
  }
}
