import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    const { listingId } = await req.json()
    if (!listingId) {
      return NextResponse.json({ message: 'ID Listing diperlukan.' }, { status: 400 })
    }

    // Fetch listing and buyer in parallel
    const [listing, buyer] = await Promise.all([
      prisma.accountSaleListing.findUnique({ where: { id: listingId } }),
      prisma.user.findUnique({ where: { id: userId }, select: { balance: true } })
    ])

    if (!listing) {
      return NextResponse.json({ message: 'Listing tidak ditemukan.' }, { status: 404 })
    }

    if (listing.status !== 'AVAILABLE') {
      return NextResponse.json({ message: 'Akun ini sudah terjual.' }, { status: 400 })
    }

    if (listing.sellerId === userId) {
      return NextResponse.json({ message: 'Anda tidak dapat membeli akun Anda sendiri.' }, { status: 400 })
    }

    if (!buyer) {
      return NextResponse.json({ message: 'Data pembeli tidak ditemukan.' }, { status: 404 })
    }

    const price = Number(listing.price)
    const buyerBalanceBefore = Number(buyer.balance)

    if (buyerBalanceBefore < price) {
      return NextResponse.json({ message: 'Saldo Anda tidak cukup untuk membeli akun ini.' }, { status: 400 })
    }

    // Execute purchase transaction
    await prisma.$transaction(async (tx) => {
      // 1. Deduct buyer balance
      const buyerBalanceAfter = buyerBalanceBefore - price
      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: price } }
      })

      // 2. Log transaction for buyer
      await tx.transaction.create({
        data: {
          userId,
          type: 'MARKETPLACE_BUY',
          amount: -price,
          balanceBefore: buyerBalanceBefore,
          balanceAfter: buyerBalanceAfter,
          description: `Pembelian Akun: ${listing.title} 🛒`,
          refId: listing.id
        }
      })

      // 3. If seller exists, pay the seller
      if (listing.sellerId) {
        const seller = await tx.user.findUnique({
          where: { id: listing.sellerId },
          select: { balance: true }
        })

        if (seller) {
          const sellerBalanceBefore = Number(seller.balance)
          const sellerBalanceAfter = sellerBalanceBefore + price

          await tx.user.update({
            where: { id: listing.sellerId },
            data: { balance: { increment: price } }
          })

          await tx.transaction.create({
            data: {
              userId: listing.sellerId,
              type: 'MARKETPLACE_SALE',
              amount: price,
              balanceBefore: sellerBalanceBefore,
              balanceAfter: sellerBalanceAfter,
              description: `Penjualan Akun: ${listing.title} 💰`,
              refId: listing.id
            }
          })

          await tx.notification.create({
            data: {
              userId: listing.sellerId,
              title: 'Akun Terjual! 💰',
              message: `Akun Anda '${listing.title}' telah terjual seharga ${formatCurrency(price)}. Saldo telah ditambahkan.`,
              type: 'SYSTEM'
            }
          })
        }
      }

      // 4. Mark listing as SOLD
      await tx.accountSaleListing.update({
        where: { id: listingId },
        data: {
          status: 'SOLD',
          buyerId: userId
        }
      })

      // 5. Notify buyer with credentials
      await tx.notification.create({
        data: {
          userId,
          title: 'Pembelian Akun Sukses! 🔑',
          message: `Anda berhasil membeli akun '${listing.title}'. Email login: '${listing.email}', Password: '${listing.password}'. Harap segera ganti kredensial untuk keamanan.`,
          type: 'SYSTEM'
        }
      })
    })

    return NextResponse.json({
      message: 'Akun berhasil dibeli! Kredensial telah dikirim ke notifikasi Anda.',
      credentials: {
        email: listing.email,
        password: listing.password
      }
    })

  } catch (error) {
    console.error('Buy account error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server.' }, { status: 500 })
  }
}
