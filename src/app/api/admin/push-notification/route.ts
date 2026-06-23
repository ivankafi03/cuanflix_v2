import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatCurrency } from "@/lib/utils"
import webpush from "web-push"
import path from "path"
import { writeFile, mkdir } from "fs/promises"

// Initialize web-push with VAPID details
const vapidPubKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ""
const vapidPrivKey = process.env.VAPID_PRIVATE_KEY || ""
if (vapidPubKey && vapidPrivKey) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@cuanflix.com",
    vapidPubKey,
    vapidPrivKey
  )
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const contentType = req.headers.get("content-type") || ""
    let targetType = ""
    let targetUserId = ""
    let title = ""
    let msgBody = ""
    let imageUrl = ""
    let bonusAmount = ""

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData()
      targetType = (formData.get("targetType") as string) || ""
      targetUserId = (formData.get("targetUserId") as string) || ""
      title = (formData.get("title") as string) || ""
      msgBody = (formData.get("body") as string) || ""
      bonusAmount = (formData.get("bonusAmount") as string) || ""

      const imageSource = (formData.get("imageSource") as string) || "url"
      if (imageSource === "upload") {
        const file = formData.get("imageFile") as File | null
        if (file && file.size > 0) {
          if (!file.type.startsWith("image/")) {
            return NextResponse.json({ message: "File yang diunggah harus berupa gambar" }, { status: 400 })
          }
          if (file.size > 2 * 1024 * 1024) {
            return NextResponse.json({ message: "Ukuran gambar maksimal adalah 2MB" }, { status: 400 })
          }
          const buffer = Buffer.from(await file.arrayBuffer())
          const fileExt = path.extname(file.name) || ".jpg"
          const filename = `promo-${Date.now()}${fileExt}`
          const uploadsDir = path.join(process.cwd(), "public", "uploads", "notifications")
          await mkdir(uploadsDir, { recursive: true })
          await writeFile(path.join(uploadsDir, filename), buffer)
          imageUrl = `/uploads/notifications/${filename}`
        }
      } else {
        imageUrl = (formData.get("imageUrl") as string) || ""
      }
    } else {
      const body = await req.json()
      targetType = body.targetType || ""
      targetUserId = body.targetUserId || ""
      title = body.title || ""
      msgBody = body.body || ""
      imageUrl = body.imageUrl || ""
      bonusAmount = body.bonusAmount ? String(body.bonusAmount) : ""
    }

    if (!targetType || (targetType === "user" && !targetUserId)) {
      return NextResponse.json({ message: "Invalid targets selected" }, { status: 400 })
    }

    const bonus = bonusAmount ? parseFloat(bonusAmount) : 0
    if (bonusAmount && (isNaN(bonus) || bonus <= 0)) {
      return NextResponse.json({ message: "Nominal bonus harus berupa angka positif" }, { status: 400 })
    }

    // Resolve users to credit and notify
    let targetUserIds: string[] = []

    if (targetType === "user") {
      const user = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, balance: true }
      })
      if (!user) {
        return NextResponse.json({ message: "User ID target tidak ditemukan" }, { status: 404 })
      }
      targetUserIds = [user.id]

      // Apply bonus and log transaction
      if (bonus > 0) {
        await prisma.$transaction([
          prisma.user.update({
            where: { id: user.id },
            data: { balance: { increment: bonus } }
          }),
          prisma.transaction.create({
            data: {
              userId: user.id,
              type: "ADMIN_ADJUSTMENT",
              amount: bonus,
              balanceBefore: Number(user.balance),
              balanceAfter: Number(user.balance) + bonus,
              description: "Bonus Saldo dari Admin"
            }
          })
        ])
      }
    } else {
      // Broadcast to all users
      const users = await prisma.user.findMany({
        select: { id: true, balance: true }
      })
      targetUserIds = users.map(u => u.id)

      if (bonus > 0 && users.length > 0) {
        await prisma.$transaction(
          users.flatMap(u => [
            prisma.user.update({
              where: { id: u.id },
              data: { balance: { increment: bonus } }
            }),
            prisma.transaction.create({
              data: {
                userId: u.id,
                type: "ADMIN_ADJUSTMENT",
                amount: bonus,
                balanceBefore: Number(u.balance),
                balanceAfter: Number(u.balance) + bonus,
                description: "Bonus Saldo dari Admin"
              }
            })
          ])
        )
      }
    }

    // Determine final notification text
    let finalTitle = title || ""
    let finalBody = msgBody || ""

    if (!finalTitle) {
      if (bonus > 0 && imageUrl) finalTitle = "Bonus & Promo CuanFlix"
      else if (bonus > 0) finalTitle = "Bonus Saldo Diterima"
      else if (imageUrl) finalTitle = "Promo Spesial CuanFlix"
      else finalTitle = "Informasi Penting"
    }

    if (!finalBody) {
      if (bonus > 0) finalBody = `Anda mendapatkan bonus saldo sebesar ${formatCurrency(bonus)} dari Admin.`
      else if (imageUrl) finalBody = "Ketuk untuk melihat promo banner menarik hari ini!"
      else finalBody = "Ada informasi baru untuk Anda di CuanFlix."
    }

    // Create in-app notifications
    if (targetUserIds.length > 0) {
      await prisma.notification.createMany({
        data: targetUserIds.map(userId => ({
          userId,
          title: finalTitle,
          message: finalBody,
          type: "admin_push",
          isRead: false
        }))
      })
    }

    // Collect push subscriptions
    const subscriptions = await prisma.pushSubscription.findMany({
      where: {
        userId: { in: targetUserIds }
      }
    })

    const payload = JSON.stringify({
      title: finalTitle,
      body: finalBody,
      imageUrl: imageUrl || undefined,
      url: bonus > 0 ? "/dashboard/withdraw" : "/dashboard"
    })

    // Send push in parallel
    const sendPromises = subscriptions.map(sub => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth
        }
      }

      return webpush.sendNotification(pushSubscription, payload).catch(async (err) => {
        console.error(`Error sending push notification to endpoint ${sub.endpoint}:`, err)
        // Clean up expired or uninstalled subscriptions (404/410)
        if (err.statusCode === 404 || err.statusCode === 410) {
          await prisma.pushSubscription.delete({
            where: { id: sub.id }
          }).catch(() => {})
        }
      })
    })

    await Promise.all(sendPromises)

    return NextResponse.json({
      success: true,
      message: `Kampanye notifikasi dikirim ke ${targetUserIds.length} user (menembak ${subscriptions.length} token browser).`
    })
  } catch (error: any) {
    console.error("Push campaign admin error:", error)
    return NextResponse.json({ message: error.message || "Internal Server Error" }, { status: 500 })
  }
}
