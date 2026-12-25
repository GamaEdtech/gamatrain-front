// The daily practice game (backend api/v1/practice). See the backend's docs/business/practice-game.md.

export interface PracticeTodayDTO {
  seconds: number
  goalSeconds: number
  goalMet: boolean
  answered: number
  correct: number
  xp: number
}

/** `day` is the API's MM/dd/yyyy. */
export interface PracticeWeekDayDTO { day: string, goalMet: boolean, seconds: number }

export interface PracticeBadgeDTO { code: string, name: string, description: string, earned: boolean }

export interface PracticeSelectionDTO {
  boardId: number | null
  boardTitle: string | null
  qualificationId: number | null
  qualificationTitle: string | null
  syllabusId: number | null
  syllabusTitle: string | null
}

export interface PracticeProfileDTO {
  xp: number
  level: number
  levelXp: number
  nextLevelXp: number
  streak: number
  longestStreak: number
  freezes: number
  today: PracticeTodayDTO
  week: PracticeWeekDayDTO[]
  answered: number
  correct: number
  rounds: number
  badges: PracticeBadgeDTO[]
  theme: string
  goalMinutes: number
  reminders: boolean
  hasEmail: boolean
  timeZone: string | null
  selection: PracticeSelectionDTO | null
}

export interface PracticeCatalogItemDTO { id: number, title: string | null, questions: number, picture: string | null }

export interface PracticeOptionDTO { number: number, text: string | null, image: string | null }

export interface PracticeQuestionDTO {
  id: number
  title: string | null
  text: string | null
  image: string | null
  options: PracticeOptionDTO[]
  isBoss: boolean
  isReview: boolean
  syllabusTitle: string | null
  /** The question told as a mission; null plays it as answer blocks (or a boss card). */
  scenario: PracticeScenarioDTO | null
}

/** A scenario in the admin review list, with its question. */
export interface PracticeScenarioAdminDTO {
  questionId: number
  questionText: string | null
  options: (string | null)[]
  syllabusTitle: string | null
  status: 'Review' | 'Confirmed' | 'Rejected' | string
  mission: string
  target: string
  item: string
  success: string | null
  /** A reviewer's rewrite comment: the scenario still plays until it is rewritten. */
  feedback: string | null
  feedbackPriority: PracticeScenarioPriority | null
  feedbackDate: string | null
  creationDate: string
}

export type PracticeScenarioPriority = 'Low' | 'Normal' | 'High'

export interface PracticeScenarioFeedbackBody { comment: string | null, priority: PracticeScenarioPriority }

export interface PracticeScenarioListDTO { items: PracticeScenarioAdminDTO[], total: number }

/** A question that could get a scenario: never its answer. */
export interface PracticeScenarioCandidateDTO {
  questionId: number
  text: string | null
  options: (string | null)[]
  syllabusTitle: string | null
}

export interface PracticeScenarioSaveBody {
  mission: string
  target: string
  item: string
  success: string | null
  confirm: boolean
}

/** A mission: the robot carries one of four items (the options) to a target. Codes match practiceMission.ts. */
export interface PracticeScenarioDTO {
  mission: string
  target: string
  item: string
  success: string | null
}

export interface PracticeRoundDTO { roundId: number, questions: PracticeQuestionDTO[] }

export interface PracticeAnswerResultDTO {
  isCorrect: boolean
  /** Already answered in this round: the first answer again, its XP counted then. */
  repeated: boolean
  correctChoice: number
  explanation: string | null
  explanationImage: string | null
  xp: number
  bonusXp: number
  combo: number
  totalXp: number
  level: number
  leveledUp: boolean
  today: PracticeTodayDTO
  goalJustMet: boolean
  streak: number
  freezeEarned: boolean
  freezesUsed: number
}

export interface PracticeRoundSummaryDTO {
  questions: number
  answered: number
  correct: number
  xp: number
  bestCombo: number
  perfect: boolean
  perfectBonus: number
  totalXp: number
  level: number
  newBadges: PracticeBadgeDTO[]
}

export interface PracticeThemeDTO {
  code: string
  name: string
  kind: 'free' | 'level' | 'streak' | 'premium'
  requiredLevel: number | null
  requiredStreak: number | null
  price: number
  unlocked: boolean
  owned: boolean
  includedInPlan: boolean
  equipped: boolean
}

export interface PracticeLeaderboardEntryDTO { rank: number, name: string, xp: number, isMe: boolean }

export interface PracticeLeaderboardDTO { weekStart: string, entries: PracticeLeaderboardEntryDTO[], myRank: number | null, myXp: number }

export interface PracticeReminderStatusDTO { enabledOnServer: boolean, paused: boolean }

export interface PracticeReminderEmailDTO { kind: string | null, subject: string, html: string }

export interface PracticeStatsDTO {
  days: number
  totals: {
    players: number
    newPlayers: number
    activeToday: number
    active7Days: number
    active30Days: number
    rounds: number
    answers: number
    accuracy: number
    goalRate: number
    minutesPerDay: number
    remindersOn: number
    remindersSent: number
    reminderReturnRate: number
    themePurchases: number
  }
  daily: { day: string, active: number, newPlayers: number, answers: number, correct: number, goalMet: number, minutes: number, reminders: number }[]
  streaks: { label: string, players: number }[]
  retention: { cohort1Day: number, day1: number, cohort7Day: number, day7: number }
  themes: { code: string, name: string, purchases: number, equipped: number }[]
  subjects: { syllabusId: number, title: string | null, answers: number, players: number, accuracy: number }[]
  hardestQuestions: { questionId: number, code: string | null, syllabusTitle: string | null, text: string | null, answers: number, accuracy: number }[]
  reminders: PracticeReminderStatusDTO
}
