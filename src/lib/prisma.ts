import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import { Pool } from "pg"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient() {
  const dbUrl = process.env.DATABASE_URL
  let pool: Pool
  
  if (dbUrl) {
    try {
      const url = new URL(dbUrl)
      pool = new Pool({
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        host: url.hostname,
        port: parseInt(url.port || "5432"),
        database: url.pathname.substring(1).split("?")[0],
      })
    } catch (e) {
      console.error("Failed to parse DATABASE_URL manually, falling back to connectionString:", e)
      pool = new Pool({ connectionString: dbUrl })
    }
  } else {
    pool = new Pool()
  }

  const adapter = new PrismaPg(pool)
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
