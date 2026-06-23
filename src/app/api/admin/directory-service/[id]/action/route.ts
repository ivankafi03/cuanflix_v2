import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"
import bcrypt from "bcryptjs"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id: userId } = await params

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return NextResponse.json({ message: 'User tidak ditemukan' }, { status: 404 })
    }

    const body = await req.json()
    const { action, amount, reason, advertiserRep, workerRep, role, message, otp } = body

    switch (action) {
      case 'ADD_BALANCE': {
        const addAmount = Number(amount)
        if (isNaN(addAmount) || addAmount <= 0) {
          return NextResponse.json({ message: 'Nominal tambah saldo tidak valid' }, { status: 400 })
        }
        if (addAmount > 100) {
          return NextResponse.json({ message: 'Nominal tambah saldo melebihi batas maksimum ($100.00)' }, { status: 400 })
        }
        if (!reason || !reason.trim()) {
          return NextResponse.json({ message: 'Alasan tambah saldo wajib diisi' }, { status: 400 })
        }
        if (!otp || typeof otp !== 'string') {
          return NextResponse.json({ message: 'Kode OTP wajib diisi' }, { status: 400 })
        }

        const adminUser = await prisma.user.findUnique({
          where: { id: session.user.id }
        })

        if (!adminUser || adminUser.role !== 'ADMIN') {
          return NextResponse.json({ message: 'Akses ditolak' }, { status: 403 })
        }

        const verifyToken = adminUser.emailVerifyToken
        if (!verifyToken || !verifyToken.includes(':')) {
          return NextResponse.json({ message: 'Kode OTP tidak ditemukan. Silakan kirim OTP baru.' }, { status: 400 })
        }

        const [storedOtp, expiresStr] = verifyToken.split(':')
        const expires = parseInt(expiresStr)

        if (Date.now() > expires) {
          return NextResponse.json({ message: 'Kode OTP sudah kedaluwarsa. Silakan kirim OTP baru.' }, { status: 400 })
        }

        if (storedOtp !== otp.trim()) {
          return NextResponse.json({ message: 'Kode OTP salah atau tidak valid' }, { status: 400 })
        }

        const dbAddAmount = addAmount * 1000
        const balanceBefore = Number(user.balance)
        const balanceAfter = balanceBefore + dbAddAmount

        await prisma.$transaction([
          prisma.user.update({
            where: { id: userId },
            data: { balance: balanceAfter }
          }),
          prisma.user.update({
            where: { id: adminUser.id },
            data: { emailVerifyToken: null }
          }),
          prisma.transaction.create({
            data: {
              userId,
              type: 'ADMIN_ADJUSTMENT',
              amount: dbAddAmount,
              balanceBefore,
              balanceAfter,
              description: `Tambah Saldo Admin: ${reason}`,
            }
          }),
          prisma.notification.create({
            data: {
              userId,
              title: 'Saldo Ditambahkan',
              message: `Saldo Anda telah ditambahkan sebesar ${formatCurrency(dbAddAmount)} oleh Administrator karena: ${reason}.`,
              type: 'system',
            }
          })
        ])

        return NextResponse.json({ message: `Saldo sebesar ${formatCurrency(dbAddAmount)} berhasil ditambahkan ke member` })
      }

      case 'BAN':
        await prisma.user.update({
          where: { id: userId },
          data: { isBanned: true },
        })
        return NextResponse.json({ message: 'User berhasil diblokir' })

      case 'UNBAN':
        await prisma.user.update({
          where: { id: userId },
          data: { isBanned: false },
        })
        return NextResponse.json({ message: 'Blokir user berhasil dibuka' })

      case 'WARN': {
        const warnMessage = message || reason || 'Anda telah melanggar ketentuan platform.'
        await prisma.notification.create({
          data: {
            userId,
            title: 'Peringatan Moderasi ⚠️',
            message: warnMessage,
            type: 'WARNING',
          },
        })
        return NextResponse.json({ message: 'Peringatan berhasil dikirim' })
      }

      case 'FINE': {
        const fineAmount = Number(amount)
        if (isNaN(fineAmount) || fineAmount <= 0) {
          return NextResponse.json({ message: 'Nominal denda tidak valid' }, { status: 400 })
        }

        const balanceBefore = Number(user.balance)
        const balanceAfter = Math.max(0, balanceBefore - fineAmount)

        await prisma.$transaction([
          prisma.user.update({
            where: { id: userId },
            data: { balance: balanceAfter },
          }),
          prisma.transaction.create({
            data: {
              userId,
              type: 'ADMIN_ADJUSTMENT',
              amount: -fineAmount,
              balanceBefore,
              balanceAfter,
              description: `Denda Admin: ${reason || 'Pelanggaran ketentuan'}`,
            },
          }),
          prisma.notification.create({
            data: {
              userId,
              title: 'Denda Saldo Dikurangi 💸',
              message: `Saldo Anda dikurangi sebesar ${formatCurrency(fineAmount)} karena: ${reason || 'Pelanggaran ketentuan'}.`,
              type: 'fine',
            },
          }),
        ])

        return NextResponse.json({ message: 'Denda berhasil diterapkan dan saldo dipotong' })
      }

      case 'REPUTATION': {
        const updateData: any = {}
        if (advertiserRep) updateData.advertiserRep = advertiserRep
        if (workerRep) updateData.workerRep = workerRep
        if (role) updateData.role = role

        await prisma.user.update({
          where: { id: userId },
          data: updateData,
        })
        return NextResponse.json({ message: 'Reputasi/Peran user berhasil diperbarui' })
      }

      case 'CHANGE_PASSWORD': {
        const { newPassword } = body
        if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length < 8) {
          return NextResponse.json({ message: 'Password baru minimal 8 karakter' }, { status: 400 })
        }

        const hashedPassword = await bcrypt.hash(newPassword.trim(), 12)

        await prisma.user.update({
          where: { id: userId },
          data: { password: hashedPassword }
        })

        return NextResponse.json({ message: 'Password member berhasil diperbarui' })
      }

      default:
        return NextResponse.json({ message: 'Aksi tidak valid' }, { status: 400 })
    }
  } catch (error) {
    console.error('Admin moderation action error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
