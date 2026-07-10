"use client"
import { useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

export function WalletPagination({ currentPage, totalPages }: { currentPage: number; totalPages: number }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  function changePage(newPage: number) {
    if (newPage < 1 || newPage > totalPages) return
    startTransition(() => {
      const params = new URLSearchParams(searchParams ? searchParams.toString() : "")
      params.set("page", String(newPage))
      router.push(`/dashboard/wallet?${params.toString()}`)
    })
  }

  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between p-4 border-t border-white/5 bg-slate-900 select-none">
      <div className="text-xs text-slate-400 font-semibold">
        Halaman <strong className="text-slate-100">{currentPage}</strong> dari <strong className="text-slate-100">{totalPages}</strong>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => changePage(currentPage - 1)}
          disabled={currentPage === 1 || isPending}
          className="p-2 border border-white/5 rounded-lg bg-slate-900 hover:bg-slate-900 text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          onClick={() => changePage(currentPage + 1)}
          disabled={currentPage === totalPages || isPending}
          className="p-2 border border-white/5 rounded-lg bg-slate-900 hover:bg-slate-900 text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
