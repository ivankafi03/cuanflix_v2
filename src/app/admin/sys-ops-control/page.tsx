"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import toast from "react-hot-toast"
import { 
  Gamepad2, Save, RefreshCw, AlertCircle, 
  Coins, Zap, MousePointerClick, Timer, HelpCircle 
} from "lucide-react"

export default function AdminGameConfigPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Config States
  const [enabled, setEnabled] = useState(true)
  const [dailyMaxEarning, setDailyMaxEarning] = useState(1.5)
  const [energyMax, setEnergyMax] = useState(100)
  const [tapRatio, setTapRatio] = useState(10)
  const [catchRatio, setCatchRatio] = useState(1)
  const [refillCooldown, setRefillCooldown] = useState(15)
  const [catchDuration, setCatchDuration] = useState(30)
  const [adUrls, setAdUrls] = useState("")
  
  // New States for game maximum scores
  const [tapMaxScore, setTapMaxScore] = useState(100)
  const [catchMaxScore, setCatchMaxScore] = useState(1500)
  const [flappyMaxScore, setFlappyMaxScore] = useState(100)
  const [snakeMaxScore, setSnakeMaxScore] = useState(200)
  const [spaceMaxScore, setSpaceMaxScore] = useState(1500)
  const [jumpMaxScore, setJumpMaxScore] = useState(3000)
  const [towerMaxScore, setTowerMaxScore] = useState(100)
  const [tictactoeMaxScore, setTictactoeMaxScore] = useState(50)
  const [memoryMaxScore, setMemoryMaxScore] = useState(1000)
  const [breakerMaxScore, setBreakerMaxScore] = useState(50000)
  const [archerMaxScore, setArcherMaxScore] = useState(1000)
  const [soccerMaxScore, setSoccerMaxScore] = useState(20)
  const [boltsMaxScore, setBoltsMaxScore] = useState(3000)
  const [crashMaxScore, setCrashMaxScore] = useState(1000)
  const [hitMaxScore, setHitMaxScore] = useState(1000)
  const [plinkoMaxScore, setPlinkoMaxScore] = useState(2000)
  const [pokerMaxScore, setPokerMaxScore] = useState(10000)

  // New States for game energy costs and other games
  const [catchEnergyCost, setCatchEnergyCost] = useState(15)
  const [runnerRatio, setRunnerRatio] = useState(1)
  const [runnerEnergyCost, setRunnerEnergyCost] = useState(10)
  const [runnerMaxScore, setRunnerMaxScore] = useState(1000)
  const [matchRatio, setMatchRatio] = useState(10)
  const [matchEnergyCost, setMatchEnergyCost] = useState(15)
  const [matchMaxScore, setMatchMaxScore] = useState(1000)
  const [flappyRatio, setFlappyRatio] = useState(1)
  const [flappyEnergyCost, setFlappyEnergyCost] = useState(10)
  const [snakeRatio, setSnakeRatio] = useState(10)
  const [snakeEnergyCost, setSnakeEnergyCost] = useState(10)
  const [spaceRatio, setSpaceRatio] = useState(10)
  const [spaceEnergyCost, setSpaceEnergyCost] = useState(10)
  const [jumpRatio, setJumpRatio] = useState(1)
  const [jumpEnergyCost, setJumpEnergyCost] = useState(10)
  const [towerRatio, setTowerRatio] = useState(1)
  const [towerEnergyCost, setTowerEnergyCost] = useState(10)
  const [tictactoeRatio, setTictactoeRatio] = useState(10)
  const [tictactoeEnergyCost, setTictactoeEnergyCost] = useState(10)
  const [memoryRatio, setMemoryRatio] = useState(10)
  const [memoryEnergyCost, setMemoryEnergyCost] = useState(10)
  const [breakerRatio, setBreakerRatio] = useState(200)
  const [breakerEnergyCost, setBreakerEnergyCost] = useState(25)
  const [archerRatio, setArcherRatio] = useState(1)
  const [archerEnergyCost, setArcherEnergyCost] = useState(10)
  const [pokerEnergyCost, setPokerEnergyCost] = useState(20)
  const [pokerRakePercent, setPokerRakePercent] = useState(5)
  const [pokerChipsPerEnergy, setPokerChipsPerEnergy] = useState(50)
  const [pokerChipToRp, setPokerChipToRp] = useState(100)
  const [soccerRatio, setSoccerRatio] = useState(1)
  const [soccerEnergyCost, setSoccerEnergyCost] = useState(10)
  const [boltsRatio, setBoltsRatio] = useState(1)
  const [boltsEnergyCost, setBoltsEnergyCost] = useState(10)
  const [crashRatio, setCrashRatio] = useState(1)
  const [crashEnergyCost, setCrashEnergyCost] = useState(10)
  const [hitRatio, setHitRatio] = useState(1)
  const [hitEnergyCost, setHitEnergyCost] = useState(10)
  const [plinkoRatio, setPlinkoRatio] = useState(1)
  const [plinkoEnergyCost, setPlinkoEnergyCost] = useState(10)
  const [referralRewardAmount, setReferralRewardAmount] = useState(5.0)
  const [referralMinTasks, setReferralMinTasks] = useState(5)
  const [replayAd, setReplayAd] = useState(true)
  const [signupBonusAmount, setSignupBonusAmount] = useState(0.3)
  const [minWithdrawFirst, setMinWithdrawFirst] = useState(0.3)
  const [minWithdrawSubsequent, setMinWithdrawSubsequent] = useState(50.0)

  useEffect(() => {
    if (status === "unauthenticated" || (session && session.user.role !== "ADMIN")) {
      router.push("/dashboard")
      return
    }

    if (status === "authenticated") {
      fetchConfig()
    }
  }, [status, session, router])

  async function fetchConfig() {
    try {
      setLoading(true)
      const res = await fetch("/api/admin/sys-ops-control/config")
      if (!res.ok) throw new Error("Gagal mengambil data")
      const data = await res.json()
      
      setEnabled(data.enabled)
      setDailyMaxEarning(data.dailyMaxEarning / 1000)
      setEnergyMax(data.energyMax)
      setTapRatio(data.tapRatio)
      setCatchRatio(data.catchRatio)
      setRefillCooldown(data.refillCooldown)
      setCatchDuration(data.catchDuration)
      setAdUrls(data.adUrls)
      
      // Load new values
      setTapMaxScore(data.tapMaxScore ?? 100)
      setCatchEnergyCost(data.catchEnergyCost ?? 15)
      setCatchMaxScore(data.catchMaxScore ?? 1500)
      setRunnerRatio(data.runnerRatio ?? 1)
      setRunnerEnergyCost(data.runnerEnergyCost ?? 10)
      setRunnerMaxScore(data.runnerMaxScore ?? 1000)
      setMatchRatio(data.matchRatio ?? 10)
      setMatchEnergyCost(data.matchEnergyCost ?? 15)
      setMatchMaxScore(data.matchMaxScore ?? 1000)
      setFlappyRatio(data.flappyRatio ?? 1)
      setFlappyEnergyCost(data.flappyEnergyCost ?? 10)
      setFlappyMaxScore(data.flappyMaxScore ?? 100)
      setSnakeRatio(data.snakeRatio ?? 10)
      setSnakeEnergyCost(data.snakeEnergyCost ?? 10)
      setSnakeMaxScore(data.snakeMaxScore ?? 200)
      setSpaceRatio(data.spaceRatio ?? 10)
      setSpaceEnergyCost(data.spaceEnergyCost ?? 10)
      setSpaceMaxScore(data.spaceMaxScore ?? 1500)
      setJumpRatio(data.jumpRatio ?? 1)
      setJumpEnergyCost(data.jumpEnergyCost ?? 10)
      setJumpMaxScore(data.jumpMaxScore ?? 3000)
      setTowerRatio(data.towerRatio ?? 1)
      setTowerEnergyCost(data.towerEnergyCost ?? 10)
      setTowerMaxScore(data.towerMaxScore ?? 100)
      setTictactoeRatio(data.tictactoeRatio ?? 10)
      setTictactoeEnergyCost(data.tictactoeEnergyCost ?? 10)
      setTictactoeMaxScore(data.tictactoeMaxScore ?? 50)
      setMemoryRatio(data.memoryRatio ?? 10)
      setMemoryEnergyCost(data.memoryEnergyCost ?? 10)
      setMemoryMaxScore(data.memoryMaxScore ?? 1000)
      setBreakerRatio(data.breakerRatio ?? 200)
      setBreakerEnergyCost(data.breakerEnergyCost ?? 25)
      setBreakerMaxScore(data.breakerMaxScore ?? 50000)
      setArcherRatio(data.archerRatio ?? 1)
      setArcherEnergyCost(data.archerEnergyCost ?? 10)
      setArcherMaxScore(data.archerMaxScore ?? 1000)
      setPokerEnergyCost(data.pokerEnergyCost ?? 20)
      setPokerRakePercent(data.pokerRakePercent ?? 5)
      setPokerChipsPerEnergy(data.pokerChipsPerEnergy ?? 50)
      setPokerChipToRp(data.pokerChipToRp ?? 100)
      setPokerMaxScore(data.pokerMaxScore ?? 10000)
      setSoccerRatio(data.soccerRatio ?? 1)
      setSoccerEnergyCost(data.soccerEnergyCost ?? 10)
      setSoccerMaxScore(data.soccerMaxScore ?? 20)
      setBoltsRatio(data.boltsRatio ?? 1)
      setBoltsEnergyCost(data.boltsEnergyCost ?? 10)
      setBoltsMaxScore(data.boltsMaxScore ?? 3000)
      setCrashRatio(data.crashRatio ?? 1)
      setCrashEnergyCost(data.crashEnergyCost ?? 10)
      setCrashMaxScore(data.crashMaxScore ?? 1000)
      setHitRatio(data.hitRatio ?? 1)
      setHitEnergyCost(data.hitEnergyCost ?? 10)
      setHitMaxScore(data.hitMaxScore ?? 1000)
      setPlinkoRatio(data.plinkoRatio ?? 1)
      setPlinkoEnergyCost(data.plinkoEnergyCost ?? 10)
      setPlinkoMaxScore(data.plinkoMaxScore ?? 2000)
      setReferralRewardAmount((data.referralRewardAmount ?? 5000) / 1000)
      setReferralMinTasks(data.referralMinTasks ?? 5)
      setReplayAd(data.replayAd ?? true)
      setSignupBonusAmount((data.signupBonusAmount ?? 300) / 1000)
      setMinWithdrawFirst((data.minWithdrawFirst ?? 300) / 1000)
      setMinWithdrawSubsequent((data.minWithdrawSubsequent ?? 50000) / 1000)
    } catch (err) {
      console.error(err)
      toast.error("Gagal memuat konfigurasi game")
    } finally {
      setLoading(false)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    
    // Simple client side checks
    if (
      dailyMaxEarning < 0 || energyMax <= 0 || tapRatio <= 0 || tapMaxScore <= 0 || catchRatio <= 0 || refillCooldown < 0 || catchDuration <= 0 || !adUrls.trim() ||
      catchEnergyCost < 0 || catchMaxScore <= 0 || runnerRatio <= 0 || runnerEnergyCost < 0 || runnerMaxScore <= 0 || matchRatio <= 0 || matchEnergyCost < 0 || matchMaxScore <= 0 || 
      flappyRatio <= 0 || flappyEnergyCost < 0 || flappyMaxScore <= 0 ||
      snakeRatio <= 0 || snakeEnergyCost < 0 || snakeMaxScore <= 0 ||
      spaceRatio <= 0 || spaceEnergyCost < 0 || spaceMaxScore <= 0 ||
      jumpRatio <= 0 || jumpEnergyCost < 0 || jumpMaxScore <= 0 ||
      towerRatio <= 0 || towerEnergyCost < 0 || towerMaxScore <= 0 ||
      tictactoeRatio <= 0 || tictactoeEnergyCost < 0 || tictactoeMaxScore <= 0 ||
      memoryRatio <= 0 || memoryEnergyCost < 0 || memoryMaxScore <= 0 ||
      breakerRatio <= 0 || breakerEnergyCost < 0 || breakerMaxScore <= 0 ||
      archerRatio <= 0 || archerEnergyCost < 0 || archerMaxScore <= 0 ||
      pokerEnergyCost < 0 || pokerRakePercent < 0 || pokerChipsPerEnergy <= 0 || pokerChipToRp <= 0 || pokerMaxScore <= 0 ||
      soccerRatio <= 0 || soccerEnergyCost < 0 || soccerMaxScore <= 0 ||
      boltsRatio <= 0 || boltsEnergyCost < 0 || boltsMaxScore <= 0 ||
      crashRatio <= 0 || crashEnergyCost < 0 || crashMaxScore <= 0 ||
      hitRatio <= 0 || hitEnergyCost < 0 || hitMaxScore <= 0 ||
      plinkoRatio <= 0 || plinkoEnergyCost < 0 || plinkoMaxScore <= 0 ||
      referralRewardAmount < 0 || referralMinTasks < 0 ||
      signupBonusAmount < 0 || minWithdrawFirst < 0 || minWithdrawSubsequent < 0
    ) {
      toast.error("Pastikan semua nilai input valid dan tidak kosong")
      return
    }

    try {
      setSaving(true)
      const res = await fetch("/api/admin/sys-ops-control/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          dailyMaxEarning: Math.round(Number(dailyMaxEarning) * 1000),
          energyMax,
          tapRatio,
          tapMaxScore,
          catchRatio,
          refillCooldown,
          catchDuration,
          adUrls,
          catchEnergyCost,
          catchMaxScore,
          runnerRatio,
          runnerEnergyCost,
          runnerMaxScore,
          matchRatio,
          matchEnergyCost,
          matchMaxScore,
          flappyRatio,
          flappyEnergyCost,
          flappyMaxScore,
          snakeRatio,
          snakeEnergyCost,
          snakeMaxScore,
          spaceRatio,
          spaceEnergyCost,
          spaceMaxScore,
          jumpRatio,
          jumpEnergyCost,
          jumpMaxScore,
          towerRatio,
          towerEnergyCost,
          towerMaxScore,
          tictactoeRatio,
          tictactoeEnergyCost,
          tictactoeMaxScore,
          memoryRatio,
          memoryEnergyCost,
          memoryMaxScore,
          breakerRatio,
          breakerEnergyCost,
          breakerMaxScore,
          archerRatio,
          archerEnergyCost,
          archerMaxScore,
          pokerEnergyCost,
          pokerRakePercent,
          pokerChipsPerEnergy,
          pokerChipToRp,
          pokerMaxScore,
          soccerRatio,
          soccerEnergyCost,
          soccerMaxScore,
          boltsRatio,
          boltsEnergyCost,
          boltsMaxScore,
          crashRatio,
          crashEnergyCost,
          crashMaxScore,
          hitRatio,
          hitEnergyCost,
          hitMaxScore,
          plinkoRatio,
          plinkoEnergyCost,
          plinkoMaxScore,
          referralRewardAmount: Math.round(Number(referralRewardAmount) * 1000),
          referralMinTasks,
          replayAd,
          signupBonusAmount: Math.round(Number(signupBonusAmount) * 1000),
          minWithdrawFirst: Math.round(Number(minWithdrawFirst) * 1000),
          minWithdrawSubsequent: Math.round(Number(minWithdrawSubsequent) * 1000)
        })
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan")
      }

      toast.success(data.message || "Konfigurasi berhasil diperbarui")
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Terjadi kesalahan saat menyimpan")
    } finally {
      setSaving(false)
    }
  }

  if (loading || status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <RefreshCw size={28} className="text-emerald-400 animate-spin" />
        <p className="text-sm font-semibold text-emerald-200">Memuat konfigurasi...</p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-4xl mx-auto pb-20 animate-fade-in select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Gamepad2 size={24} className="text-emerald-400" />
            Konfigurasi Game Zone
          </h1>
          <p className="text-[13px] text-slate-400 mt-1 font-medium">
            Atur keseimbangan gameplay, konversi cuan, dan simulasi penayangan iklan sponsor.
          </p>
        </div>
        
        {/* Toggle Game Enabled */}
        <div className="flex items-center gap-3 bg-slate-900 border border-white/5 p-2.5 px-4 rounded-lg shadow-sm">
          <span className="text-[12px] font-bold text-white">Status Game Zone</span>
          <button
            type="button"
            onClick={() => setEnabled(!enabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              enabled ? "bg-emerald-600" : "bg-slate-600"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-slate-900 shadow ring-0 transition duration-200 ease-in-out ${
                enabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Row 1: Finansial & Limit */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Daily Max Earning */}
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
            <label className="flex items-center gap-2 text-[12px] font-extrabold text-white uppercase tracking-wider mb-2">
              <Coins size={14} className="text-emerald-400" />
              Maks Pendapatan Harian Member ($)
            </label>
            <input
              type="number"
              value={dailyMaxEarning}
              onChange={e => setDailyMaxEarning(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full text-[13px] font-bold text-slate-200 p-2.5 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
              min="0"
              step="0.01"
              placeholder="Contoh: 1.50"
              required
            />
            <p className="text-[10px] text-slate-500 font-semibold mt-2">
              Batas maksimum dolar (USD) yang dapat diperoleh member dari game per hari. Jika limit tercapai, member hanya mendapat XP. (Contoh: 1.50 = $1.50)
            </p>
          </div>

          {/* Max Energy */}
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
            <label className="flex items-center gap-2 text-[12px] font-extrabold text-white uppercase tracking-wider mb-2">
              <Zap size={14} className="text-emerald-400" />
              Maks Energi Harian
            </label>
            <input
              type="number"
              value={energyMax}
              onChange={e => setEnergyMax(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full text-[13px] font-bold text-slate-200 p-2.5 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
              min="1"
              placeholder="Contoh: 100"
              required
            />
            <p className="text-[10px] text-slate-500 font-semibold mt-2">
              Kapasitas maksimal energi user. Bermain game mengurangi energi ini, dan harus diisi ulang via link sponsor.
            </p>
          </div>
        </div>

        {/* Section: Bonus Pendaftaran & Batas Penarikan */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
          <h3 className="text-[13px] font-extrabold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Coins size={16} className="text-emerald-400" />
            Bonus Pendaftaran & Batasan Penarikan
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Bonus Pendaftaran ($)
              </label>
              <input
                type="number"
                value={signupBonusAmount}
                onChange={e => setSignupBonusAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                min="0"
                step="0.01"
                required
              />
              <p className="text-[9px] text-slate-500 font-semibold mt-1">
                Saldo gratis yang langsung diperoleh member saat mendaftar. (Contoh: 0.30 = $0.30)
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Min. WD Pertama Kali ($)
              </label>
              <input
                type="number"
                value={minWithdrawFirst}
                onChange={e => setMinWithdrawFirst(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                min="0"
                step="0.01"
                required
              />
              <p className="text-[9px] text-slate-500 font-semibold mt-1">
                Batas minimum penarikan dana untuk transaksi pertama kali. (Contoh: 0.30 = $0.30)
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Min. WD Selanjutnya ($)
              </label>
              <input
                type="number"
                value={minWithdrawSubsequent}
                onChange={e => setMinWithdrawSubsequent(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                min="0"
                step="0.01"
                required
              />
              <p className="text-[9px] text-slate-500 font-semibold mt-1">
                Batas minimum penarikan dana setelah transaksi pertama. (Contoh: 50.00 = $50.00)
              </p>
            </div>
          </div>
        </div>

        {/* Section: Detail per Game */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
          <h3 className="text-[13px] font-extrabold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Gamepad2 size={16} className="text-emerald-400" />
            Detail Konversi & Biaya per Game
          </h3>
          
          <div className="space-y-6">
            {/* Cuan Tap */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <MousePointerClick size={14} className="text-emerald-400" />
                Cuan Tap (Clicker)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Tap (Klik per $1)</label>
                  <input
                    type="number"
                    value={tapRatio}
                    onChange={e => setTapRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: 1 klik koin = +1 skor. Energi yang berkurang = 1 energi per klik. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={tapMaxScore}
                    onChange={e => setTapMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
                <div className="flex items-center text-[10px] text-slate-500 font-semibold mt-4">
                  * Biaya energi untuk Cuan Tap dinamis (1 energi per klik koin).
                </div>
              </div>
            </div>

            {/* Cuan Catch */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Coins size={14} className="text-emerald-400" />
                Cuan Catch
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Catch (Skor per $1)</label>
                  <input
                    type="number"
                    value={catchRatio}
                    onChange={e => setCatchRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Koin Emas = +10, Celengan Babi = +20, Hati = +5, Berlian = +50, Bom = -15. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={catchEnergyCost}
                    onChange={e => setCatchEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={catchMaxScore}
                    onChange={e => setCatchMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Runner */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Runner
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Runner (Skor per $1)</label>
                  <input
                    type="number"
                    value={runnerRatio}
                    onChange={e => setRunnerRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Koin Emas = +10 skor. Jarak lari juga menambah skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={runnerEnergyCost}
                    onChange={e => setRunnerEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={runnerMaxScore}
                    onChange={e => setRunnerMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Match */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Match (Match-3)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Match (Skor per $1)</label>
                  <input
                    type="number"
                    value={matchRatio}
                    onChange={e => setMatchRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Pecah 3 blok sejajar = +10 skor (~3.33 skor per blok). (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={matchEnergyCost}
                    onChange={e => setMatchEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={matchMaxScore}
                    onChange={e => setMatchMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
              {/* Ad Replay Toggle */}
              <div className="mt-4 flex items-center justify-between bg-slate-900 border border-white/5 rounded-lg px-4 py-3">
                <div>
                  <p className="text-[12px] font-bold text-slate-300">Iklan Paksa saat Main Lagi (Semua Game)</p>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Jika aktif, pemain diarahkan ke halaman iklan setiap kali klik "Main Lagi" di semua game.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplayAd(!replayAd)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ml-4 ${
                    replayAd ? "bg-emerald-600" : "bg-slate-600"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-slate-900 shadow ring-0 transition duration-200 ease-in-out ${
                      replayAd ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Flappy Cuan */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Flappy Cuan
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Flappy Cuan (Skor per $1)</label>
                  <input
                    type="number"
                    value={flappyRatio}
                    onChange={e => setFlappyRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Melewati 1 pipa rintangan = +1 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={flappyEnergyCost}
                    onChange={e => setFlappyEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={flappyMaxScore}
                    onChange={e => setFlappyMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Ular Cuan */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Ular Cuan (Snake)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Ular Cuan (Skor per $1)</label>
                  <input
                    type="number"
                    value={snakeRatio}
                    onChange={e => setSnakeRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Memakan 1 makanan = +10 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={snakeEnergyCost}
                    onChange={e => setSnakeEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={snakeMaxScore}
                    onChange={e => setSnakeMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Space */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Space (Space Shooter)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Space (Skor per $1)</label>
                  <input
                    type="number"
                    value={spaceRatio}
                    onChange={e => setSpaceRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Hancurkan Asteroid/Musuh = +5, Alien = +20, Celengan Terbang = +15 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={spaceEnergyCost}
                    onChange={e => setSpaceEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={spaceMaxScore}
                    onChange={e => setSpaceMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Jump */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Jump (Doodle Jump)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Jump (Skor per $1)</label>
                  <input
                    type="number"
                    value={jumpRatio}
                    onChange={e => setJumpRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Koin Emas = +15 skor. Ketinggian lompatan juga menambah skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={jumpEnergyCost}
                    onChange={e => setJumpEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={jumpMaxScore}
                    onChange={e => setJumpMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Tower */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Tower (Stack Builder)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Tower (Skor per $1)</label>
                  <input
                    type="number"
                    value={towerRatio}
                    onChange={e => setTowerRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Tumpukan Sempurna (Perfect) = +15, Tumpukan Normal = +10 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={towerEnergyCost}
                    onChange={e => setTowerEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={towerMaxScore}
                    onChange={e => setTowerMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Tic-Tac-Cuan */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Tic-Tac-Cuan (Tic-Tac-Toe vs Bot)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Tic-Tac-Cuan (Skor per $1)</label>
                  <input
                    type="number"
                    value={tictactoeRatio}
                    onChange={e => setTictactoeRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Menang = 50 skor, Seri = 20 skor, Kalah = 0 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={tictactoeEnergyCost}
                    onChange={e => setTictactoeEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={tictactoeMaxScore}
                    onChange={e => setTictactoeMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Memory */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Memory (Pair Cards)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Memory (Skor per $1)</label>
                  <input
                    type="number"
                    value={memoryRatio}
                    onChange={e => setMemoryRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Cocok 1 pasang kartu = +10 skor. Selesai level = sisa waktu + bonus perfect (+50). (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={memoryEnergyCost}
                    onChange={e => setMemoryEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={memoryMaxScore}
                    onChange={e => setMemoryMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Breaker */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Breaker (Brick Breaker)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Breaker (Skor per $1)</label>
                  <input
                    type="number"
                    value={breakerRatio}
                    onChange={e => setBreakerRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Hancurkan Balok = 10-30 skor, Power-up = +50, Selesai level = +100, Sempurna = +200. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={breakerEnergyCost}
                    onChange={e => setBreakerEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={breakerMaxScore}
                    onChange={e => setBreakerMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Archer */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Archer (Bow & Arrow)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Archer (Skor per $1)</label>
                  <input
                    type="number"
                    value={archerRatio}
                    onChange={e => setArcherRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Akurasi tembakan target = s/d 50 skor, Pecahkan balon = 10-25 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={archerEnergyCost}
                    onChange={e => setArcherEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={archerMaxScore}
                    onChange={e => setArcherMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Bola */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Bola (Soccer 1vs1)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan Bola (Gol per $1)</label>
                  <input
                    type="number"
                    value={soccerRatio}
                    onChange={e => setSoccerRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Setiap gol yang dicetak pemain ke gawang lawan = +1 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={soccerEnergyCost}
                    onChange={e => setSoccerEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={soccerMaxScore}
                    onChange={e => setSoccerMaxScore(Math.max(5, parseInt(e.target.value, 10) || 5))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="5"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Nuts & Bolts */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Nuts & Bolts (Puzzle)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan (Plat Jatuh per $1)</label>
                  <input
                    type="number"
                    value={boltsRatio}
                    onChange={e => setBoltsRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Setiap plat jatuh = +100 skor. Selesai level = +500 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={boltsEnergyCost}
                    onChange={e => setBoltsEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={boltsMaxScore}
                    onChange={e => setBoltsMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Crash */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Crash (Rocket Multiplier)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan (Unit Pengali per $1)</label>
                  <input
                    type="number"
                    value={crashRatio}
                    onChange={e => setCrashRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Cash Out sebelum roket menabrak = Multiplier * 100 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={crashEnergyCost}
                    onChange={e => setCrashEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={crashMaxScore}
                    onChange={e => setCrashMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Hit */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Hit (Knife/Bolt Thrower)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan (Skor per $1)</label>
                  <input
                    type="number"
                    value={hitRatio}
                    onChange={e => setHitRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Pisau mengenai target kayu = +100 skor. Mengenai koin target = +500 skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={hitEnergyCost}
                    onChange={e => setHitEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={hitMaxScore}
                    onChange={e => setHitMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Plinko */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Plinko (Bouncing Coin)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan (Unit Multiplier per $1)</label>
                  <input
                    type="number"
                    value={plinkoRatio}
                    onChange={e => setPlinkoRatio(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Bola jatuh ke ember = 100 * pengali. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={plinkoEnergyCost}
                    onChange={e => setPlinkoEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={plinkoMaxScore}
                    onChange={e => setPlinkoMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Cuan Poker */}
            <div className="p-4 bg-slate-900 border border-white/5 rounded-lg">
              <h4 className="text-[12px] font-bold text-slate-200 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Gamepad2 size={14} className="text-emerald-400" />
                Cuan Poker (Texas Hold'em vs Bots)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biaya Energi (per Main)</label>
                  <input
                    type="number"
                    value={pokerEnergyCost}
                    onChange={e => setPokerEnergyCost(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Chips per Energi</label>
                  <input
                    type="number"
                    value={pokerChipsPerEnergy}
                    onChange={e => setPokerChipsPerEnergy(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="1"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Batas Skor Maksimal</label>
                  <input
                    type="number"
                    value={pokerMaxScore}
                    onChange={e => setPokerMaxScore(Math.max(10, parseInt(e.target.value, 10) || 10))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="10"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rake Persen (%)</label>
                  <input
                    type="number"
                    value={pokerRakePercent}
                    onChange={e => setPokerRakePercent(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0"
                    step="any"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Rasio Cuan (Chip per $1)</label>
                  <input
                    type="number"
                    value={pokerChipToRp}
                    onChange={e => setPokerChipToRp(Math.max(0.1, parseFloat(e.target.value) || 0.1))}
                    className="w-full text-[13px] font-bold text-slate-200 p-2.5 bg-slate-900 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
                    min="0.1"
                    step="any"
                    required
                  />
                  <p className="text-[9px] text-slate-500 font-semibold mt-1">Petunjuk skor: Chip yang berhasil dimenangkan langsung dihitung sebagai skor. (Skor akhir dibagi rasio ini untuk mendapat USD * 1000).</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section: Referral Config */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
            <label className="flex items-center gap-2 text-[12px] font-extrabold text-white uppercase tracking-wider mb-2">
              <Coins size={14} className="text-emerald-400" />
              Bonus Saldo Referral ($)
            </label>
            <input
              type="number"
              value={referralRewardAmount}
              onChange={e => setReferralRewardAmount(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full text-[13px] font-bold text-slate-200 p-2.5 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
              min="0"
              step="0.01"
              placeholder="Contoh: 5.00"
              required
            />
            <p className="text-[10px] text-slate-500 font-semibold mt-2">
              Jumlah saldo (USD) yang didapatkan pengundang ketika teman yang diundang aktif menyelesaikan tugas. (Contoh: 5.00 = $5.00)
            </p>
          </div>

          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
            <label className="flex items-center gap-2 text-[12px] font-extrabold text-white uppercase tracking-wider mb-2">
              <HelpCircle size={14} className="text-emerald-400" />
              Minimal Tugas Referee Selesai
            </label>
            <input
              type="number"
              value={referralMinTasks}
              onChange={e => setReferralMinTasks(Math.max(0, parseInt(e.target.value, 10) || 0))}
              className="w-full text-[13px] font-bold text-slate-200 p-2.5 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
              min="0"
              placeholder="Contoh: 5"
              required
            />
            <p className="text-[10px] text-slate-500 font-semibold mt-2">
              Jumlah tugas (tasks done) minimum yang harus diselesaikan oleh referee agar bonus referral dicairkan ke pengundang.
            </p>
          </div>
        </div>

        {/* Cooldown Refill */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
            <label className="flex items-center gap-2 text-[12px] font-extrabold text-white uppercase tracking-wider mb-2">
              <Timer size={14} className="text-emerald-400" />
              Cooldown Refill Energi (Detik)
            </label>
            <input
              type="number"
              value={refillCooldown}
              onChange={e => setRefillCooldown(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full text-[13px] font-bold text-slate-200 p-2.5 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
              min="1"
              placeholder="Contoh: 15"
              required
            />
            <p className="text-[10px] text-slate-500 font-semibold mt-2">
              Waktu tunggu sponsor yang harus ditaati member agar mendapatkan isi ulang energi.
            </p>
          </div>

          <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
            <label className="flex items-center gap-2 text-[12px] font-extrabold text-white uppercase tracking-wider mb-2">
              <Timer size={14} className="text-emerald-400" />
              Durasi Game Catch (Detik)
            </label>
            <input
              type="number"
              value={catchDuration}
              onChange={e => setCatchDuration(Math.max(5, parseInt(e.target.value, 10) || 5))}
              className="w-full text-[13px] font-bold text-slate-200 p-2.5 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent"
              min="5"
              placeholder="Contoh: 30"
              required
            />
            <p className="text-[10px] text-slate-500 font-semibold mt-2">
              Durasi waktu bermain game Tangkap Koin (Cuan Catch) dalam satu sesi permainan.
            </p>
          </div>
        </div>

        {/* Textarea: Sponsor Simulator URLs */}
        <div className="bg-slate-900 border border-emerald-500/15 rounded-lg p-4 shadow-sm">
          <label className="flex items-center gap-2 text-[12px] font-extrabold text-white uppercase tracking-wider mb-2">
            <HelpCircle size={14} className="text-emerald-400" />
            Daftar Link Iklan Simulasi (Pisahkan dengan koma)
          </label>
          <textarea
            value={adUrls}
            onChange={e => setAdUrls(e.target.value)}
            className="w-full text-[12px] font-mono text-slate-200 p-2.5 border border-white/5 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent h-20"
            placeholder="https://google.com,https://wikipedia.org"
            required
          />
          <p className="text-[10px] text-slate-500 font-semibold mt-2">
            Daftar URL yang akan dibuka di tab baru saat user mengeklik refill energi. Gunakan koma sebagai pemisah.
          </p>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold text-[13px] p-2.5 px-6 rounded-lg hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50 transition-all cursor-pointer shadow-sm shadow-emerald-500/20"
          >
            {saving ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Simpan Konfigurasi
          </button>
        </div>
      </form>
    </div>
  )
}
