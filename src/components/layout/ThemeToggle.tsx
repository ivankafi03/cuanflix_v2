"use client"
import { useState, useEffect } from "react"
import { Sun, Moon } from "lucide-react"

export function ThemeToggle({ minimal = false }: { minimal?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("dark")
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const savedTheme = localStorage.getItem("cuanflix-theme") as "light" | "dark" | null
    if (savedTheme) {
      setTheme(savedTheme)
      document.documentElement.classList.toggle("dark", savedTheme === "dark")
    } else {
      const initial = "dark"
      setTheme(initial)
      document.documentElement.classList.toggle("dark", true)
    }
  }, [])

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light"
    setTheme(nextTheme)
    localStorage.setItem("cuanflix-theme", nextTheme)
    document.documentElement.classList.toggle("dark", nextTheme === "dark")
  }

  if (!mounted) {
    if (minimal) {
      return (
        <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 opacity-50" />
      )
    }
    return (
      <div className="w-full h-11 border border-white/5 rounded-xl bg-slate-800 opacity-50" />
    )
  }

  if (minimal) {
    return (
      <button
        onClick={toggleTheme}
        title="Ubah Tema"
        className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 border border-white/10 hover:bg-slate-700 cursor-pointer transition-colors text-slate-300"
      >
        {theme === "light" ? <Moon size={16} /> : <Sun size={16} className="text-amber-400 fill-amber-400" />}
      </button>
    )
  }

  return (
    <button
      onClick={toggleTheme}
      title="Ubah Tema"
      className="flex items-center justify-center p-2.5 border border-white/5 rounded-xl bg-slate-800 text-slate-350 hover:bg-slate-700 cursor-pointer transition-colors w-full h-11 font-bold text-xs gap-2 select-none"
    >
      {theme === "light" ? (
        <>
          <Moon size={16} className="text-slate-400" />
          <span>Mode Gelap</span>
        </>
      ) : (
        <>
          <Sun size={16} className="text-amber-400 fill-amber-400" />
          <span>Mode Terang</span>
        </>
      )}
    </button>
  )
}
