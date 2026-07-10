"use client"
import { useState } from "react"
import toast from "react-hot-toast"
import { Copy, Link2 } from "lucide-react"

interface Props {
  code: string
  appUrl: string
}

export function ReferralCard({ code, appUrl }: Props) {
  const [copied, setCopied] = useState(false)
  const referralLink = `${appUrl}/register?ref=${code}`

  function copyToClipboard(text: string, type: "code" | "link") {
    if (typeof window !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => {
          showCopySuccess(type)
        })
        .catch(() => {
          fallbackCopyText(text, type)
        })
    } else {
      fallbackCopyText(text, type)
    }
  }

  function showCopySuccess(type: "code" | "link") {
    setCopied(true)
    toast.success(type === "code" ? "Kode referral disalin!" : "Link referral disalin!")
    setTimeout(() => setCopied(false), 2000)
  }

  function fallbackCopyText(text: string, type: "code" | "link") {
    if (typeof document === 'undefined') return
    const textArea = document.createElement("textarea")
    textArea.value = text
    textArea.style.top = "0"
    textArea.style.left = "0"
    textArea.style.position = "fixed"
    textArea.style.opacity = "0"

    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()

    try {
      const successful = document.execCommand('copy')
      if (successful) {
        showCopySuccess(type)
      } else {
        toast.error("Gagal menyalin teks")
      }
    } catch (err) {
      console.error('Fallback copy failed', err)
      toast.error("Gagal menyalin teks")
    }

    document.body.removeChild(textArea)
  }

  return (
    <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm flex flex-col gap-4">
      <h3 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider select-none">Kode Referral Anda</h3>

      {/* Copy Code */}
      <div className="flex gap-3">
        <div className="flex-1 bg-slate-900 border border-emerald-500/15 rounded-lg p-3 flex items-center justify-center text-lg font-black tracking-widest text-[#059669] select-all">
          {code}
        </div>
        <button 
          onClick={() => copyToClipboard(code, "code")} 
          className="inline-flex items-center gap-1.5 px-4 bg-[#0f172a] hover:bg-neutral-800 text-white font-extrabold rounded-lg text-xs transition-colors cursor-pointer border-none shadow-sm h-12"
        >
          <Copy size={14} />
          <span>Salin Kode</span>
        </button>
      </div>

      {/* Copy Link */}
      <div className="flex flex-col gap-1.5">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-1 select-none">Link Referral</label>
        <div className="flex gap-3">
          <input
            type="text"
            readOnly
            value={referralLink}
            className="flex-1 px-4 py-2.5 bg-slate-900 text-slate-400 border border-emerald-500/15 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#0f172a] h-10 select-all"
          />
          <button 
            onClick={() => copyToClipboard(referralLink, "link")} 
            className="inline-flex items-center gap-1.5 px-4 border border-emerald-500/15 bg-slate-900 text-slate-200 hover:bg-slate-900 font-bold rounded-lg text-xs transition-colors cursor-pointer h-10 shadow-sm"
          >
            <Link2 size={14} />
            <span>Salin Link</span>
          </button>
        </div>
      </div>
    </div>
  )
}
