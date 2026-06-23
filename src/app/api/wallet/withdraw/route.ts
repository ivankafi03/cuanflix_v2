import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { withdrawSchema } from "@/lib/validations"
import { formatCurrency } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = withdrawSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ errors: parsed.error.flatten().fieldErrors }, { status: 400 })
    }

    const withdrawCount = await prisma.withdrawal.count({
      where: {
        userId: session.user.id,
        status: { not: "REJECTED" }
      }
    })
    const isFirstTime = withdrawCount === 0

    const configKeys = ["MIN_WITHDRAW_FIRST", "MIN_WITHDRAW_SUBSEQUENT"]
    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: configKeys } }
    })

    const config: Record<string, string> = {
      MIN_WITHDRAW_FIRST: "300",
      MIN_WITHDRAW_SUBSEQUENT: "50000"
    }

    settings.forEach(s => {
      config[s.key] = s.value
    })

    const minWithdraw = isFirstTime
      ? parseFloat(config.MIN_WITHDRAW_FIRST)
      : parseFloat(config.MIN_WITHDRAW_SUBSEQUENT)

    if (parsed.data.amount < minWithdraw) {
      return NextResponse.json({ message: `Minimal withdraw adalah ${formatCurrency(minWithdraw)}` }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) {
      return NextResponse.json({ message: 'User tidak ditemukan' }, { status: 404 })
    }
    if (user.isBanned) {
      return NextResponse.json({ message: 'Akun Anda telah dinonaktifkan.' }, { status: 403 })
    }
    if (Number(user.balance) < parsed.data.amount) {
      return NextResponse.json({ message: 'Saldo tidak mencukupi' }, { status: 400 })
    }

    const withdrawal = await prisma.$transaction(async (tx) => {
      const wd = await tx.withdrawal.create({
        data: {
          userId: session.user.id,
          amount: parsed.data.amount,
          method: parsed.data.method as any,
          recipientName: parsed.data.recipientName,
          accountNumber: parsed.data.accountNumber,
          bankName: parsed.data.bankName,
          status: 'PENDING',
        }
      })

      await tx.user.update({
        where: { id: session.user.id },
        data: { balance: { decrement: parsed.data.amount } }
      })

      await tx.transaction.create({
        data: {
          userId: session.user.id,
          type: 'WITHDRAW',
          amount: parsed.data.amount,
          balanceBefore: Number(user.balance),
          balanceAfter: Number(user.balance) - parsed.data.amount,
          description: `Withdraw via ${parsed.data.method}`,
          refId: wd.id,
        }
      })

      return wd
    })

    await prisma.notification.create({
      data: {
        userId: session.user.id,
        title: 'Permintaan Withdraw Dikirim ',
        message: `Withdraw sebesar ${formatCurrency(parsed.data.amount)} sedang diproses. Estimasi 1x24 jam.`,
        type: 'withdraw_pending',
        refId: withdrawal.id,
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
          title: 'Withdraw Baru Masuk 💸',
          message: `${senderName} mengajukan withdraw sebesar ${formatCurrency(parsed.data.amount)}.`,
          type: 'admin_withdraw_pending',
          refId: withdrawal.id,
        }
      })
    )
    await Promise.all(adminNotifications)

    return NextResponse.json({ message: 'Permintaan withdraw berhasil dikirim', withdrawalId: withdrawal.id }, { status: 201 })
  } catch (error) {
    console.error('Withdraw POST API error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const withdrawals = await prisma.withdrawal.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  return NextResponse.json(withdrawals.map(w => ({ ...w, amount: Number(w.amount) })))
}
