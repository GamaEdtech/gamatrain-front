// Game sound for the quiz games: retro effects and a looping tune per level theme, all synthesized with the
// Web Audio API, so there are no sound files to download. Browsers only allow audio after a click/tap, so call
// `unlock()` from one (e.g. the Start button).

export type SoundEffect = 'jump' | 'coin' | 'wrong' | 'plank' | 'complete' | 'boss' | 'gameover' | 'whoosh' | 'zap' | 'explode' | 'combo' | 'pop' | 'go' | 'land'

/** A level's musical feel: scale (semitones above the root), tempo, voice and an optional extra texture. */
export interface MusicTheme {
  root: number // MIDI note
  scale: number[]
  bpm: number
  wave: OscillatorType
  pattern: number[] // scale steps, -1 = rest
  bass: number[] // scale steps for the bass, one per beat
  texture?: 'bubbles' | 'sparkle'
}

export const MUSIC_THEMES: Record<string, MusicTheme> = {
  // Bouncy and bright.
  numbers: { root: 60, scale: [0, 2, 4, 5, 7, 9, 11, 12], bpm: 140, wave: 'square', pattern: [0, 2, 4, 2, 5, 4, 2, -1, 4, 5, 7, 5, 4, 2, 0, -1], bass: [0, 0, 3, 4] },
  // Calm, steady pieces.
  fractions: { root: 55, scale: [0, 2, 4, 7, 9, 12, 14], bpm: 116, wave: 'triangle', pattern: [0, 2, 3, 2, 4, 3, 2, 1, 0, 2, 3, 4, 5, 4, 3, -1], bass: [0, 3, 4, 3] },
  // Spacey minor pentatonic with sparkles.
  science: { root: 57, scale: [0, 3, 5, 7, 10, 12, 15], bpm: 100, wave: 'sine', pattern: [0, -1, 2, 3, 4, -1, 3, 2, 5, -1, 4, 3, 2, -1, 1, -1], bass: [0, 0, 2, 3], texture: 'sparkle' },
  // Dorian with bubbling sounds, like a lab.
  chemistry: { root: 62, scale: [0, 2, 3, 5, 7, 9, 10, 12], bpm: 110, wave: 'square', pattern: [0, 2, 4, -1, 3, 5, 4, 2, 0, -1, 4, 6, 5, 4, 2, -1], bass: [0, 0, 3, 4], texture: 'bubbles' },
}

const midiToHz = (note: number) => 440 * 2 ** ((note - 69) / 12)

