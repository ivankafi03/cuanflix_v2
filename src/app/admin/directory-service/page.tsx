import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { UserManagementClient } from "@/components/admin/UserManagementClient"

export const metadata = { title: "Manajemen User - Admin CuanFlix" }

export default async function AdminUsersPage() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard")

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      level: true,
    },
  })

  // Serialize users to plain objects (converting Decimal/Date & removing sensitive fields like password hashes)
  const serializedUsers = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isBanned: user.isBanned,
    lockedAt: user.lockedAt ? user.lockedAt.toISOString() : null,
    loginAttempts: user.loginAttempts,
    advertiserRep: user.advertiserRep,
    workerRep: user.workerRep,
    createdAt: user.createdAt.toISOString(),
    vipUntil: user.vipUntil ? user.vipUntil.toISOString() : null,
    balance: Number(user.balance || 0),
    escrowBalance: Number(user.escrowBalance || 0),
    level: user.level ? {
      name: user.level.name,
    } : null,
  }))

  return (
    <div className="w-full max-w-6xl mx-auto pb-20 animate-fade-in">
      {/* Header */}
      <div className="mb-6 select-none">
        <h1 className="text-xl font-extrabold text-emerald-950 tracking-tight">Manajemen User</h1>
        <p className="text-[13px] text-gray-500 mt-1 font-medium">Daftar semua pengguna yang terdaftar di platform CuanFlix V2.</p>
      </div>

      {/* Client Component Search & Lists */}
      <UserManagementClient initialUsers={serializedUsers} />
    </div>
  )
}
