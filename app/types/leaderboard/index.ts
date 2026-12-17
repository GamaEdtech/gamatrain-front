/** Leaderboard + badges (backend `leaderboard/*`, `badges/*`). Points are XP: earned only, never spent. */
export type LeaderboardPeriod = 'Week' | 'All'
export type LeaderboardScope = 'Global' | 'School' | 'Country' | 'Grade'
export type LeaderboardSource = 'All' | 'Practice'

/** A person on a board: the @handle and photo of a public profile, otherwise an alias and an animal. Never a real name. */
export interface LeaderboardPersonDTO {
  rank: number
  name: string
  photo?: string | null
  animal?: string | null
  level: number
  xp: number
  isMe: boolean
  badges: string[]
}

export interface LeaderboardMyPlaceDTO {
  rank: number
  percentile?: number | null
  xp: number
  xpToNext?: number | null
  hidden: boolean
  neighbours: LeaderboardPersonDTO[]
}

export interface LeaderboardBoardDTO {
  weekStart: string
  endsAt: string
  total: number
  scopeAvailable: boolean
  entries: LeaderboardPersonDTO[]
  me?: LeaderboardMyPlaceDTO | null
}

export interface LeaderboardWeekResultDTO {
  weekStart: string
  groupName?: string | null
  rank?: number | null
  members: number
  topZone: boolean
  xp: number
}

export interface LeaderboardGroupDTO {
  joined: boolean
  name?: string | null
  weekStart: string
  endsAt: string
  members: number
  capacity: number
  zoneSize: number
  entries: LeaderboardPersonDTO[]
  myRank?: number | null
  myXp: number
  xpToNext?: number | null
  inZone: boolean
  lastWeek?: LeaderboardWeekResultDTO | null
}

export interface LeaderboardSchoolDTO {
  rank?: number | null
  id: number
  name?: string | null
  cityName?: string | null
  activeMembers: number
  averageXp: number
  isMine: boolean
}

export interface LeaderboardSchoolsDTO {
  weekStart: string
  minActiveMembers: number
  entries: LeaderboardSchoolDTO[]
  mine?: LeaderboardSchoolDTO | null
}

export interface LeaderboardGroupSummaryDTO {
  name: string
  rank: number
  members: number
  zoneSize: number
  inZone: boolean
  xpToNext?: number | null
}

export interface LeaderboardMeDTO {
  xp: number
  level: number
  levelTitle: string
  levelXp: number
  nextLevelXp: number
  weekXp: number
  endsAt: string
  group?: LeaderboardGroupSummaryDTO | null
  weekRank?: number | null
  percentile?: number | null
  bestWeekXp: number
  history: { weekStart: string, xp: number }[]
  hidden: boolean
  ranked: boolean
}

export type BadgeFamily = 'school-guide' | 'exam-geek' | 'forum-helper' | 'content-creator' | 'quiz-master' | 'top-scorer'

export interface BadgeDTO {
  code: string
  family: BadgeFamily | string
  name: string
  /** 1 bronze, 2 silver, 3 gold. */
  tier: number
  goal: number
  value: number
  unit: string
  earned: boolean
  earnedAt?: string | null
  isNew: boolean
}

export interface BadgesDTO {
  badges: BadgeDTO[]
  earned: number
  nextCode?: string | null
}
