"use client"
import { useState, useEffect } from "react"
import { Sparkles, ArrowRight, Play, Wallet, Trophy, Gamepad2, X } from "lucide-react"

export function OnboardingWalkthrough() {
  const [step, setStep] = useState<number>(-1) // -1 means checking localStorage

  useEffect(() => {
    const isCompleted = localStorage.getItem("cuanflix-onboarding-done")
    if (!isCompleted) {
      setStep(0) // Start walkthrough
    }
  }, [])

  function handleNext() {
    setStep((prev) => prev + 1)
  }

  function handleSkip() {
    localStorage.setItem("cuanflix-onboarding-done", "true")
    setStep(99) // Done
  }

  if (step === -1 || step >= 5) return null

  const steps = [
    {
      title: "Selamat Datang di CuanFlix!",
      description: "Platform terbaik untuk menghasilkan uang dengan menonton video, menyelesaikan tugas harian, dan bermain game. Mari ikuti tur singkat kami!",
      icon: Sparkles,
      color: "from-emerald-500 to-emerald-600",
    },
    {
      title: "Nonton Video Dapat Cuan",
      description: "Pergi ke menu Nonton Video untuk mulai memutar film sponsor pendek dan dapatkan komisi langsung ke saldo Anda setelah video selesai.",
      icon: Play,
      color: "from-pink-500 to-rose-500",
    },
    {
      title: "Main Game Seru & Kompetitif",
      description: "Ada puluhan game seru di Game Zone. Mainkan, kumpulkan XP, dan jadilah yang terbaik di Papan Peringkat Global untuk bonus saldo!",
      icon: Gamepad2,
      color: "from-violet-500 to-indigo-500",
    },
    {
      title: "Misi Harian & Pencapaian",
      description: "Selesaikan misi harian seperti mengerjakan tugas tertentu atau klaim lencana prestasi unik untuk melipatgandakan penghasilan Anda.",
      icon: Trophy,
      color: "from-amber-500 to-yellow-500",
    },
    {
      title: "Tarik Saldo Instan ke DANA",
      description: "Pantau dompet digital Anda, lakukan deposit top-up, atau langsung tarik penghasilan Anda ke e-wallet DANA kapan saja dengan mudah.",
      icon: Wallet,
      color: "from-teal-500 to-emerald-500",
    },
  ]

  const current = steps[step]
  const Icon = current.icon

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm select-none animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 dark:bg-slate-900 border border-white/5 dark:border-slate-800 rounded-lg p-4 md:p-4 shadow-2xl flex flex-col items-center text-center">
        {/* Skip button */}
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-700 dark:hover:bg-slate-900 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer border-none bg-transparent"
        >
          <X size={18} />
        </button>

        {/* Step Icon */}
        <div className={`w-14 h-14 rounded-lg bg-gradient-to-br ${current.color} text-white flex items-center justify-center mb-5 shadow-lg shadow-emerald-500/10`}>
          <Icon size={28} />
        </div>

        {/* Step Title & Description */}
        <h3 className="text-base font-extrabold text-slate-100 dark:text-white leading-snug mb-2 uppercase tracking-wide">
          {current.title}
        </h3>
        <p className="text-[13px] text-slate-400 dark:text-slate-400 font-semibold leading-relaxed mb-6">
          {current.description}
        </p>

        {/* Indicator dots */}
        <div className="flex items-center gap-2 mb-6">
          {steps.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === step ? "w-6 bg-emerald-500/100/100/100/100/100/100/100/100" : "w-1.5 bg-slate-200 dark:bg-slate-900"
              }`}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="w-full flex gap-3">
          {step > 0 && (
            <button
              onClick={() => setStep((p) => p - 1)}
              className="flex-1 py-2.5 rounded-lg border border-white/5 dark:border-slate-800 bg-slate-900 dark:bg-slate-900 text-slate-300 dark:text-slate-350 hover:bg-slate-900 dark:hover:bg-slate-750 font-bold text-xs transition-colors cursor-pointer"
            >
              Kembali
            </button>
          )}
          <button
            onClick={step === steps.length - 1 ? handleSkip : handleNext}
            className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 font-bold text-xs hover:shadow-lg transition-all flex items-center justify-center gap-1.5 border-none cursor-pointer"
          >
            <span>{step === steps.length - 1 ? "Mulai Sekarang!" : "Berikutnya"}</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}
