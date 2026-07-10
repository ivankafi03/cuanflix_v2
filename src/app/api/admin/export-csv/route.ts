import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const table = searchParams.get("table")

  if (!table) {
    return NextResponse.json({ message: "Parameter 'table' wajib diisi" }, { status: 400 })
  }

  try {
    let csvContent = ""
    let filename = `export-${table}-${Date.now()}.csv`

    if (table === "users") {
      const users = await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          balance: true,
          totalTasksDone: true,
          totalTasksCreated: true,
          totalEarnings: true,
          referralCode: true,
          createdAt: true,
        },
      })

      // CSV Header
      csvContent += "ID,Nama,Email,Role,Saldo,Tugas Selesai,Tugas Dibuat,Total Earning,Referral Code,Tanggal Daftar\n"
      for (const u of users) {
        const row = [
          u.id,
          `"${u.name.replace(/"/g, '""')}"`,
          u.email,
          u.role,
          u.balance.toString(),
          u.totalTasksDone,
          u.totalTasksCreated,
          u.totalEarnings.toString(),
          u.referralCode,
          u.createdAt.toISOString(),
        ]
        csvContent += row.join(",") + "\n"
      }
    } else if (table === "transactions") {
      const transactions = await prisma.transaction.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      })

      // CSV Header
      csvContent += "ID Transaksi,User ID,Nama User,Email User,Tipe,Jumlah,Saldo Setelah,Keterangan,Tanggal\n"
      for (const tx of transactions) {
        const row = [
          tx.id,
          tx.userId,
          `"${(tx.user?.name || "").replace(/"/g, '""')}"`,
          tx.user?.email || "",
          tx.type,
          tx.amount.toString(),
          tx.balanceAfter.toString(),
          `"${tx.description.replace(/"/g, '""')}"`,
          tx.createdAt.toISOString(),
        ]
        csvContent += row.join(",") + "\n"
      }
    } else if (table === "submissions") {
      const submissions = await prisma.taskSubmission.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          task: {
            select: {
              title: true,
            },
          },
          worker: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      })

      // CSV Header
      csvContent += "ID Submission,ID Tugas,Judul Tugas,ID Worker,Nama Worker,Email Worker,Status,Catatan Pengerjaan,Tanggal Diajukan\n"
      for (const sub of submissions) {
        const row = [
          sub.id,
          sub.taskId,
          `"${(sub.task?.title || "").replace(/"/g, '""')}"`,
          sub.workerId,
          `"${(sub.worker?.name || "").replace(/"/g, '""')}"`,
          sub.worker?.email || "",
          sub.status,
          `"${(sub.note || "").replace(/"/g, '""').replace(/\n/g, " ")}"`,
          sub.createdAt.toISOString(),
        ]
        csvContent += row.join(",") + "\n"
      }
    } else {
      return NextResponse.json({ message: "Table tidak valid" }, { status: 400 })
    }

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (error: any) {
    console.error("CSV Export error:", error)
    return NextResponse.json({ message: "Gagal mengexport CSV: " + error.message }, { status: 500 })
  }
}
