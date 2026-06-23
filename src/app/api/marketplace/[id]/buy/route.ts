import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"
import crypto from "crypto"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const buyerId = session.user.id

    // Fetch listing, buyer, and fee config in a single database query
    const listing = await prisma.marketplaceListing.findUnique({
      where: { id },
      include: { seller: true }
    })

    if (!listing) {
      return NextResponse.json({ message: 'Listing tidak ditemukan' }, { status: 404 })
    }

    if (!listing.isActive || listing.stock <= 0) {
      return NextResponse.json({ message: 'Produk ini sudah habis atau tidak aktif' }, { status: 400 })
    }

    if (listing.sellerId === buyerId) {
      return NextResponse.json({ message: 'Anda tidak dapat membeli produk Anda sendiri' }, { status: 400 })
    }

    const buyer = await prisma.user.findUnique({
      where: { id: buyerId }
    })

    if (!buyer) {
      return NextResponse.json({ message: 'Pembeli tidak ditemukan' }, { status: 404 })
    }

    const price = Number(listing.price)
    if (Number(buyer.balance) < price) {
      return NextResponse.json({ message: 'Saldo Anda tidak mencukupi untuk melakukan pembelian ini' }, { status: 400 })
    }

    // Fetch fee percentage
    const feeSetting = await prisma.systemSetting.findUnique({
      where: { key: 'MARKETPLACE_FEE_PERCENT' }
    })
    const feePercent = feeSetting ? parseFloat(feeSetting.value) : 5 // Default 5%
    const fee = price * (feePercent / 100)
    const sellerNet = price - fee

    // Generate Order ID in advance to use in transactions
    const orderId = 'mpo_' + crypto.randomBytes(12).toString('hex')

    // Perform atomic transaction
    await prisma.$transaction(async (tx) => {
      // Decrement buyer balance
      await tx.user.update({
        where: { id: buyerId },
        data: { balance: { decrement: price } }
      })
      // Increment seller balance by net amount
      await tx.user.update({
        where: { id: listing.sellerId },
        data: { balance: { increment: sellerNet } }
      })
      // Update listing stock and soldCount
      await tx.marketplaceListing.update({
        where: { id },
        data: {
          stock: { decrement: 1 },
          soldCount: { increment: 1 }
        }
      })
      // Create Order
      await tx.marketplaceOrder.create({
        data: {
          id: orderId,
          listingId: id,
          buyerId,
          sellerId: listing.sellerId,
          price,
          fee,
          feePercent,
          sellerNet,
          status: 'COMPLETED'
        }
      })
      // Transaction for Buyer
      await tx.transaction.create({
        data: {
          userId: buyerId,
          type: 'MARKETPLACE_BUY',
          amount: price,
          balanceBefore: Number(buyer.balance),
          balanceAfter: Number(buyer.balance) - price,
          description: `Pembelian: ${listing.title}`,
          refId: orderId
        }
      })
      // Transaction 1 for Seller (Sale)
      await tx.transaction.create({
        data: {
          userId: listing.sellerId,
          type: 'MARKETPLACE_SALE',
          amount: price,
          balanceBefore: Number(listing.seller.balance),
          balanceAfter: Number(listing.seller.balance) + price,
          description: `Penjualan: ${listing.title}`,
          refId: orderId
        }
      })
      // Transaction 2 for Seller (Fee)
      await tx.transaction.create({
        data: {
          userId: listing.sellerId,
          type: 'MARKETPLACE_FEE',
          amount: fee,
          balanceBefore: Number(listing.seller.balance) + price,
          balanceAfter: Number(listing.seller.balance) + sellerNet,
          description: `Fee Penjualan (${feePercent}%): ${listing.title}`,
          refId: orderId
        }
      })
      // Notification to Buyer
      await tx.notification.create({
        data: {
          userId: buyerId,
          title: 'Pembelian Berhasil 🛍️',
          message: `Anda berhasil membeli "${listing.title}" seharga ${formatCurrency(price)}.`,
          type: 'marketplace_purchase',
          refId: orderId
        }
      })
      // Notification to Seller
      await tx.notification.create({
        data: {
          userId: listing.sellerId,
          title: 'Produk Terjual! 💰',
          message: `Produk "${listing.title}" telah dibeli oleh ${buyer.name}. Saldo sebesar ${formatCurrency(sellerNet)} telah ditambahkan ke akun Anda (setelah dipotong fee ${feePercent}%).`,
          type: 'marketplace_sale',
          refId: orderId
        }
      })

      // Credit Admin platform fee
      if (fee > 0) {
        const adminUser = await tx.user.findFirst({
          where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
        })
        if (adminUser) {
          const adminBefore = Number(adminUser.balance)
          const adminAfter = adminBefore + fee
          await tx.user.update({
            where: { id: adminUser.id },
            data: { balance: adminAfter }
          })
          await tx.transaction.create({
            data: {
              userId: adminUser.id,
              type: "ADMIN_ADJUSTMENT",
              amount: fee,
              balanceBefore: adminBefore,
              balanceAfter: adminAfter,
              description: `Pendapatan Platform: Komisi Marketplace dari Penjualan ${listing.title} 🛍️`,
              refId: orderId
            }
          })
        }
      }
    })

    return NextResponse.json({
      message: 'Pembelian berhasil dilakukan',
      orderId
    })
  } catch (error) {
    console.error('Purchase listing error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
