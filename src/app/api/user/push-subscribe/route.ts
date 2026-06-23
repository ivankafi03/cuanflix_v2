import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || !session.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { endpoint, keys } = body.subscription || {}

    if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
      return NextResponse.json({ message: "Invalid subscription data" }, { status: 400 })
    }

    // Save or update subscription
    const sub = await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: {
        userId: session.user.id,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth
      },
      update: {
        userId: session.user.id,
        p256dh: keys.p256dh,
        auth: keys.auth
      }
    })

    return NextResponse.json({ success: true, subscription: sub })
  } catch (error: any) {
    console.error("Push subscribe error:", error)
    return NextResponse.json({ message: error.message || "Internal Server Error" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session || !session.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { endpoint } = body

    if (!endpoint) {
      return NextResponse.json({ message: "Invalid endpoint" }, { status: 400 })
    }

    await prisma.pushSubscription.deleteMany({
      where: {
        endpoint,
        userId: session.user.id
      }
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Push unsubscribe error:", error)
    return NextResponse.json({ message: error.message || "Internal Server Error" }, { status: 500 })
  }
}
