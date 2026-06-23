import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { Topbar } from "@/components/layout/Topbar"
import { SidebarProvider } from "@/components/providers/SidebarProvider"
import { DashboardContainer } from "@/components/layout/DashboardContainer"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect('/login')
  if (session.user.role !== 'ADMIN') redirect('/dashboard')

  return (
    <SidebarProvider>
      <DashboardContainer sidebar={<Sidebar />} topbar={<Topbar />}>
        <div className="animate-fade-in">
          {children}
        </div>
      </DashboardContainer>
    </SidebarProvider>
  )
}

