import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest, { params }: { params: Promise<any> }) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const { action } = await req.json() // "APPROVE" or "REJECT"

    const request = await prisma.unlockRequest.findUnique({
      where: { id }
    })

    if (!request) {
      return NextResponse.json({ error: "Permohonan tidak ditemukan" }, { status: 404 })
    }

    if (action === "APPROVE") {
      // Find the user by email
      const user = await prisma.user.findUnique({
        where: { email: request.email }
      })

      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            lockedAt: null,
            loginAttempts: 0
          }
        })
      }

      await prisma.unlockRequest.update({
        where: { id },
        data: { status: "RESOLVED" }
      })
    } else {
      await prisma.unlockRequest.update({
        where: { id },
        data: { status: "REJECTED" }
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to resolve unlock request:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
