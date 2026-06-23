import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<any> }
) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await req.json()
    const { isActive, stock } = body

    const listing = await prisma.marketplaceListing.findUnique({
      where: { id }
    })

    if (!listing) {
      return NextResponse.json({ message: 'Listing tidak ditemukan' }, { status: 404 })
    }

    const data: any = {}
    if (typeof isActive === 'boolean') {
      data.isActive = isActive
    }
    if (typeof stock === 'number') {
      data.stock = stock
    }

    const updatedListing = await prisma.marketplaceListing.update({
      where: { id },
      data
    })

    return NextResponse.json({
      message: 'Listing berhasil diperbarui oleh admin',
      listing: {
        ...updatedListing,
        price: Number(updatedListing.price)
      }
    })
  } catch (error) {
    console.error('Admin update listing error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
