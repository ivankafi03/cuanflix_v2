import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  const enriched = await Promise.all(notifications.map(async (n) => {
    let redirectUrl = "/dashboard"
    if (n.type === "task_approved" || n.type === "task_rejected") {
      redirectUrl = "/dashboard/submissions"
    } else if (n.type === "topup" || n.type === "withdraw") {
      redirectUrl = "/dashboard/wallet"
    } else if (n.type === "level_up") {
      redirectUrl = "/dashboard/profile"
    } else if (n.type === "achievement") {
      redirectUrl = "/dashboard/achievements"
    } else if (n.type === "mission_completed") {
      redirectUrl = "/dashboard/missions"
    } else if (n.type === "submission_received" && n.refId) {
      const submission = await prisma.taskSubmission.findUnique({
        where: { id: n.refId },
        select: { taskId: true }
      })
      if (submission) {
        redirectUrl = `/dashboard/my-tasks/${submission.taskId}#submission-${n.refId}`
      } else {
        redirectUrl = "/dashboard/workspace"
      }
    } else if (n.type === "task_created") {
      redirectUrl = "/dashboard/workspace"
    } else if (n.type === "admin_topup_pending") {
      redirectUrl = "/admin/ingress-verification"
    } else if (n.type === "admin_withdraw_pending") {
      redirectUrl = "/admin/egress-processing"
    } else if (n.type === "admin_task_pending") {
      redirectUrl = "/admin/queue-manager"
    }
    return { ...n, redirectUrl }
  }))

  return NextResponse.json(enriched)
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    if (body?.id) {
      await prisma.notification.update({
        where: { id: body.id, userId: session.user.id },
        data: { isRead: true },
      })
      return NextResponse.json({ message: 'Notifikasi berhasil dibaca' })
    }
  } catch (e) {
    // If body is empty or not JSON, fallback to mark all as read
  }

  await prisma.notification.updateMany({
    where: { userId: session.user.id, isRead: false },
    data: { isRead: true },
  })

  return NextResponse.json({ message: 'Semua notifikasi ditandai sudah dibaca' })
}
