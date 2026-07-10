"use client"

import { GameProvider } from "./_shared/GameContext"
import { ReactNode } from "react"
import { usePathname } from "next/navigation"

export default function GameLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isPoker = pathname === "/dashboard/game/cuanpoker"
  const isSubpage = pathname.startsWith("/dashboard/game/") && pathname !== "/dashboard/game" && !isPoker

  if (isPoker) {
    return <GameProvider>{children}</GameProvider>
  }

  if (isSubpage) {
    return (
      <GameProvider>
        <div className="w-full text-slate-100 game-light-theme-layout">
          {children}
        </div>
      </GameProvider>
    )
  }

  // Lobby gets the full wrapper (since it's not a subpage but needs the layout style context)
  return (
    <GameProvider>
      <div className="w-full min-h-screen bg-transparent text-slate-100 p-2 sm:p-4 md:p-4 game-light-theme-layout">
        {children}
      </div>
    </GameProvider>
  )
}

