import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { Topbar } from "@/components/layout/Topbar"
import { DashboardLayoutClient } from "@/components/layout/DashboardLayoutClient"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect('/login')

  return (
    <DashboardLayoutClient sidebar={<Sidebar />} topbar={<Topbar />}>
      {children}
    </DashboardLayoutClient>
  )
}



