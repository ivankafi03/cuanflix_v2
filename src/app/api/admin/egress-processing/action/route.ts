import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  const { withdrawalId, action, adminNote } = await req.json()
  try {
    const withdrawal = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } })
    if (!withdrawal || withdrawal.status === 'COMPLETED' || withdrawal.status === 'REJECTED') return NextResponse.json({ message: 'Withdrawal tidak ditemukan atau sudah diproses' }, { status: 400 })
    if (action === 'approve') {
      await prisma.$transaction([
        prisma.withdrawal.update({ where: { id: withdrawalId }, data: { status: 'COMPLETED', adminNote, completedAt: new Date() } }),
        prisma.notification.create({ data: { userId: withdrawal.userId, title: 'Withdraw Berhasil! \ud83d\udcb8', message: `Withdraw sebesar ${formatCurrency(withdrawal.amount)} telah berhasil dikirim.`, type: 'withdraw_completed', refId: withdrawalId } }),
      ])
    } else {
      const user = await prisma.user.findUnique({ where: { id: withdrawal.userId } })
      if (!user) return NextResponse.json({ message: 'User tidak ditemukan' }, { status: 404 })
      await prisma.$transaction([
        prisma.withdrawal.update({ where: { id: withdrawalId }, data: { status: 'REJECTED', adminNote } }),
        prisma.user.update({ where: { id: withdrawal.userId }, data: { balance: { increment: Number(withdrawal.amount) } } }),
        prisma.transaction.create({ data: { userId: withdrawal.userId, type: 'TASK_REFUND', amount: Number(withdrawal.amount), balanceBefore: Number(user.balance), balanceAfter: Number(user.balance) + Number(withdrawal.amount), description: 'Refund withdraw ditolak', refId: withdrawalId } }),
        prisma.notification.create({ data: { userId: withdrawal.userId, title: 'Withdraw Ditolak \u274c', message: `Permintaan withdraw ditolak. Alasan: ${adminNote || 'Tidak ada keterangan'}`, type: 'withdraw_rejected', refId: withdrawalId } }),
      ])
    }
    return NextResponse.json({ message: `Withdrawal ${action === 'approve' ? 'disetujui' : 'ditolak'}` })
  } catch (error) {
    return NextResponse.json({ message: 'Server error' }, { status: 500 })
  }
}
