import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createTaskSchema } from "@/lib/validations"
import { updateDailyMissionProgress } from "@/lib/missions"
import { checkAndAwardAchievements } from "@/lib/achievements"
import { runAutoApprovals } from "@/lib/autoApprove"

export async function GET(req: NextRequest) {
  runAutoApprovals().catch(console.error)
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const sort = searchParams.get('sort') || 'newest'
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '12')

  const where: any = { status: 'ACTIVE', remainingSlots: { gt: 0 }, deadline: { gt: new Date() } }
  if (category && category !== 'ALL') where.category = category

  const orderBy: any = sort === 'highest' ? { pricePerWorker: 'desc' }
    : sort === 'deadline' ? { deadline: 'asc' }
    : { createdAt: 'desc' }

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: { creator: { select: { name: true, advertiserRep: true } } }
    }),
    prisma.task.count({ where })
  ])

  return NextResponse.json({
    tasks: tasks.map(t => ({
      ...t,
      pricePerWorker: Number(t.pricePerWorker),
      totalBudget: Number(t.totalBudget),
      platformFee: Number(t.platformFee),
    })),
    total,
    pages: Math.ceil(total / limit),
    page,
  })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  const userId = session?.user?.id
  const userName = session?.user?.name || 'Member'

  if (!userId) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = createTaskSchema.safeParse(body)
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors
      const firstError = Object.values(fieldErrors)[0]?.[0] || "Data tidak valid"
      return NextResponse.json({ message: firstError, errors: fieldErrors }, { status: 400 })
    }

    const { title, category, targetUrl, instructions, totalSlots, pricePerWorker, deadline, imageUrl } = parsed.data
    const feePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT || '10') / 100
    const totalBudget = totalSlots * pricePerWorker
    const platformFee = totalBudget * feePercent
    const totalDeducted = totalBudget + platformFee

    // Check balance
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user || Number(user.balance) < totalDeducted) {
      return NextResponse.json({ message: 'Saldo tidak cukup. Silakan top up terlebih dahulu.' }, { status: 400 })
    }

    // Create task and deduct balance (escrow)
    const task = await prisma.$transaction(async (tx) => {
      const createdTask = await tx.task.create({
        data: {
          title, category: category as any, targetUrl, instructions,
          totalSlots, remainingSlots: totalSlots,
          pricePerWorker, totalBudget, platformFee,
          deadline: new Date(deadline),
          imageUrl,
          creatorId: userId,
          status: 'PENDING_REVIEW',
        }
      })

      await tx.user.update({
        where: { id: userId },
        data: {
          balance: { decrement: totalDeducted },
          escrowBalance: { increment: totalBudget },
          totalTasksCreated: { increment: 1 },
        }
      })

      await tx.transaction.create({
        data: {
          userId: userId,
          type: 'TASK_ESCROW',
          amount: totalDeducted,
          balanceBefore: Number(user.balance),
          balanceAfter: Number(user.balance) - totalDeducted,
          description: `Escrow tugas: ${title}`,
        }
      })

      // Credit Admin platform fee
      if (platformFee > 0) {
        const adminUser = await tx.user.findFirst({
          where: { email: process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com", role: "ADMIN" }
        })
        if (adminUser) {
          const adminBefore = Number(adminUser.balance)
          const adminAfter = adminBefore + platformFee
          await tx.user.update({
            where: { id: adminUser.id },
            data: { balance: adminAfter }
          })
          await tx.transaction.create({
            data: {
              userId: adminUser.id,
              type: "ADMIN_ADJUSTMENT",
              amount: platformFee,
              balanceBefore: adminBefore,
              balanceAfter: adminAfter,
              description: `Pendapatan Platform: Biaya Pembuatan Tugas dari ${user.name} 📋`,
              refId: createdTask.id
            }
          })
        }
      }

      return createdTask
    })

    // Check advertiser achievements
    await checkAndAwardAchievements(userId, 'tasks_created', prisma)

    // Daily mission progress check
    await updateDailyMissionProgress(userId, 'create_task')

    // Notify user
    await prisma.notification.create({
      data: {
        userId: userId,
        title: 'Tugas Berhasil Dibuat ',
        message: `Tugas "${title}" sedang menunggu review admin.`,
        type: 'task_created',
        refId: task.id,
      }
    })

    // Fetch all Admin users to send them pending notifications
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true }
    })

    const senderName = userName
    const adminNotifications = admins.map(admin => 
      prisma.notification.create({
        data: {
          userId: admin.id,
          title: 'Tugas Baru Butuh Review 📝',
          message: `${senderName} membuat tugas baru "${title}" yang butuh persetujuan Anda.`,
          type: 'admin_task_pending',
          refId: task.id,
        }
      })
    )
    await Promise.all(adminNotifications)

    return NextResponse.json({ message: 'Tugas berhasil dibuat dan menunggu review', taskId: task.id }, { status: 201 })
  } catch (error) {
    console.error('Create task error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
