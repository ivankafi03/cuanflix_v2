import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createJobSchema } from "@/lib/validations"
import { formatCurrency } from "@/lib/utils"
import crypto from "crypto"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type')
  const search = searchParams.get('search')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '12')

  const where: any = { isActive: true }
  if (type && type !== 'ALL') {
    where.type = type
  }
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { company: { contains: search } },
      { location: { contains: search } },
      { description: { contains: search } }
    ]
  }

  try {
    const [jobs, total] = await Promise.all([
      prisma.jobListing.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { creator: { select: { name: true, avatar: true } } }
      }),
      prisma.jobListing.count({ where })
    ])

    return NextResponse.json({
      jobs: jobs.map(j => ({
        ...j,
        salaryMin: j.salaryMin ? Number(j.salaryMin) : null,
        salaryMax: j.salaryMax ? Number(j.salaryMax) : null,
        feePaid: Number(j.feePaid)
      })),
      total,
      pages: Math.ceil(total / limit),
      page,
    })
  } catch (error) {
    console.error('Browse jobs error:', error)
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
    const parsed = createJobSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ errors: parsed.error.flatten().fieldErrors }, { status: 400 })
    }

    const { 
      title, company, logoUrl, location, type, 
      salaryMin, salaryMax, description, requirements, contactInfo 
    } = parsed.data

    const user = await prisma.user.findUnique({
      where: { id: session.user.id }
    })

    if (!user) {
      return NextResponse.json({ message: 'User tidak ditemukan' }, { status: 404 })
    }

    // Fetch posting fee
    const feeSetting = await prisma.systemSetting.findUnique({
      where: { key: 'JOB_POSTING_FEE_AMOUNT' }
    })
    const fee = feeSetting ? parseFloat(feeSetting.value) : 10000 // Default $10

    if (Number(user.balance) < fee) {
      return NextResponse.json({ 
        message: `Saldo tidak cukup. Memposting loker membutuhkan biaya platform sebesar ${formatCurrency(fee)}.` 
      }, { status: 400 })
    }

    const job = await prisma.$transaction(async (tx) => {
      // 1. Deduct balance
      await tx.user.update({
        where: { id: session.user.id },
        data: { balance: { decrement: fee } }
      })

      // 2. Create listing
      const newJob = await tx.jobListing.create({
        data: {
          title,
          company,
          logoUrl: logoUrl || null,
          location,
          type,
          salaryMin,
          salaryMax,
          description,
          requirements,
          contactInfo,
          feePaid: fee,
          creatorId: session.user.id,
          isActive: true
        }
      })

      // 3. Create Transaction log
      await tx.transaction.create({
        data: {
          userId: session.user.id,
          type: 'JOB_POSTING_FEE',
          amount: fee,
          balanceBefore: Number(user.balance),
          balanceAfter: Number(user.balance) - fee,
          description: `Biaya Posting Loker: ${title} di ${company}`,
          refId: newJob.id
        }
      })

      // 4. Create Notification
      await tx.notification.create({
        data: {
          userId: session.user.id,
          title: 'Loker Berhasil Dipublikasikan 💼',
          message: `Loker "${title}" di "${company}" berhasil diposting menggunakan biaya platform sebesar ${formatCurrency(fee)}.`,
          type: 'job_posted',
          refId: newJob.id
        }
      })

      // 5. Credit Admin platform revenue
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
              description: `Pendapatan Platform: Biaya Posting Loker dari ${user.name} 💼`,
              refId: newJob.id
            }
          })
        }
      }

      return newJob
    })

    return NextResponse.json({
      message: 'Info loker berhasil dipublikasikan',
      jobId: job.id
    }, { status: 201 })
  } catch (error) {
    console.error('Create job listing error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
