// Sound Synthesis using Web Audio API
export class GameAudio {
  private static ctx: AudioContext | null = null
  public static enabled: boolean = true

  private static getContext() {
    if (!this.ctx && typeof window !== "undefined") {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
    return this.ctx
  }

  public static playClick() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(600, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.08)
      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.08)
    } catch (e) {}
  }

  public static playJump() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(180, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.12)
      gain.gain.setValueAtTime(0.06, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.12)
    } catch (e) {}
  }

  public static playFlap() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "triangle"
      osc.frequency.setValueAtTime(300, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(450, ctx.currentTime + 0.09)
      gain.gain.setValueAtTime(0.05, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.09)
    } catch (e) {}
  }

  public static playWin() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const now = ctx.currentTime
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain()
        osc.frequency.setValueAtTime(freq, start)
        gain.gain.setValueAtTime(0.08, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
        osc.connect(gain); gain.connect(ctx.destination)
        osc.start(start); osc.stop(start + duration)
      }
      playTone(523, now, 0.1)
      playTone(659, now + 0.1, 0.1)
      playTone(784, now + 0.2, 0.2)
    } catch (e) {}
  }

  public static playExplode() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
      const src = ctx.createBufferSource(); const gain = ctx.createGain()
      src.buffer = buf
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)
      src.connect(gain); gain.connect(ctx.destination)
      src.start()
    } catch (e) {}
  }

  public static playTick() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "square"
      osc.frequency.setValueAtTime(800, ctx.currentTime)
      gain.gain.setValueAtTime(0.04, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.04)
    } catch (e) {}
  }

  public static playLaser() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "sawtooth"
      osc.frequency.setValueAtTime(1200, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1)
      gain.gain.setValueAtTime(0.05, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.1)
    } catch (e) {}
  }

  public static playPowerUp() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(400, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.15)
      gain.gain.setValueAtTime(0.07, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.15)
    } catch (e) {}
  }

  public static playCardFlip() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(350, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.06)
      gain.gain.setValueAtTime(0.05, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.06)
    } catch (e) {}
  }

  public static playMatch() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const now = ctx.currentTime
      const playTone = (freq: number, start: number) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain()
        osc.type = "sine"
        osc.frequency.setValueAtTime(freq, start)
        gain.gain.setValueAtTime(0.07, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12)
        osc.connect(gain); gain.connect(ctx.destination)
        osc.start(start); osc.stop(start + 0.12)
      }
      playTone(660, now)
      playTone(880, now + 0.1)
    } catch (e) {}
  }

  public static playChipStack() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext(); if (!ctx) return
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = "triangle"
      osc.frequency.setValueAtTime(200, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.08)
      gain.gain.setValueAtTime(0.06, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
      osc.connect(gain); gain.connect(ctx.destination)
      osc.start(); osc.stop(ctx.currentTime + 0.08)
    } catch (e) {}
  }
}
