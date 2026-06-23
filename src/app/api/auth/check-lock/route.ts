import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    if (!email) return NextResponse.json({ locked: false })
    const emailNormalized = email.toLowerCase().trim()
    const user = await prisma.user.findUnique({ where: { email: emailNormalized }, select: { lockedAt: true, loginAttempts: true } })
    return NextResponse.json({ locked: !!user?.lockedAt, attempts: user?.loginAttempts ?? 0 })
  } catch {
    return NextResponse.json({ locked: false })
  }
}