export class GameAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicTimer: ReturnType<typeof setInterval> | null = null
  private step = 0
  private nextTime = 0
  muted = false

  /** Must run inside a user gesture. Safe to call more than once. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx)
        return
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.6
      this.master.connect(this.ctx.destination)
    }
    void this.ctx.resume()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.master && this.ctx)
      this.master.gain.setTargetAtTime(muted ? 0 : 0.6, this.ctx.currentTime, 0.02)
  }

  private noiseBuffer: AudioBuffer | null = null

  /** A burst of filtered noise, its filter sweeping from `from` to `to` Hz: whooshes, thuds, explosions. */
  private noise(start: number, length: number, volume: number, from: number, to: number) {
    if (!this.ctx || !this.master)
      return
    if (!this.noiseBuffer) {
      // One second of white noise, made once and reused.
      this.noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate)
      const data = this.noiseBuffer.getChannelData(0)
      for (let i = 0; i < data.length; i++)
        data[i] = Math.random() * 2 - 1
    }
    const source = this.ctx.createBufferSource()
    source.buffer = this.noiseBuffer
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + length)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    source.connect(filter).connect(gain).connect(this.master)
    source.start(start)
    source.stop(start + length + 0.02)
  }

  /** One note with a quick attack and decay. */
  private tone(freq: number, start: number, length: number, wave: OscillatorType, volume: number, slideTo?: number) {
    if (!this.ctx || !this.master)
      return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(freq, start)
    if (slideTo)
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + length)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(gain).connect(this.master)
    osc.start(start)
    osc.stop(start + length + 0.02)
  }

  play(effect: SoundEffect) {
    if (!this.ctx || this.muted)
      return
    const t = this.ctx.currentTime
    switch (effect) {
      case 'jump':
        this.tone(300, t, 0.18, 'square', 0.12, 700)
        break
      case 'coin':
        this.tone(988, t, 0.08, 'square', 0.12)
        this.tone(1319, t + 0.08, 0.25, 'square', 0.12)
        break
      case 'wrong':
        this.tone(220, t, 0.35, 'sawtooth', 0.12, 110)
        break
      case 'plank':
        this.tone(440 + Math.random() * 200, t, 0.06, 'triangle', 0.15)
        break
      case 'boss':
        this.tone(147, t, 0.25, 'sawtooth', 0.1)
        this.tone(220, t + 0.2, 0.4, 'sawtooth', 0.1)
        break
      case 'complete':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.12, 0.3, 'square', 0.12))
        this.tone(1047, t + 0.5, 0.6, 'triangle', 0.12)
        break
      case 'gameover':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, t + i * 0.18, 0.3, 'triangle', 0.14))
        break
      case 'whoosh':
        this.noise(t, 0.35, 0.08, 400, 2400)
        break
      case 'zap':
        this.tone(1800, t, 0.25, 'sawtooth', 0.08, 120)
        this.tone(900, t + 0.03, 0.22, 'square', 0.05, 80)
        break
      case 'explode':
        this.noise(t, 0.7, 0.22, 1200, 80)
        this.tone(110, t, 0.5, 'triangle', 0.15, 40)
        break
      case 'combo':
        [659, 784, 988, 1319].forEach((f, i) => this.tone(f, t + i * 0.06, 0.16, 'square', 0.08))
        break
      case 'pop':
        this.tone(520, t, 0.07, 'sine', 0.1, 900)
        break
      case 'go':
        this.tone(523, t, 0.12, 'square', 0.1)
        this.tone(784, t + 0.14, 0.12, 'square', 0.1)
        this.tone(1047, t + 0.28, 0.3, 'square', 0.12)
        break
      case 'land':
        this.noise(t, 0.08, 0.06, 300, 120)
        break
    }
  }

  /** Loops the level's tune, scheduled a little ahead so it stays in time. */
  startMusic(theme: MusicTheme) {
    this.stopMusic()
    if (!this.ctx)
      return
    const ctx = this.ctx
    const sixteenth = 60 / theme.bpm / 2
    this.step = 0
    this.nextTime = ctx.currentTime + 0.1
    this.musicTimer = setInterval(() => {
      while (this.nextTime < ctx.currentTime + 0.25) {
        const s = this.step % theme.pattern.length
        const degree = theme.pattern[s]!
        if (degree >= 0)
          this.tone(midiToHz(theme.root + theme.scale[degree % theme.scale.length]!), this.nextTime, sixteenth * 0.9, theme.wave, 0.035)
        if (s % 4 === 0) {
          const bass = theme.bass[(s / 4) % theme.bass.length]!
          this.tone(midiToHz(theme.root - 24 + theme.scale[bass]!), this.nextTime, sixteenth * 3.5, 'triangle', 0.06)
        }
        if (theme.texture === 'bubbles' && Math.random() < 0.18)
          this.tone(600 + Math.random() * 500, this.nextTime, 0.07, 'sine', 0.03, 1400 + Math.random() * 600)
        if (theme.texture === 'sparkle' && s % 8 === 6)
          this.tone(midiToHz(theme.root + 24 + theme.scale[(s * 3) % theme.scale.length]!), this.nextTime, 0.4, 'sine', 0.02)
        this.nextTime += sixteenth
        this.step++
      }
    }, 50)
  }

  stopMusic() {
    if (this.musicTimer)
      clearInterval(this.musicTimer)
    this.musicTimer = null
  }

  dispose() {
    this.stopMusic()
    void this.ctx?.close()
    this.ctx = null
    this.master = null
  }
}
