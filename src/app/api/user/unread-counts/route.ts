import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import fs from "fs"
import path from "path"

const chatsDir = path.join(process.cwd(), "public", "support-chats")

function getAdminUnreadChatCount() {
  if (!fs.existsSync(chatsDir)) return 0
  try {
    const files = fs.readdirSync(chatsDir)
    let count = 0
    for (const file of files) {
      if (file.startsWith("support-") && file.endsWith(".json")) {
        const filePath = path.join(chatsDir, file)
        const data = fs.readFileSync(filePath, "utf-8")
        const messages = JSON.parse(data)
        const hasUnread = messages.some((m: any) => m.sender === "USER" && !m.isRead)
        if (hasUnread) {
          count++
        }
      }
    }
    return count
  } catch (e) {
    console.error("Failed to count admin unread chats:", e)
    return 0
  }
}

function getMemberUnreadChatCount(userId: string) {
  const filePath = path.join(chatsDir, `support-${userId}.json`)
  if (!fs.existsSync(filePath)) return 0
  try {
    const data = fs.readFileSync(filePath, "utf-8")
    const messages = JSON.parse(data)
    return messages.filter((m: any) => m.sender === "ADMIN" && !m.isRead).length
  } catch (e) {
    console.error("Failed to count member unread chats:", e)
    return 0
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  const userId = session.user.id
  const role = session.user.role

  try {
    const notifications = await prisma.notification.count({
      where: { userId, isRead: false },
    })

    const chatAdmin = role === "ADMIN" 
      ? getAdminUnreadChatCount() 
      : getMemberUnreadChatCount(userId)

    let pendingAppeals = 0
    let pendingTasks = 0
    let pendingTopups = 0
    let pendingWithdrawals = 0

    if (role === "ADMIN") {
      const [appeals, tasks, topups, withdrawals] = await Promise.all([
        prisma.appeal.count({ where: { resolvedAt: null } }),
        prisma.task.count({ where: { status: "PENDING_REVIEW" } }),
        prisma.topup.count({ where: { status: "PENDING" } }),
        prisma.withdrawal.count({ where: { status: "PENDING" } }),
      ])
      pendingAppeals = appeals
      pendingTasks = tasks
      pendingTopups = topups
      pendingWithdrawals = withdrawals
    }

    return NextResponse.json({
      notifications,
      chatAdmin,
      pendingAppeals,
      pendingTasks,
      pendingTopups,
      pendingWithdrawals,
    })
  } catch (error) {
    console.error("Error fetching unread counts:", error)
    return NextResponse.json({ message: "Internal server error" }, { status: 500 })
  }
}
