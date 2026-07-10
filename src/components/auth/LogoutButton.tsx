"use client"
import { signOut } from "next-auth/react"
import { LogOut } from "lucide-react"

export function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="mt-6 flex w-full h-11 items-center justify-center gap-2 rounded-lg bg-[#c5221f] hover:bg-[#a51b19] text-white font-bold text-xs shadow-sm cursor-pointer transition-colors border-none"
    >
      <LogOut size={16} />
      <span>Keluar dari Akun</span>
    </button>
  )
}
