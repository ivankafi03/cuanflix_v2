import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const { message } = await req.json()

  if (!message || !message.trim()) {
    return NextResponse.json({ message: "Pesan tidak boleh kosong" }, { status: 400 })
  }

  if (message.length > 200) {
    return NextResponse.json({ message: "Pesan terlalu panjang (maksimal 200 karakter)" }, { status: 400 })
  }

  try {
    const match = await prisma.ularTanggaMatch.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true } },
        joiner: { select: { id: true, name: true } }
      }
    })

    if (!match) {
      return NextResponse.json({ message: "Pertandingan tidak ditemukan" }, { status: 404 })
    }

    // Check if the user is a participant of the match
    const isCreator = match.creatorId === session.user.id
    const isJoiner = match.joinerId === session.user.id

    if (!isCreator && !isJoiner) {
      return NextResponse.json({ message: "Anda bukan peserta dalam pertandingan ini" }, { status: 403 })
    }

    if (match.status !== "PLAYING") {
      return NextResponse.json({ message: "Pertandingan tidak sedang aktif" }, { status: 400 })
    }

    const senderName = isCreator ? match.creator.name : (match.joiner?.name || "Lawan")

    const chatHistory = JSON.parse(match.chatHistory || "[]")
    
    // Add new message
    const newMessage = {
      id: Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      senderId: session.user.id,
      senderName,
      message: message.trim(),
      createdAt: new Date().toISOString()
    }

    chatHistory.push(newMessage)

    // Save back to DB
    await prisma.ularTanggaMatch.update({
      where: { id },
      data: {
        chatHistory: JSON.stringify(chatHistory)
      }
    })

    return NextResponse.json({ message: "Pesan terkirim", chat: newMessage })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ message: "Kesalahan internal server" }, { status: 500 })
  }
}
