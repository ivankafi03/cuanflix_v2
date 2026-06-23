import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const requests = await prisma.unlockRequest.findMany({
      orderBy: { createdAt: "desc" }
    })

    // Fetch user profiles for these emails
    const emails = Array.from(new Set(requests.map(r => r.email)))
    const users = await prisma.user.findMany({
      where: { email: { in: emails } },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      }
    })

    const userMap = new Map(users.map(u => [u.email.toLowerCase(), u]))

    const requestsWithUser = requests.map(r => ({
      ...r,
      user: userMap.get(r.email.toLowerCase()) || null
    }))

    return NextResponse.json(requestsWithUser)
  } catch (error) {
    console.error("Failed to load unlock requests:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
