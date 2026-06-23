import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"
import bcrypt from "bcryptjs"
import dotenv from "dotenv"

dotenv.config()

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  console.log("Seeding database...")

  // 1. Levels
  const levels = [
    { name: "Pemula", minTasks: 0, bonus: 0, color: "#94A3B8" },
    { name: "Aktif", minTasks: 10, bonus: 5000, color: "#34D399" },
    { name: "Profesional", minTasks: 50, bonus: 30000, color: "#3B82F6" },
    { name: "Master", minTasks: 200, bonus: 150000, color: "#F59E0B" },
  ]

  console.log("Seeding Levels...")
  for (const lvl of levels) {
    await prisma.level.upsert({
      where: { id: lvl.name.toLowerCase() },
      update: lvl,
      create: { id: lvl.name.toLowerCase(), ...lvl },
    })
  }
  console.log("Levels seeded ✅")

  // Fetch the Pemula level to associate with new users
  const levelNewbie = await prisma.level.findFirst({ where: { name: "Pemula" } })
  const levelId = levelNewbie?.id || "pemula"

  // 2. Default Role Accounts
  console.log("Seeding Default Role Accounts...")
  const hashedPassword = await bcrypt.hash("password123", 10)

  // Admin Account
  const admin = await prisma.user.upsert({
    where: { email: "ivankafipradana@gmail.com" },
    update: {
      password: hashedPassword,
      role: "ADMIN",
      isEmailVerified: true,
    },
    create: {
      name: "Ivan Admin",
      email: "ivankafipradana@gmail.com",
      password: hashedPassword,
      role: "ADMIN",
      referralCode: "CFIVAN",
      levelId,
      isEmailVerified: true,
    }
  })
  console.log(` - Admin Account: ivankafipradana@gmail.com (Password: password123)`)

  // Advertiser Account
  const advertiser = await prisma.user.upsert({
    where: { email: "advertiser@cuanflix.com" },
    update: {
      password: hashedPassword,
      balance: 1000000, // Pre-fund with Rp 1,000,000
      isEmailVerified: true,
    },
    create: {
      name: "Advertiser Premium",
      email: "advertiser@cuanflix.com",
      password: hashedPassword,
      role: "USER",
      referralCode: "CFADVERT",
      balance: 1000000,
      levelId,
      isEmailVerified: true,
    }
  })
  console.log(` - Advertiser Account: advertiser@cuanflix.com (Password: password123, Balance: Rp 1.000.000)`)

  // Worker Account
  const worker = await prisma.user.upsert({
    where: { email: "worker@cuanflix.com" },
    update: {
      password: hashedPassword,
      isEmailVerified: true,
    },
    create: {
      name: "Worker Rajin",
      email: "worker@cuanflix.com",
      password: hashedPassword,
      role: "USER",
      referralCode: "CFWORKER",
      levelId,
      isEmailVerified: true,
    }
  })
  console.log(` - Worker Account: worker@cuanflix.com (Password: password123)`)

  // 3. Pre-configured Active Tasks
  console.log("Seeding Active Freelance Tasks...")
  const activeTasks = [
    {
      title: "Follow Instagram @cuanflix.official",
      category: "FOLLOW_INSTAGRAM" as const,
      targetUrl: "https://instagram.com/cuanflix.official",
      instructions: "1. Buka link Instagram @cuanflix.official.\n2. Klik Follow.\n3. Jangan unfollow selama minimal 30 hari.\n4. Ambil screenshot profil Anda yang memperlihatkan status sudah follow untuk verifikasi.",
      totalSlots: 100,
      remainingSlots: 92,
      pricePerWorker: 1500,
      totalBudget: 150000,
      platformFee: 15000,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      status: "ACTIVE" as const,
      creatorId: advertiser.id,
    },
    {
      title: "Subscribe Channel YouTube CuanFlix",
      category: "SUBSCRIBE_YOUTUBE" as const,
      targetUrl: "https://youtube.com/c/cuanflix",
      instructions: "1. Buka channel YouTube CuanFlix melalui link target.\n2. Tekan tombol SUBSCRIBE.\n3. Pastikan notifikasi lonceng aktif.\n4. Kirim screenshot bukti Anda telah subscribe untuk verifikasi advertiser.",
      totalSlots: 50,
      remainingSlots: 45,
      pricePerWorker: 2500,
      totalBudget: 125000,
      platformFee: 12500,
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: "ACTIVE" as const,
      creatorId: advertiser.id,
    },
    {
      title: "Follow Akun TikTok @cuanflix.news",
      category: "FOLLOW_TIKTOK" as const,
      targetUrl: "https://tiktok.com/@cuanflix.news",
      instructions: "1. Buka profil TikTok @cuanflix.news melalui tombol target.\n2. Klik tombol Follow.\n3. Kirim screenshot profil Anda sebagai bukti pengerjaan.",
      totalSlots: 200,
      remainingSlots: 188,
      pricePerWorker: 1000,
      totalBudget: 200000,
      platformFee: 20000,
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      status: "ACTIVE" as const,
      creatorId: advertiser.id,
    },
    {
      title: "Share Link Artikel Tips Freelance CuanFlix",
      category: "SHARE_LINK" as const,
      targetUrl: "https://cuanflix.com/blog/tips-freelance",
      instructions: "1. Kunjungi link artikel yang tertera.\n2. Bagikan/Share ke Facebook, Twitter (X), atau grup WhatsApp Anda.\n3. Screenshot postingan share Anda dan pastikan post diset publik.",
      totalSlots: 75,
      remainingSlots: 72,
      pricePerWorker: 2000,
      totalBudget: 150000,
      platformFee: 15000,
      deadline: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      status: "ACTIVE" as const,
      creatorId: advertiser.id,
    }
  ]

  for (const t of activeTasks) {
    const existing = await prisma.task.findFirst({
      where: { title: t.title }
    })
    if (!existing) {
      await prisma.task.create({ data: t })
    }
  }
  console.log("Tasks seeded ✅")

  // 4. Daily Missions
  const missions = [
    {
      title: "Kerjakan 1 Tugas",
      description: "Selesaikan 1 tugas hari ini untuk mendapatkan bonus saldo.",
      targetValue: 1,
      bonusAmount: 500,
      bonusXp: 10,
      missionType: "complete_tasks",
      isActive: true,
    },
    {
      title: "Kerjakan 3 Tugas",
      description: "Selesaikan 3 tugas hari ini untuk mendapatkan bonus saldo lebih besar.",
      targetValue: 3,
      bonusAmount: 2000,
      bonusXp: 30,
      missionType: "complete_tasks",
      isActive: true,
    },
  ]

  console.log("Seeding Daily Missions...")
  for (const m of missions) {
    await prisma.dailyMission.upsert({
      where: { id: m.title.toLowerCase().replace(/ /g, "_") },
      update: m,
      create: { id: m.title.toLowerCase().replace(/ /g, "_"), ...m },
    })
  }
  console.log("Daily Missions seeded ✅")

  // 5. Achievements
  const achievements = [
    {
      name: "Tugas Pertama",
      description: "Berhasil menyelesaikan tugas pertama Anda di CuanFlix.",
      icon: "🎯",
      bonusAmount: 1000,
      condition: JSON.stringify({ type: "tasks_done", value: 1 }),
      isActive: true,
    },
    {
      name: "Advertiser Pemula",
      description: "Berhasil membuat tugas promosi pertama Anda.",
      icon: "📋",
      bonusAmount: 2000,
      condition: JSON.stringify({ type: "tasks_created", value: 1 }),
      isActive: true,
    },
    {
      name: "Super Sponsor",
      description: "Berhasil mengundang 5 teman menggunakan kode referral Anda.",
      icon: "🤝",
      bonusAmount: 10000,
      condition: JSON.stringify({ type: "referrals", value: 5 }),
      isActive: true,
    },
  ]

  console.log("Seeding Achievements...")
  for (const a of achievements) {
    await prisma.achievement.upsert({
      where: { id: a.name.toLowerCase().replace(/ /g, "_") },
      update: a,
      create: { id: a.name.toLowerCase().replace(/ /g, "_"), ...a },
    })
  }
  console.log("Achievements seeded ✅")

  console.log("Seeding complete! 🚀")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
