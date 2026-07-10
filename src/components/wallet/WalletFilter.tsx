"use client"
import { useRouter, useSearchParams } from "next/navigation"
import { useState, useTransition, useRef, useEffect } from "react"
import { Search, ChevronDown, Check } from "lucide-react"

const FILTER_OPTIONS = [
  { value: "ALL", label: "Semua Transaksi" },
  { value: "TOPUP", label: "Top Up" },
  { value: "WITHDRAW", label: "Tarik Dana" },
  { value: "TASK_EARNING", label: "Hasil Kerja Tugas" },
  { value: "TASK_ESCROW", label: "Escrow Pasang Tugas" },
  { value: "REFERRAL_BONUS", label: "Bonus Referral" },
  { value: "DAILY_MISSION_BONUS", label: "Bonus Misi Harian" },
]

export function WalletFilter({ currentType, currentSearch }: { currentType: string; currentSearch: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  
  const [search, setSearch] = useState(currentSearch)
  const [type, setType] = useState(currentType)
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  function applyFilters(newType = type, newSearch = search) {
    startTransition(() => {
      const params = new URLSearchParams(searchParams ? searchParams.toString() : "")
      if (newType && newType !== "ALL") {
        params.set("type", newType)
      } else {
        params.delete("type")
      }

      if (newSearch.trim()) {
        params.set("search", newSearch.trim())
      } else {
        params.delete("search")
      }

      params.set("page", "1") // reset to page 1 on filter change
      router.push(`/dashboard/wallet?${params.toString()}`)
    })
  }

  const selectedOption = FILTER_OPTIONS.find(opt => opt.value === type) || FILTER_OPTIONS[0]

  return (
    <div className="flex flex-col md:flex-row gap-3 select-none">
      {/* Search Input */}
      <div className="relative flex-1">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
          <Search size={16} />
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyFilters()}
          placeholder="Cari keterangan transaksi..."
          className="w-full pl-10 pr-4 py-2 bg-slate-900 dark:bg-slate-900 border border-white/5 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-100 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-slate-900 dark:focus:bg-slate-950 transition-all h-10"
        />
      </div>

      {/* Custom Dropdown */}
      <div className="relative w-full md:w-56" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full px-4.5 py-2 bg-slate-900 dark:bg-slate-900 border border-white/5 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-200 dark:text-slate-200 outline-none hover:border-white/20 dark:hover:border-slate-700 transition-all h-10 flex items-center justify-between cursor-pointer"
        >
          <span className="truncate">{selectedOption.label}</span>
          <ChevronDown size={16} className={`text-slate-500 dark:text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
        </button>

        {isOpen && (
          <div className="absolute z-30 left-0 right-0 mt-1 bg-slate-900 dark:bg-slate-950 border border-white/5 dark:border-slate-800 rounded-lg shadow-xl py-1.5 overflow-hidden animate-fade-in">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setType(opt.value)
                  setIsOpen(false)
                  applyFilters(opt.value)
                }}
                className={`w-full px-4 py-2.5 text-left text-xs font-bold transition-colors flex items-center justify-between cursor-pointer ${
                  opt.value === type 
                    ? "bg-emerald-500/100/100/100/100/100/100/100/10 dark:bg-emerald-950/30 text-emerald-400 dark:text-emerald-400" 
                    : "text-slate-300 dark:text-slate-300 hover:bg-slate-900 dark:hover:bg-slate-900"
                }`}
              >
                <span>{opt.label}</span>
                {opt.value === type && <Check size={14} className="text-emerald-400 dark:text-emerald-400" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>

  )
}

