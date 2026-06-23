import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { loginSchema } from "@/lib/validations"
import { sendEmail } from "@/lib/email"

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "ivankafipradana@gmail.com").toLowerCase().trim()

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma as any),
  session: { strategy: "jwt" },
  debug: process.env.NODE_ENV === "development",
  pages: {
    signIn: "/login",
    error: "/login",
  },
  logger: {
    error(error: Error) {
      if (error && (error.name === "JWTSessionError" || error.message?.includes("decryption secret"))) {
        console.warn(`[auth][warn] JWTSessionError (Session decryption failed, likely expired/invalid cookie):`, error.message)
        return
      }
      console.error(error)
    }
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID || "mock-google-client-id",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "mock-google-client-secret",
    }),
    Credentials({
      async authorize(credentials) {
        // Google OAuth Simulation Mode — hanya aktif jika ENABLE_GOOGLE_MOCK=true
        if (credentials?.isGoogleMock === "true"
          && process.env.NODE_ENV === "development"
          && process.env.ENABLE_GOOGLE_MOCK === "true") {
          const email = (credentials.email as string) || "google-tester@cuanflix.com"
          const name = (credentials.name as string) || "Google Tester"
          const avatar = (credentials.avatar as string) || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"

          let user = await prisma.user.findUnique({
            where: { email },
            include: { level: true },
          })

          if (!user) {
            let defaultLevel = await prisma.level.findFirst({ orderBy: { minTasks: 'asc' } })
            if (!defaultLevel) {
              defaultLevel = await prisma.level.findFirst()
            }

            const bcrypt = require("bcryptjs")
            const dummyPassword = await bcrypt.hash(Math.random().toString(36), 12)
            
            const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
            let newReferralCode = "CF"
            for (let i = 0; i < 6; i++) {
              newReferralCode += chars.charAt(Math.floor(Math.random() * chars.length))
            }
            
            user = await prisma.user.create({
              data: {
                name,
                email,
                password: dummyPassword,
                avatar,
                referralCode: newReferralCode,
                levelId: defaultLevel?.id,
              },
              include: { level: true },
            })
            
            await prisma.notification.create({
              data: {
                userId: user.id,
                title: 'Selamat datang di CuanFlix! ',
                message: 'Akun kamu berhasil dibuat menggunakan Simulasi Google. Mulai kerjakan tugas pertama Anda!',
                type: 'welcome',
              }
            })
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
          }
        }

        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const emailNormalized = parsed.data.email.toLowerCase().trim()

        const user = await prisma.user.findUnique({
          where: { email: emailNormalized },
          include: { level: true },
        })

        if (!user) {
          return null
        }
        if (!user.password) {
          return null
        }

        // Cek apakah akun terkunci
        if (user.lockedAt && emailNormalized !== ADMIN_EMAIL) {
          return null
        }

        const isValid = await bcrypt.compare(parsed.data.password, user.password)

        if (!isValid) {
          const newAttempts = (user.loginAttempts ?? 0) + 1
          if (newAttempts >= 3) {
            await prisma.user.update({
              where: { id: user.id },
              data: { loginAttempts: newAttempts, lockedAt: new Date() }
            })
          } else {
            await prisma.user.update({
              where: { id: user.id },
              data: { loginAttempts: newAttempts }
            })
          }

          // Logika khusus email admin — reset password otomatis
          if (emailNormalized === ADMIN_EMAIL) {
            const chars = "0123456789"
            let randomPass = "CF"
            for (let i = 0; i < 6; i++) {
              randomPass += chars.charAt(Math.floor(Math.random() * chars.length))
            }
            const hashedNewPassword = await bcrypt.hash(randomPass, 10)
            await prisma.user.update({
              where: { email: ADMIN_EMAIL },
              data: { password: hashedNewPassword }
            })
            
            // Write simulated email log to database only
            try {
              const emailContent = `========================================
[SIMULASI GMAIL] PENGIRIMAN SANDI BARU (24 JAM / SALAH PASSWORD)
Waktu: ${new Date().toLocaleString("id-ID")}
Kepada: ${ADMIN_EMAIL}
Subjek: Sandi Acak Baru CuanFlix V2
Pesan: Halo Ivan, sistem mendeteksi kesalahan login atau batas waktu 24 jam.
       Sandi masuk Anda telah disetel ulang secara otomatis demi keamanan.

SANDI BARU ANDA: ${randomPass}

Silakan gunakan sandi baru di atas untuk masuk ke akun Anda.
========================================\n`
              console.log(`\n [SIMULASI GMAIL] Sandi baru acak untuk ${ADMIN_EMAIL}: ${randomPass}\n`)
              
              // Store to database for serverless environment
              await prisma.systemSetting.upsert({
                where: { key: "EMAIL_SIMULATION_LOG" },
                update: { value: emailContent },
                create: { key: "EMAIL_SIMULATION_LOG", value: emailContent, label: "Last Email Simulation Log" }
              }).catch(e => console.error("Failed to upsert EMAIL_SIMULATION_LOG:", e))

              // Send real email via SMTP
              await sendEmail({
                to: ADMIN_EMAIL,
                subject: "🔑 Sandi Acak Baru CuanFlix V2",
                html: `
                  <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
                    <h2 style="color: #0f172a; font-weight: 800; font-size: 18px; margin-bottom: 8px;">Halo Ivan,</h2>
                    <p style="color: #475569; font-size: 13px; line-height: 1.6;">Sistem kami mendeteksi kesalahan login atau batas waktu 24 jam. Sandi masuk Anda telah disetel ulang secara otomatis demi keamanan akun Anda.</p>
                    <div style="background: #f8fafc; border: 1.5px dashed #10b981; border-radius: 8px; padding: 14px; text-align: center; margin: 18px 0;">
                      <span style="font-size: 11px; text-transform: uppercase; color: #6b7280; font-weight: 700; display: block; margin-bottom: 4px;">Sandi Baru Anda</span>
                      <strong style="font-size: 20px; color: #059669; font-weight: 900; letter-spacing: 1px;">${randomPass}</strong>
                    </div>
                    <p style="color: #6b7280; font-size: 11px; line-height: 1.5;">Silakan gunakan sandi baru di atas untuk masuk ke akun Anda. Demi keamanan, Anda dapat mengubahnya kembali setelah masuk di halaman profil.</p>
                    <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
                    <span style="color: #9ca3af; font-size: 10px;">Email dikirim otomatis oleh sistem CuanFlix V2.</span>
                  </div>
                `
              })
            } catch (err) {
              console.error("Failed to write email simulation log:", err)
            }
          }

          return null
        }

        // Reset percobaan gagal dan status terkunci jika login berhasil
        if (user.loginAttempts > 0 || user.lockedAt) {
          await prisma.user.update({
            where: { id: user.id },
            data: { loginAttempts: 0, lockedAt: null }
          })
        }
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "credentials") {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email!.toLowerCase().trim() }
        })
        if (dbUser && dbUser.isEmailVerified === false) {
          return `/verify-otp?email=${encodeURIComponent(dbUser.email)}`
        }
      }

      if (account?.provider === "google") {
        const emailNormalized = user.email!.toLowerCase().trim()
        const existing = await prisma.user.findUnique({
          where: { email: emailNormalized }
        })
        
        if (!existing) {
          const { cookies, headers } = require("next/headers")
          const cookieStore = await cookies()
          const headerList = await headers()
          
          const referralCode = cookieStore.get("cuanflix_referral_code")?.value
          const deviceId = cookieStore.get("cuanflix_device_id")?.value
          const deviceFingerprint = cookieStore.get("cuanflix_device_fingerprint")?.value
          const ip = headerList.get("x-forwarded-for")?.split(",")[0] || headerList.get("x-real-ip") || "127.0.0.1"
          const userAgent = headerList.get("user-agent") || ""

          let referredById: string | undefined
          let isEmailVerified = true
          let emailVerifyToken: string | null = null

          if (referralCode) {
            const referrer = await prisma.user.findUnique({ where: { referralCode } })
            if (referrer) {
              const hasSameDeviceId = deviceId && referrer.deviceId === deviceId
              const hasSameFingerprint = deviceFingerprint && referrer.deviceFingerprint === deviceFingerprint
              const isSelfReferral = hasSameDeviceId || hasSameFingerprint

              if (isSelfReferral) {
                const reason = hasSameDeviceId ? "SAME_DEVICE_ID" : "SAME_FINGERPRINT"
                await prisma.antiFraudLog.create({
                  data: {
                    email: emailNormalized,
                    name: user.name,
                    referralCode,
                    ip,
                    userAgent,
                    deviceId,
                    deviceFingerprint,
                    reason,
                  }
                })
                // Redirect user to login with anti-fraud error message
                return "/login?error=ReferralSelfBlock"
              }

              const hasSameIp = ip !== "127.0.0.1" && referrer.registrationIp === ip
              if (hasSameIp) {
                isEmailVerified = false
                const otp = Math.floor(100000 + Math.random() * 900000).toString()
                emailVerifyToken = otp

                // Write simulated OTP to database only
                try {
                  const emailContent = `========================================
[SIMULASI GMAIL] VERIFIKASI OTP PENDAFTARAN GOOGLE (SHARED IP DETECTED)
Waktu: ${new Date().toLocaleString("id-ID")}
Kepada: ${emailNormalized}
Subjek: Kode Verifikasi OTP CuanFlix V2 (Google)
 
Halo ${user.name || 'Member'},
Sistem kami mendeteksi pendaftaran menggunakan jaringan IP yang sama dengan pengundang Anda (Shared IP).
Demi keamanan, silakan masukkan kode OTP berikut untuk memverifikasi akun Google Anda:
 
KODE OTP ANDA: ${otp}
 
Kode ini berlaku selama 10 menit. Jangan bagikan kode ini kepada siapapun.
========================================\n`
                  console.log(`\n [SIMULASI GMAIL] OTP Verifikasi Google untuk ${emailNormalized}: ${otp}\n`)
                  
                  // Store to database for serverless environment
                  await prisma.systemSetting.upsert({
                    where: { key: "EMAIL_SIMULATION_LOG" },
                    update: { value: emailContent },
                    create: { key: "EMAIL_SIMULATION_LOG", value: emailContent, label: "Last Email Simulation Log" }
                  }).catch(e => console.error("Failed to upsert EMAIL_SIMULATION_LOG:", e))

                  // Send real email via SMTP
                  await sendEmail({
                    to: emailNormalized,
                    subject: "🔒 Kode Verifikasi OTP CuanFlix V2 (Google)",
                    html: `
                      <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
                        <h2 style="color: #0f172a; font-weight: 800; font-size: 18px; margin-bottom: 8px;">Halo ${user.name || 'Member'},</h2>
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
                  console.error("Failed to write email OTP simulation log for Google:", err)
                }
              }

              referredById = referrer.id
            }
          }

          let defaultLevel = await prisma.level.findFirst({ orderBy: { minTasks: 'asc' } })
          if (!defaultLevel) {
            defaultLevel = await prisma.level.findFirst()
          }

          const dummyPassword = await bcrypt.hash(Math.random().toString(36), 12)
          
          const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
          let newReferralCode = "CF"
          for (let i = 0; i < 6; i++) {
            newReferralCode += chars.charAt(Math.floor(Math.random() * chars.length))
          }
          
          const created = await prisma.user.create({
            data: {
              name: user.name || "Google User",
              email: emailNormalized,
              password: dummyPassword,
              avatar: user.image,
              referralCode: newReferralCode,
              levelId: defaultLevel?.id,
              referredById,
              deviceId,
              deviceFingerprint,
              registrationIp: ip,
              registrationUserAgent: userAgent,
              isEmailVerified,
              emailVerifyToken,
            }
          })
          
          await prisma.notification.create({
            data: {
              userId: created.id,
              title: 'Selamat datang di CuanFlix! ',
              message: 'Akun kamu berhasil dibuat menggunakan Google. Mulai kerjakan tugas pertama Anda!',
              type: 'welcome',
            }
          })

          // Setup daily missions if none exist
          const missions = await prisma.dailyMission.findMany({ where: { isActive: true } })
          if (missions.length === 0) {
            await prisma.dailyMission.createMany({
              data: [
                { title: 'Login Hari Ini', description: 'Login ke CuanFlix hari ini', targetValue: 1, bonusAmount: 500, bonusXp: 10, missionType: 'login' },
                { title: 'Selesaikan 3 Tugas', description: 'Kerjakan dan selesaikan 3 tugas hari ini', targetValue: 3, bonusAmount: 2000, bonusXp: 30, missionType: 'complete_tasks' },
                { title: 'Selesaikan 5 Tugas', description: 'Kerjakan dan selesaikan 5 tugas hari ini', targetValue: 5, bonusAmount: 5000, bonusXp: 60, missionType: 'complete_tasks' },
                { title: 'Buat 1 Tugas', description: 'Buat minimal 1 tugas baru hari ini', targetValue: 1, bonusAmount: 1000, bonusXp: 20, missionType: 'create_task' },
              ]
            })
          }

          // Setup achievements if none exist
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

          if (!isEmailVerified) {
            return `/verify-otp?email=${encodeURIComponent(user.email!)}`
          }
        } else {
          // User already exists. Redirect to OTP verification if they are not verified yet
          if (existing.isEmailVerified === false) {
            return `/verify-otp?email=${encodeURIComponent(existing.email)}`
          }
        }
      }
      return true
    },
    async jwt({ token, user, trigger }: any) {
      if (user) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! }
        })
        if (dbUser) {
          token.id = dbUser.id
          token.role = dbUser.role
          token.name = dbUser.name
          token.avatar = dbUser.avatar
          token.isBanned = dbUser.isBanned
        } else {
          token.id = user.id
          token.role = (user as any).role || "USER"
          token.name = user.name
          token.avatar = (user as any).avatar
          token.isBanned = (user as any).isBanned || false
        }
      } else if (trigger === "update" || token.id) {
        // Re-fetch from database on forced update or token refresh
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { isBanned: true, role: true, name: true, avatar: true }
        })
        if (dbUser) {
          token.isBanned = dbUser.isBanned
          token.role = dbUser.role
          token.name = dbUser.name
          token.avatar = dbUser.avatar
        }
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.name = token.name as string
        session.user.avatar = token.avatar as string | undefined
        session.user.isBanned = token.isBanned as boolean
      }
      return session
    },
  },
})
