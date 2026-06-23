import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { sendEmail } from "@/lib/email"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const adminUser = await prisma.user.findUnique({
      where: { id: session.user.id }
    })

    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Akun admin tidak ditemukan' }, { status: 404 })
    }

    // Generate random 6-digit OTP code
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    // Expiration: 5 minutes from now
    const expires = Date.now() + 5 * 60 * 1000
    const tokenValue = `${otp}:${expires}`

    // Update token on admin record
    await prisma.user.update({
      where: { id: adminUser.id },
      data: { emailVerifyToken: tokenValue }
    })

    // HTML template for the secure email dispatch (no emojis)
    const htmlBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; border-bottom: 2px solid #10b981; padding-bottom: 15px; margin-bottom: 20px;">
          <h2 style="color: #064e3b; margin: 0; font-size: 20px; letter-spacing: 1px;">KODE VERIFIKASI OTP ADMIN</h2>
        </div>
        <p style="color: #334155; font-size: 14px; line-height: 1.6;">Halo, ${adminUser.name || 'Admin'}</p>
        <p style="color: #334155; font-size: 14px; line-height: 1.6;">Sistem kami menerima permintaan untuk menambahkan saldo member dari akun Anda. Harap gunakan kode OTP di bawah ini untuk memverifikasi tindakan tersebut:</p>
        
        <div style="background-color: #f0fdf4; border: 1px solid #a7f3d0; border-radius: 8px; padding: 15px; text-align: center; margin: 25px 0;">
          <span style="font-size: 11px; text-transform: uppercase; color: #047857; font-weight: 700; display: block; margin-bottom: 5px;">Kode OTP Keamanan</span>
          <strong style="font-size: 28px; color: #059669; font-weight: 900; letter-spacing: 4px;">${otp}</strong>
        </div>

        <p style="color: #ef4444; font-size: 12px; font-weight: 600;">Kode OTP ini berlaku selama 5 menit. Jangan membagikan kode ini kepada siapa pun demi keamanan database.</p>
        <div style="margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 11px; color: #94a3b8; text-align: center;">
          Pesan otomatis dari CuanFlix V2 Platform.
        </div>
      </div>
    `

    // Also write simulation to a local file for local dev environments (same as verify-otp simulation)
    if (process.env.NODE_ENV === "development") {
      const logMsg = `\n[SIMULASI GMAIL] OTP Verifikasi Admin Tambah Saldo untuk ${adminUser.email}: ${otp} (Berlaku hingga: ${new Date(expires).toLocaleTimeString()})\n`
      console.log(logMsg)
      try {
        await prisma.systemSetting.upsert({
          where: { key: "EMAIL_SIMULATION_LOG" },
          update: { value: logMsg },
          create: { key: "EMAIL_SIMULATION_LOG", value: logMsg, label: "Log Simulasi Email" }
        })
      } catch (err) {
        console.error("Failed to save email simulation log:", err)
      }
    }

    const emailSent = await sendEmail({
      to: adminUser.email,
      subject: "Kode Verifikasi OTP Tambah Saldo Admin CuanFlix",
      html: htmlBody
    })

    return NextResponse.json({ 
      message: emailSent ? 'Kode OTP telah dikirim ke email Anda' : 'Kode OTP gagal terkirim secara riil (simulasi tersimpan)' 
    })

  } catch (error) {
    console.error('Send Admin OTP error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
