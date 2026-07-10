"use client"
import React from "react"
import { useSidebar } from "@/components/providers/SidebarProvider"
import { cn } from "@/lib/utils"

interface DashboardContainerProps {
  children: React.ReactNode
  sidebar: React.ReactNode
  topbar: React.ReactNode
}

export function DashboardContainer({ children, sidebar, topbar }: DashboardContainerProps) {
  const { isCollapsed, isMobileOpen, setIsMobileOpen } = useSidebar()

  return (
    <div className="min-h-screen bg-[#080b11] relative overflow-x-clip">
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[190] md:hidden transition-opacity duration-300"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {sidebar}

      {/* Main layout — offset to the right by sidebar width */}
      <div className={cn(
        "min-h-screen flex flex-col transition-all duration-200",
        isCollapsed ? "sidebar-collapsed" : "sidebar-expanded"
      )}>
        {topbar}
        <main className="flex-1 w-full min-w-0 pt-14">
          <div className="w-full px-3 sm:px-4 py-4 md:px-10 md:py-8 pb-20 md:pb-10 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
