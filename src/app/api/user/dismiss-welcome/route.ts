import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { welcomePopupDismissed: true }
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to dismiss welcome popup:', error)
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 })
  }
}
