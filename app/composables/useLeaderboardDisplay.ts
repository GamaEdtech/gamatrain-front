/** Display helpers shared by the leaderboard page, the dashboard cards and the badge shelf. */
const animalEmoji: Record<string, string> = {
  panda: '🐼', fox: '🦊', owl: '🦉', tiger: '🐯', koala: '🐨', octopus: '🐙',
  dolphin: '🐬', unicorn: '🦄', penguin: '🐧', lion: '🦁', rabbit: '🐰', turtle: '🐢',
}

const groupEmoji: Record<string, string> = {
  Comet: '☄️', Nova: '🌟', Orbit: '🪐', Nebula: '🌌', Quasar: '💫', Pulsar: '✨',
  Galaxy: '🌠', Meteor: '🌠', Aurora: '🌈', Zenith: '🌞', Eclipse: '🌘', Photon: '💡',
}

const familyEmoji: Record<string, string> = {
  'school-guide': '🏫',
  'exam-geek': '🎓',
  'forum-helper': '💬',
  'content-creator': '✍️',
  'quiz-master': '🧠',
  'top-scorer': '🥇',
}

const tiers = [
  { name: 'Bronze', color: '#C9824A' },
  { name: 'Silver', color: '#8C99AA' },
  { name: 'Gold', color: '#E5A000' },
]

/**
 * The backend writes dates as UTC "MM/dd/yyyy HH:mm:ss" (DateOnly: "MM/dd/yyyy"), not ISO; `new Date()` would read them as
 * local time (or not at all once a "T" is appended). ISO strings still work.
 */
export const parseApiDate = (value?: string | null): Date | null => {
  if (!value) return null
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}):(\d{2}))?$/.exec(value)
  if (m) return new Date(Date.UTC(+m[3]!, +m[1]! - 1, +m[2]!, +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)))
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** The ISO week number of a date (the Thursday of its week decides the year). */
export const isoWeek = (date: Date) => {
  const thursday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 3 - ((date.getUTCDay() + 6) % 7)))
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1))
  return Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

export const useLeaderboardDisplay = () => {
  const animal = (name?: string | null) => (name && animalEmoji[name]) || '🙂'
  const group = (name?: string | null) => (name && groupEmoji[name]) || '🏁'
  const family = (code?: string | null) => (code && familyEmoji[code]) || '🏅'
  /** The family of a badge code such as `exam-geek-2` or `top-scorer-1`. */
  const familyOf = (code: string) => code.replace(/-\d+$/, '')
  const tier = (n: number) => tiers[Math.min(Math.max(n, 1), 3) - 1]!

  /** "2d 14h" / "5h 20m" / "12m" left until `endsAt`. */
  const timeLeft = (endsAt?: string | null, now = Date.now()) => {
    const end = parseApiDate(endsAt)
    if (!end) return ''
    const ms = end.getTime() - now
    if (ms <= 0) return 'ending now'
    const m = Math.floor(ms / 60000)
    const d = Math.floor(m / 1440)
    const h = Math.floor((m % 1440) / 60)
    if (d > 0) return `${d}d ${h}h`
    if (h > 0) return `${h}h ${m % 60}m`
    return `${m}m`
  }

  const xp = (n?: number | null) => `${(n ?? 0).toLocaleString('en-US')} XP`

  /** A group of one has no badge zone yet (size 0): it opens once someone else joins. */
  const zone = (size: number) => (size > 0 ? `top ${size} earn${size === 1 ? 's' : ''} a badge` : 'badges open when more join')

  return { animal, group, family, familyOf, tier, timeLeft, xp, zone }
}
