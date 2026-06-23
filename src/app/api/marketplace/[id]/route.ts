import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  try {
    const { id } = await params
    const listing = await prisma.marketplaceListing.findUnique({
      where: { id },
      include: { seller: { select: { id: true, name: true, avatar: true } } }
    })

    if (!listing) {
      return NextResponse.json({ message: 'Listing tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({
      ...listing,
      price: Number(listing.price)
    })
  } catch (error) {
    console.error('Get listing error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
