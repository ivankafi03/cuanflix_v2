import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import fs from "fs"
import path from "path"

const chatsDir = path.join(process.cwd(), "public", "support-chats")

// Helper to ensure directory exists
function ensureDir() {
  if (!fs.existsSync(chatsDir)) {
    fs.mkdirSync(chatsDir, { recursive: true })
  }
}

function getChatPath(userId: string) {
  return path.join(chatsDir, `support-${userId}.json`)
}

function readChatFile(userId: string) {
  ensureDir()
  const filePath = getChatPath(userId)
  try {
    if (!fs.existsSync(filePath)) {
      return []
    }
    const data = fs.readFileSync(filePath, "utf-8")
    return JSON.parse(data)
  } catch (e) {
    console.error("Failed to read support chat file:", e)
    return []
  }
}

function writeChatFile(userId: string, messages: any[]) {
  ensureDir()
  const filePath = getChatPath(userId)
  try {
    fs.writeFileSync(filePath, JSON.stringify(messages, null, 2), "utf-8")
  } catch (e) {
    console.error("Failed to write support chat file:", e)
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const memberId = searchParams.get("memberId")

  ensureDir()

  // ADMIN: View tickets list OR specific ticket
  if (session.user.role === "ADMIN") {
    if (memberId) {
      // Return specific member's support chat
      const messages = readChatFile(memberId)
      return NextResponse.json(messages)
    } else {
      // Return list of all members who have created support tickets
      const files = fs.readdirSync(chatsDir)
      const tickets: any[] = []

      for (const file of files) {
        if (file.startsWith("support-") && file.endsWith(".json")) {
          const uId = file.replace("support-", "").replace(".json", "")
          
          // Fetch user details
          const u = await prisma.user.findUnique({
            where: { id: uId },
            select: { id: true, name: true, email: true, avatar: true }
          })

          if (u) {
            const messages = readChatFile(uId)
            const lastMsg = messages[messages.length - 1]
            tickets.push({
              memberId: u.id,
              name: u.name,
              email: u.email,
              avatar: u.avatar || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80`,
              lastMessage: lastMsg ? lastMsg.text : "Belum ada obrolan",
              time: lastMsg ? lastMsg.createdAt : new Date().toISOString(),
              unread: messages.filter((m: any) => m.sender === "USER" && !m.isRead).length
            })
          }
        }
      }

      // Sort tickets by last message timestamp desc
      tickets.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      return NextResponse.json(tickets)
    }
  }

  // MEMBER: View their own ticket
  const messages = readChatFile(session.user.id)
  
  // Mark admin replies as read when member opens it
  let changed = false
  const updated = messages.map((m: any) => {
    if (m.sender === "ADMIN" && !m.isRead) {
      m.isRead = true
      changed = true
    }
    return m
  })
  if (changed) {
    writeChatFile(session.user.id, updated)
  }

  return NextResponse.json(updated)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: "Unauthorized" }, { status: 401 })

  try {
    const { text, memberId } = await req.json()
    if (!text || !text.trim()) {
      return NextResponse.json({ message: "Pesan tidak boleh kosong" }, { status: 400 })
    }

    const newMessage = {
      id: `support-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: text.trim(),
      sender: session.user.role === "ADMIN" ? "ADMIN" : "USER",
      senderName: session.user.name,
      createdAt: new Date().toISOString(),
      isRead: false,
    }

    // Determine which chat file to write to
    const targetUserId = session.user.role === "ADMIN" ? memberId : session.user.id
    if (!targetUserId) {
      return NextResponse.json({ message: "MemberId wajib ditentukan oleh admin" }, { status: 400 })
    }

    const messages = readChatFile(targetUserId)
    
    // Mark opposite messages as read
    const updated = messages.map((m: any) => {
      if (session.user.role === "ADMIN" && m.sender === "USER") m.isRead = true
      if (session.user.role !== "ADMIN" && m.sender === "ADMIN") m.isRead = true
      return m
    })

    updated.push(newMessage)
    writeChatFile(targetUserId, updated)

    return NextResponse.json(newMessage)
  } catch (e) {
    console.error("Failed to send support message:", e)
    return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 })
  }
}
