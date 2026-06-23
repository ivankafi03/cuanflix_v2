import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    // 1. Ensure the bait Ronaldo account exists in database
    const ronaldoBait = await prisma.accountSaleListing.findFirst({
      where: {
        sellerId: null,
        username: "ronaldo7"
      }
    })

    if (!ronaldoBait) {
      await prisma.accountSaleListing.create({
        data: {
          sellerId: null,
          title: "CR7 Ronaldo Premium",
          username: "ronaldo7",
          balance: 150000,
          xp: 12500,
          winRate: 98.0,
          vipActive: true,
          price: 75000,
          description: "Akun legendaris dengan rekor kemenangan tertinggi di Cuan Bola dan sisa VIP aktif 30 hari. Cuan instan!",
          email: "cr7_ronaldo@cuanflix.com",
          password: bcrypt.hashSync("ronaldowinrate98", 10),
          status: "AVAILABLE"
        }
      })
    }

    // 2. Fetch available listings and listings bought by user
    const [availableListings, purchasedListings] = await Promise.all([
      prisma.accountSaleListing.findMany({
        where: { status: "AVAILABLE" },
        select: {
          id: true,
          sellerId: true,
          title: true,
          username: true,
          balance: true,
          xp: true,
          winRate: true,
          vipActive: true,
          price: true,
          description: true,
          status: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: { createdAt: "desc" }
      }),
      prisma.accountSaleListing.findMany({
        where: {
          status: "SOLD",
          buyerId: userId
        },
        orderBy: { updatedAt: "desc" }
      })
    ])

    return NextResponse.json({
      available: availableListings,
      purchased: purchasedListings
    })

  } catch (error) {
    console.error('Fetch marketplace accounts error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  try {
    const body = await req.json()
    const { title, username, balance, xp, winRate, vipActive, price, description, email, password } = body

    if (!title || !username || !price || !email || !password) {
      return NextResponse.json({ message: 'Mohon isi semua field wajib.' }, { status: 400 })
    }

    const parsedPrice = parseFloat(price)
    const parsedBalance = parseFloat(balance || "0")
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return NextResponse.json({ message: 'Harga jual harus lebih dari $0.00.' }, { status: 400 })
    }

    // Create listing
    const listing = await prisma.accountSaleListing.create({
      data: {
        sellerId: userId,
        title,
        username,
        balance: parsedBalance,
        xp: parseInt(xp || "0", 10),
        winRate: parseFloat(winRate || "75.0"),
        vipActive: !!vipActive,
        price: parsedPrice,
        description: description || "Tidak ada deskripsi.",
        email,
        password,
        status: "AVAILABLE"
      }
    })

    return NextResponse.json({
      message: 'Akun berhasil didaftarkan ke pasar!',
      listing
    })

  } catch (error) {
    console.error('Sell account error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server.' }, { status: 500 })
  }
}
