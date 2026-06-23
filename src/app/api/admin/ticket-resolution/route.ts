import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const appeals = await prisma.appeal.findMany({
      where: { resolvedAt: null },
      orderBy: { createdAt: 'asc' },
      include: {
        worker: {
          select: {
            name: true,
            email: true,
          }
        },
        submission: {
          include: {
            task: {
              select: {
                title: true,
                category: true,
                pricePerWorker: true,
                creator: {
                  select: {
                    name: true,
                    email: true,
                  }
                }
              }
            }
          }
        }
      }
    })

    return NextResponse.json(appeals)
  } catch (error) {
    console.error('Fetch pending appeals error:', error)
    return NextResponse.json({ message: 'Server error' }, { status: 500 })
  }
}
