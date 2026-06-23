import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  const { topupId, userId, amount, action } = await req.json()
  try {
    const topup = await prisma.topup.findUnique({ where: { id: topupId } })
    if (!topup || topup.status !== 'PENDING') return NextResponse.json({ message: 'Top up tidak ditemukan atau sudah diproses' }, { status: 400 })
    if (action === 'approve') {
      const user = await prisma.user.findUnique({ where: { id: userId } })
      if (!user) return NextResponse.json({ message: 'User tidak ditemukan' }, { status: 404 })
      await prisma.$transaction([
        prisma.topup.update({ where: { id: topupId }, data: { status: 'APPROVED', approvedAt: new Date() } }),
        prisma.user.update({ where: { id: userId }, data: { balance: { increment: amount } } }),
        prisma.transaction.create({ data: { userId, type: 'TOPUP', amount, balanceBefore: Number(user.balance), balanceAfter: Number(user.balance) + amount, description: 'Top up disetujui admin', refId: topupId } }),
        prisma.notification.create({ data: { userId, title: 'Top Up Berhasil! \ud83d\udcb3', message: `Top up sebesar ${formatCurrency(amount)} telah disetujui dan masuk ke saldo kamu.`, type: 'topup_approved', refId: topupId } }),
      ])
    } else {
      await prisma.$transaction([
        prisma.topup.update({ where: { id: topupId }, data: { status: 'REJECTED' } }),
        prisma.notification.create({ data: { userId, title: 'Top Up Ditolak \u274c', message: 'Permintaan top up kamu ditolak. Hubungi admin untuk informasi lebih lanjut.', type: 'topup_rejected', refId: topupId } }),
      ])
    }
    return NextResponse.json({ message: `Top up ${action === 'approve' ? 'disetujui' : 'ditolak'}` })
  } catch (error) {
    return NextResponse.json({ message: 'Server error' }, { status: 500 })
  }
}
