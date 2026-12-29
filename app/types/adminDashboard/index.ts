/** Backend keys of the admin "needs attention" queues (AdminDashboardService). */
export type AttentionKey
  = | 'ContactUs'
    | 'SchoolImages'
    | 'SchoolContributions'
    | 'SchoolIssues'
    | 'SchoolImageRemovals'
    | 'SchoolComments'
    | 'Posts'
    | 'PostComments'
    | 'Payouts'
    | 'Reports'
    | 'PastPapers'
    | 'Exams'
    | 'ExamQuestions'
    | 'Tutorials'

export interface AttentionItemDTO {
  key: AttentionKey
  count: number
  newLast7Days: number
  oldestDate: string | null
}

export interface AdminDashboardSummaryDTO {
  items: AttentionItemDTO[]
  generatedDate: string
}

export type PaymentKindName = 'PointsTopUp' | 'NewSubscription' | 'Renewal' | 'PlanSwitch'

export interface AdminDashboardOverviewDTO {
  from: string
  toExclusive: string
  signUps: number
  teacherSignUps: number
  studentSignUps: number
  revenue: { kind: PaymentKindName | null, count: number, amountUsd: number }[]
  revenueUsd: number
  // Given back, on the day they were paid; not in the revenue. Absent from a backend without refunds.
  refundedUsd?: number
  refundedPayments?: number
  paymentsWithoutUsd: number
  activeSubscriptions: number
  cancellingSubscriptions: number
  newSubscriptions: number
  expiredSubscriptions: number
  examAttempts: number
  examsFinished: number
  examParticipants: number
  topExams: { examId: number, title: string | null, attempts: number, finished: number, participants: number }[]
  daily: {
    date: string
    signUps: number
    paidPayments: number
    revenueUsd: number
    refundedUsd?: number
    refundedPayments?: number
    inviteJoins: number
    invitedSignUps: number
    examAttempts: number
    examsFinished: number
  }[]
}

export interface AdminReferralTeacherDTO {
  userId: number
  name: string | null
  joinedDate: string | null
  percent: number | null
  invited: number
  paying: number
  earnedUsd: number
  lastInvitedDate: string | null
}

export interface AdminInvitedSignUpDTO {
  userId: number
  name: string | null
  signedUpDate: string | null
  inviterUserId: number
  inviterName: string | null
  payments: number
  earnedUsd: number
  sharedNetwork: boolean
}

export interface AdminReferralReportDTO {
  offersCreated: number
  offersEmailed: number
  teachersJoined: number
  invitedSignUps: number
  payingInvitees: number
  earnedUsd: number
  sharedNetworkSignUps: number
  topTeachers: AdminReferralTeacherDTO[]
  recentSignUps: AdminInvitedSignUpDTO[]
}

/** Whole days, inclusive, as YYYY-MM-DD. */
export interface DashboardRange {
  startDate: string
  endDate: string
}

/** The purchase funnel report (backend docs/business/purchase-funnel.md). The steps count people, not tries. */
export interface FunnelCountsDTO {
  checkouts: number
  people: number
  triedCard: number
  paid: number
  /** Tried a card and never managed to pay in the range. */
  couldNotPay: number
  revenueUsd: number
}

export interface FunnelGroupDTO {
  /** null: not recorded (checkouts from before the report existed). */
  key: string | null
  title: string | null
  counts: FunnelCountsDTO
  topDeclineCode: string | null
  /** Renewals and plan switches included. Countries only, and null while another filter is on. */
  totalRevenueUsd: number | null
}

export interface FunnelContentDTO {
  contentType: 'Paper' | 'Exam' | 'Tutorial' | 'Post'
  contentId: number
  title: string | null
  board: string | null
  counts: FunnelCountsDTO
}

export interface DeclineReasonDTO {
  code: string
  people: number
  countries: { country: string | null, people: number }[]
}

export interface PurchaseFunnelDTO {
  from: string
  toExclusive: string
  totals: FunnelCountsDTO
  previous: FunnelCountsDTO
  notChecked: number
  countries: FunnelGroupDTO[]
  devices: FunnelGroupDTO[]
  platforms: FunnelGroupDTO[]
  channels: FunnelGroupDTO[]
  campaigns: FunnelGroupDTO[]
  plans: FunnelGroupDTO[]
  boards: FunnelGroupDTO[]
  content: FunnelContentDTO[]
  declineReasons: DeclineReasonDTO[]
  daily: { date: string, people: number, paid: number }[]
}

export interface PurchaseFunnelFilters {
  country: string | null
  device: string | null
  platform: string | null
  channel: string | null
  planId: number | null
}
