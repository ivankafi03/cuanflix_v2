import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import fs from "fs"
import path from "path"

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ content: "Simulasi email dinonaktifkan di production." })
  }
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "EMAIL_SIMULATION_LOG" }
    })
    if (setting?.value) {
      return NextResponse.json({ content: setting.value })
    }

    const logFile = path.join(process.cwd(), "public", "email-simulation.txt")
    if (fs.existsSync(logFile)) {
      const content = fs.readFileSync(logFile, "utf-8")
      return NextResponse.json({ content })
    }
    return NextResponse.json({ content: "Belum ada email simulasi yang dikirim." })
  } catch (err) {
    return NextResponse.json({ content: "Gagal membaca simulasi email." })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, otp } = await req.json()

    if (!email || !otp) {
      return NextResponse.json({ message: "Email dan kode OTP wajib diisi" }, { status: 400 })
    }

    const emailNormalized = email.toLowerCase().trim()
    const user = await prisma.user.findUnique({
      where: { email: emailNormalized }
    })

    if (!user) {
      return NextResponse.json({ message: "Akun tidak ditemukan" }, { status: 404 })
    }

    if (user.isEmailVerified) {
      return NextResponse.json({ message: "Email sudah terverifikasi sebelumnya" }, { status: 200 })
    }

    if (!user.emailVerifyToken) {
      return NextResponse.json({ message: "Tidak ada kode verifikasi aktif untuk akun ini" }, { status: 400 })
    }

    if (user.emailVerifyToken !== otp) {
      return NextResponse.json({ message: "Kode OTP salah atau tidak valid" }, { status: 400 })
    }

    // OTP matches, activate user!
    await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        emailVerifyToken: null
      }
    })

    // Create success notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Email Berhasil Diverifikasi! 🔒",
        message: "Selamat! Akun Anda telah aktif sepenuhnya. Silakan login ke dashboard.",
        type: "system"
      }
    })

    return NextResponse.json({ message: "Verifikasi email berhasil, silakan login" }, { status: 200 })
  } catch (error) {
    console.error("Verify OTP error:", error)
    return NextResponse.json({ message: "Terjadi kesalahan server" }, { status: 500 })
  }
}
