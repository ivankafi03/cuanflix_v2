"use client"
import React from "react"
import { usePathname } from "next/navigation"
import { SidebarProvider } from "@/components/providers/SidebarProvider"
import { DashboardContainer } from "@/components/layout/DashboardContainer"

interface Props {
  children: React.ReactNode
  sidebar: React.ReactNode
  topbar: React.ReactNode
}

export function DashboardLayoutClient({ children, sidebar, topbar }: Props) {
  const pathname = usePathname()
  const isChatPage = pathname === '/dashboard/chat' || pathname === '/dashboard/chat-admin'
  const isPoker = pathname === '/dashboard/game/cuanpoker'

  if (isChatPage || isPoker) {
    return <>{children}</>
  }

  return (
    <SidebarProvider>
      <DashboardContainer sidebar={sidebar} topbar={topbar}>
        {children}
      </DashboardContainer>
    </SidebarProvider>
  )
}
