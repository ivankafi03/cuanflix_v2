import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { topupSchema } from "@/lib/validations"
import { formatCurrency } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = topupSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ errors: parsed.error.flatten().fieldErrors }, { status: 400 })
    }

    const topup = await prisma.topup.create({
      data: {
        userId: session.user.id,
        amount: parsed.data.amount,
        method: parsed.data.method as any,
        accountName: parsed.data.accountName,
        accountNumber: parsed.data.accountNumber,
        bankName: parsed.data.bankName,
        proofUrl: parsed.data.proofUrl,
        status: 'PENDING',
      }
    })

    await prisma.notification.create({
      data: {
        userId: session.user.id,
        title: 'Permintaan Top Up Diterima ',
        message: `Permintaan top up sebesar ${formatCurrency(parsed.data.amount)} sedang diproses admin.`,
        type: 'topup_pending',
        refId: topup.id,
      }
    })

    // Fetch all Admin users to send them pending notifications
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true }
    })

    const senderName = session.user.name || 'Member'
    const adminNotifications = admins.map(admin => 
      prisma.notification.create({
        data: {
          userId: admin.id,
          title: 'Top Up Baru Masuk 💳',
          message: `${senderName} mengajukan top up sebesar ${formatCurrency(parsed.data.amount)}.`,
          type: 'admin_topup_pending',
          refId: topup.id,
        }
      })
    )
    await Promise.all(adminNotifications)

    return NextResponse.json({ message: 'Permintaan top up berhasil dikirim', topupId: topup.id }, { status: 201 })
  } catch (error) {
    console.error('Topup POST API error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const topups = await prisma.topup.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  return NextResponse.json(topups.map(t => ({ ...t, amount: Number(t.amount) })))
}
