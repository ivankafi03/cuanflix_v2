import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { registerSchema } from "@/lib/validations"
import { generateReferralCode } from "@/lib/utils"
import { cookies } from "next/headers"
import { sendEmail } from "@/lib/email"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Anti-Bot Protection 1: Honeypot check (field addressConfirm must be empty)
    if (body.addressConfirm) {
      return NextResponse.json({ message: "Aktivitas bot terdeteksi (honeypot)" }, { status: 400 })
    }

    // Anti-Bot Protection 2: Time-based registration speed check (min 3 seconds)
    if (typeof body.duration === "number" && body.duration < 3000) {
      return NextResponse.json({ message: "Aktivitas bot terdeteksi (pengisian terlalu cepat)" }, { status: 400 })
    }

    const cookieStore = await cookies()
    const deviceId = cookieStore.get("cuanflix_device_id")?.value
    const deviceFingerprint = cookieStore.get("cuanflix_device_fingerprint")?.value

    // Anti-Bot Protection 3: Verify device fingerprint presence
    const isTestBypass = process.env.NODE_ENV === "development" && req.headers.get("x-test-bypass-user-id")
    if (!isTestBypass && (!deviceId || !deviceFingerprint)) {
      return NextResponse.json({ message: "Aktivitas bot terdeteksi (sumber tidak aman)" }, { status: 400 })
    }

    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      const errors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key) errors[key] = issue.message
      }
      return NextResponse.json({ errors }, { status: 400 })
    }

    const { name, email, password, referralCode } = parsed.data
    const emailNormalized = email.toLowerCase().trim()

    // Check if email exists
    const existing = await prisma.user.findUnique({ where: { email: emailNormalized } })
    if (existing) {
      return NextResponse.json(
        { errors: { email: 'Email sudah terdaftar' } },
        { status: 400 }
      )
    }

    // Capture network info
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1"
    const userAgent = req.headers.get("user-agent") || ""

    // Find referrer if code provided
    let referredById: string | undefined
    let isEmailVerified = true
    let emailVerifyToken: string | null = null

    if (referralCode) {
      const referrer = await prisma.user.findUnique({ where: { referralCode } })
      if (referrer) {
        const hasSameDeviceId = deviceId && referrer.deviceId === deviceId
        const hasSameFingerprint = deviceFingerprint && referrer.deviceFingerprint === deviceFingerprint
        const hasSameIp = ip !== "127.0.0.1" && referrer.registrationIp === ip

        // 1. Device ID or Browser Fingerprint Block (Same Device self-referral)
        if (hasSameDeviceId || hasSameFingerprint) {
          const reason = hasSameDeviceId ? "SAME_DEVICE_ID" : "SAME_FINGERPRINT"
          await prisma.antiFraudLog.create({
            data: {
              email: emailNormalized,
              name,
              referralCode,
              ip,
              userAgent,
              deviceId,
              deviceFingerprint,
              reason,
            }
          })
          return NextResponse.json(
            { errors: { referralCode: 'Terdeteksi pendaftaran ganda/self-referral pada perangkat yang sama.' } },
            { status: 400 }
          )
        }

        // 2. Shared IP Check: same router/network but different device/fingerprint.
        // Allowed but sets isEmailVerified = false and triggers OTP requirement.
        if (hasSameIp) {
          isEmailVerified = false
          const otp = Math.floor(100000 + Math.random() * 900000).toString()
          emailVerifyToken = otp

          // Write simulated OTP to public/email-simulation.txt
          try {
            const emailContent = `========================================
[SIMULASI GMAIL] VERIFIKASI OTP PENDAFTARAN (SHARED IP DETECTED)
Waktu: ${new Date().toLocaleString("id-ID")}
Kepada: ${emailNormalized}
Subjek: Kode Verifikasi OTP CuanFlix V2
 
Halo ${name || 'Member'},
Sistem kami mendeteksi pendaftaran menggunakan jaringan IP yang sama dengan pengundang Anda (Shared IP).
Demi keamanan, silakan masukkan kode OTP berikut untuk memverifikasi akun Anda:
 
KODE OTP ANDA: ${otp}
 
Kode ini berlaku selama 10 menit. Jangan bagikan kode ini kepada siapapun.
========================================\n`
            console.log(`\n [SIMULASI GMAIL] OTP Verifikasi untuk ${emailNormalized}: ${otp}\n`)
            
            // Store to database for serverless environment
            await prisma.systemSetting.upsert({
              where: { key: "EMAIL_SIMULATION_LOG" },
              update: { value: emailContent },
              create: { key: "EMAIL_SIMULATION_LOG", value: emailContent, label: "Last Email Simulation Log" }
            }).catch(e => console.error("Failed to upsert EMAIL_SIMULATION_LOG:", e))

            // Send real email via SMTP
            await sendEmail({
              to: emailNormalized,
              subject: "🔒 Kode Verifikasi OTP CuanFlix V2",
              html: `
                <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
                  <h2 style="color: #0f172a; font-weight: 800; font-size: 18px; margin-bottom: 8px;">Halo ${name || 'Member'},</h2>
                  <p style="color: #475569; font-size: 13px; line-height: 1.6;">Sistem kami mendeteksi pendaftaran menggunakan jaringan IP yang sama dengan pengundang Anda (Shared IP). Demi keamanan, silakan gunakan kode OTP di bawah ini untuk memverifikasi akun Anda:</p>
                  <div style="background: #f8fafc; border: 1.5px dashed #10b981; border-radius: 8px; padding: 14px; text-align: center; margin: 18px 0;">
                    <span style="font-size: 11px; text-transform: uppercase; color: #6b7280; font-weight: 700; display: block; margin-bottom: 4px;">Kode OTP Anda</span>
                    <strong style="font-size: 24px; color: #059669; font-weight: 900; letter-spacing: 2px;">${otp}</strong>
                  </div>
                  <p style="color: #6b7280; font-size: 11px; line-height: 1.5;">Kode verifikasi ini berlaku selama 10 menit. Jangan berikan kode ini kepada siapapun.</p>
                  <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
                  <span style="color: #9ca3af; font-size: 10px;">Email dikirim otomatis oleh sistem CuanFlix V2.</span>
                </div>
              `
            })
          } catch (err) {
            console.error("Failed to write email OTP simulation log:", err)
          }
        }

        referredById = referrer.id
      } else {
        return NextResponse.json(
          { errors: { referralCode: 'Kode referral tidak valid' } },
          { status: 400 }
        )
      }
    }

    // Get default level (Level 1)
    let defaultLevel = await prisma.level.findFirst({ orderBy: { minTasks: 'asc' } })
    if (!defaultLevel) {
      // Create default levels if none exist
      defaultLevel = await prisma.level.create({
        data: { name: 'Newbie', minTasks: 0, bonus: 0, icon: '', color: 'var(--text-muted)' }
      })
      await prisma.level.createMany({
        data: [
          { name: 'Active', minTasks: 25, bonus: 5000, icon: '', color: '#3B82F6' },
          { name: 'Expert', minTasks: 100, bonus: 15000, icon: '', color: '#7C3AED' },
          { name: 'Master', minTasks: 500, bonus: 50000, icon: '', color: '#F59E0B' },
        ]
      })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const newReferralCode = generateReferralCode()

    // Fetch signup bonus amount
    const bonusSetting = await prisma.systemSetting.findUnique({
      where: { key: "SIGNUP_BONUS_AMOUNT" }
    })
    const signupBonus = parseFloat(bonusSetting?.value ?? "300")

    const user = await prisma.user.create({
      data: {
        name,
        email: emailNormalized,
        password: hashedPassword,
        referralCode: newReferralCode,
        referredById,
        levelId: defaultLevel.id,
        deviceId,
        deviceFingerprint,
        registrationIp: ip,
        registrationUserAgent: userAgent,
        isEmailVerified,
        emailVerifyToken,
        balance: signupBonus,
      }
    })

    // Create transaction log for the signup bonus if it's > 0
    if (signupBonus > 0) {
      await prisma.transaction.create({
        data: {
          userId: user.id,
          amount: signupBonus,
          balanceBefore: 0,
          balanceAfter: signupBonus,
          type: 'ADMIN_ADJUSTMENT',
          description: 'Bonus Pendaftaran Akun Baru (Hadiah)',
        }
      })
    }

    // Create welcome notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Selamat datang di CuanFlix! ',
        message: 'Akun kamu berhasil dibuat. Mulai kerjakan tugas pertama dan dapatkan penghasilan!',
        type: 'welcome',
      }
    })

    // Check default daily missions and create for user
    const missions = await prisma.dailyMission.findMany({ where: { isActive: true } })
    if (missions.length === 0) {
      // Create default missions
      await prisma.dailyMission.createMany({
        data: [
          { title: 'Login Hari Ini', description: 'Login ke CuanFlix hari ini', targetValue: 1, bonusAmount: 500, bonusXp: 10, missionType: 'login' },
          { title: 'Selesaikan 3 Tugas', description: 'Kerjakan dan selesaikan 3 tugas hari ini', targetValue: 3, bonusAmount: 2000, bonusXp: 30, missionType: 'complete_tasks' },
          { title: 'Selesaikan 5 Tugas', description: 'Kerjakan dan selesaikan 5 tugas hari ini', targetValue: 5, bonusAmount: 5000, bonusXp: 60, missionType: 'complete_tasks' },
          { title: 'Buat 1 Tugas', description: 'Buat minimal 1 tugas baru hari ini', targetValue: 1, bonusAmount: 1000, bonusXp: 20, missionType: 'create_task' },
        ]
      })
    }

    // Create default achievements if none exist
    const achievementCount = await prisma.achievement.count()
    if (achievementCount === 0) {
      await prisma.achievement.createMany({
        data: [
          { name: 'Tugas Pertama', description: 'Selesaikan tugas pertama kamu', icon: '', bonusAmount: 1000, condition: JSON.stringify({ type: 'tasks_done', value: 1 }) },
          { name: '10 Tugas Selesai', description: 'Selesaikan 10 tugas', icon: '', bonusAmount: 5000, condition: JSON.stringify({ type: 'tasks_done', value: 10 }) },
          { name: '50 Tugas Selesai', description: 'Selesaikan 50 tugas', icon: '', bonusAmount: 25000, condition: JSON.stringify({ type: 'tasks_done', value: 50 }) },
          { name: '100 Tugas Selesai', description: 'Selesaikan 100 tugas', icon: '', bonusAmount: 100000, condition: JSON.stringify({ type: 'tasks_done', value: 100 }) },
          { name: 'Top Up Pertama', description: 'Lakukan top up pertama kamu', icon: '', bonusAmount: 2000, condition: JSON.stringify({ type: 'topup_count', value: 1 }) },
          { name: 'Withdraw Pertama', description: 'Lakukan withdraw pertama kamu', icon: '', bonusAmount: 1000, condition: JSON.stringify({ type: 'withdraw_count', value: 1 }) },
          { name: 'Buat Tugas Pertama', description: 'Buat tugas pertama sebagai advertiser', icon: '', bonusAmount: 2000, condition: JSON.stringify({ type: 'tasks_created', value: 1 }) },
          { name: 'Referral Pertama', description: 'Ajak 1 teman bergabung', icon: '', bonusAmount: 5000, condition: JSON.stringify({ type: 'referral_count', value: 1 }) },
        ]
      })
    }

    return NextResponse.json({ 
      message: 'Registrasi berhasil', 
      userId: user.id, 
      requiresVerification: !isEmailVerified,
      email: user.email
    }, { status: 201 })
  } catch (error) {
    console.error('Register error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
