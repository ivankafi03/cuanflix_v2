import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createListingSchema } from "@/lib/validations"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const search = searchParams.get('search')
  const sort = searchParams.get('sort') || 'newest'
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '12')

  const where: any = { isActive: true, stock: { gt: 0 } }
  if (category && category !== 'ALL') {
    where.category = category
  }
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } }
    ]
  }

  let orderBy: any = { createdAt: 'desc' }
  if (sort === 'price_asc') {
    orderBy = { price: 'asc' }
  } else if (sort === 'price_desc') {
    orderBy = { price: 'desc' }
  } else if (sort === 'sold_desc') {
    orderBy = { soldCount: 'desc' }
  }

  try {
    const [listings, total] = await Promise.all([
      prisma.marketplaceListing.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: { seller: { select: { id: true, name: true, avatar: true } } }
      }),
      prisma.marketplaceListing.count({ where })
    ])

    return NextResponse.json({
      listings: listings.map(l => ({
        ...l,
        price: Number(l.price),
      })),
      total,
      pages: Math.ceil(total / limit),
      page,
    })
  } catch (error) {
    console.error('Browse listings error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const parsed = createListingSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ errors: parsed.error.flatten().fieldErrors }, { status: 400 })
    }

    const { title, description, price, category, imageUrl, stock } = parsed.data

    const listing = await prisma.marketplaceListing.create({
      data: {
        title,
        description,
        price,
        category,
        imageUrl: imageUrl || null,
        stock,
        sellerId: session.user.id,
      }
    })

    return NextResponse.json({ 
      message: 'Listing berhasil dibuat', 
      listingId: listing.id 
    }, { status: 201 })
  } catch (error) {
    console.error('Create listing error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
