import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"

// Bank nama Indonesia yang dikurasi (200+ nama)
const FIRST_NAMES = [
  "Adi","Agus","Ahmad","Aini","Aji","Amir","Andika","Anisa","Anto","Arif",
  "Arini","Aris","Ayu","Bima","Budi","Citra","Dani","Danu","Desi","Dewi",
  "Dian","Dimas","Dini","Doni","Dwi","Eka","Eko","Elsa","Endra","Endri",
  "Fajar","Fandi","Fani","Farid","Fera","Feri","Fitri","Galih","Gilang","Gita",
  "Guntur","Hadi","Hamid","Hani","Haris","Hendra","Heri","Hesti","Husna","Ima",
  "Imam","Indah","Iqbal","Irawati","Irfan","Irma","Ivan","Joko","Joni","Julia",
  "Karina","Kartika","Komang","Kurnia","Laila","Leni","Lestari","Linda","Lisa","Lutfi",
  "Mahdi","Mahendra","Mawar","Maya","Mega","Mira","Mona","Muhamad","Nadia","Nanda",
  "Nani","Nino","Nita","Nova","Novi","Nur","Nurdin","Nurul","Pandu","Putra",
  "Putri","Rahayu","Rahmat","Raisa","Ramadhan","Randy","Rangga","Rani","Reni","Rezky",
  "Rian","Riko","Rini","Rio","Risa","Rizki","Rizky","Rosa","Rosmita","Rudi",
  "Rudy","Santi","Sari","Sekar","Selvi","Sendi","Setiawan","Sinta","Siti","Slamet",
  "Sofi","Sri","Sugeng","Sulis","Susi","Sutra","Taufik","Teguh","Tika","Tini",
  "Tio","Toni","Tri","Triyono","Umar","Vina","Wahyu","Wati","Widi","Winda",
  "Wulan","Yani","Yanto","Yasmin","Yoga","Yogi","Yuli","Yuliana","Yunita","Yusuf",
  "Zahra","Zaki","Zul","Zulfa","Zulfan","Zulkifli","Bagas","Bayu","Bela","Bella",
  "Cahya","Candra","Cindy","Della","Denis","Deva","Devita","Dian","Dika","Dinan",
  "Dito","Ema","Feby","Febi","Fendy","Ferdi","Ferry","Fitriani","Galang","Garry",
  "Hendra","Hendri","Herry","Herri","Icha","Ilham","Isna","Janur","Jarwo","Jefri",
  "Joni","Kamal","Kamila","Kelvin","Kevin","Kinanti","Laras","Lastri","Latif","Lina",
]

const LAST_NAMES = [
  "Pratama","Putra","Santoso","Wibowo","Wijaya","Setiawan","Susanto","Saputra","Rahayu",
  "Sari","Hidayat","Kusuma","Permana","Nugroho","Cahyono","Purnomo","Utama","Handoko",
  "Kurniawan","Firmansyah","Hakim","Maulana","Ramadhan","Fadillah","Perdana","Mahendra",
  "Sulistyo","Wahyudi","Prasetyo","Gunawan","Arifin","Supriyanto","Hartono","Budiman",
  "Pangestu","Subagyo","Sunaryo","Prabowo","Yusuf","Hasanuddin","Sudirman",
]

function generateName(customNames: string[]): string {
  if (customNames.length > 0 && Math.random() < 0.4) {
    return customNames[Math.floor(Math.random() * customNames.length)].trim()
  }
  const first = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]
  const last = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]
  return `${first} ${last}`
}

function generatePersona(name: string): string {
  const parts = name.toLowerCase().split(" ")
  const rand = Math.floor(Math.random() * 900) + 100
  if (parts.length >= 2) {
    return `${parts[0]}_${parts[1]}${rand}`
  }
  return `${parts[0]}${rand}`
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const count = Math.min(500, Math.max(1, parseInt(body.count) || 10))
    const customNames: string[] = body.customNames
      ? body.customNames.split(",").map((n: string) => n.trim()).filter(Boolean)
      : []

    // Fetch first level id for bot accounts
    const level = await prisma.level.findFirst({ orderBy: { minTasks: "asc" } })
    const levelId = level?.id ?? null

    const bots: Prisma.UserCreateManyInput[] = []
    const usedEmails = new Set<string>()
    const usedReferrals = new Set<string>()
    const baseTs = Date.now().toString(36).toUpperCase()

    for (let i = 0; i < count; i++) {
      const name = generateName(customNames)
      const persona = generatePersona(name)
      let email = `bot.${persona}@internal.cuanflix.com`
      // Ensure uniqueness in this batch
      let suffix = 0
      while (usedEmails.has(email)) {
        suffix++
        email = `bot.${persona}.${suffix}@internal.cuanflix.com`
      }
      usedEmails.add(email)

      // Generate unique referral code using base timestamp + index + random
      let referralCode: string
      let refAttempt = 0
      do {
        const randPart = Math.random().toString(36).slice(2, 7).toUpperCase()
        referralCode = `B${baseTs}${i.toString(36).toUpperCase().padStart(3, "0")}${randPart}`.slice(0, 16)
        refAttempt++
      } while (usedReferrals.has(referralCode) && refAttempt < 10)
      usedReferrals.add(referralCode)

      bots.push({
        name,
        email,
        password: "BOT_ACCOUNT_NO_LOGIN_ALLOWED",
        isBot: true,
        botPersona: persona,
        referralCode,
        isEmailVerified: true,
        xp: Math.floor(Math.random() * 8000) + 200,
        levelId,
        balance: 0,
      })
    }

    // Batch insert, skip duplicates via skipDuplicates
    const result = await prisma.user.createMany({
      data: bots,
      skipDuplicates: true,
    })

    const totalBots = await prisma.user.count({ where: { isBot: true } })

    return NextResponse.json({ success: true, created: result.count, totalBots })
  } catch (err) {
    console.error("[bot-manager/generate POST]", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
