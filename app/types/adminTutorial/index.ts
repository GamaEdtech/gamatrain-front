/** A tutorial's status in the backend: only Confirmed tutorials are on the website. */
export type TutorialStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'NeedsChanges' | 'Deactivated'

export interface AdminTutorialTopicDTO {
  id: number
  title: string | null
}

/** A tutorial in the admin list (the backend's copy). The type ids are gama-api's (search/types). */
export interface AdminTutorialDTO {
  id: number
  title: string
  status: TutorialStatus
  boardId: number | null
  boardTitle: string | null
  gradeId: number | null
  gradeTitle: string | null
  courseId: number | null
  subjectId: number | null
  subjectTitle: string | null
  topics: AdminTutorialTopicDTO[]
  keywords: string[]
  ownerUserId: number | null
  ownerName: string | null
  viewCount: number
  creationDate: string
  lastModifyDate: string | null
}

/** One tutorial for the edit form: its HTML (images on the backend's storage) and description. */
export interface AdminTutorialDetailDTO extends AdminTutorialDTO {
  content: string | null
  description: string | null
}

export interface AdminTutorialEditDTO {
  title: string
  content: string
  description?: string | null
  boardId: number | null
  gradeId?: number | null
  courseId?: number | null
  subjectId: number | null
  topicIds: number[]
  keywords?: string[] | null
  status?: TutorialStatus | null
}

export interface GetAdminTutorialParams {
  page: number
  pageSize: number
  status?: TutorialStatus | null
  boardId?: number | null
  gradeId?: number | null
  subjectId?: number | null
  title?: string
}

export interface AdminTutorialKeywordsDTO {
  keywords: string[]
  clusters: string[]
}

/** A gama-api type item from search/types (board, grade, subject or topic). */
export interface TypeItemDTO {
  id: string
  title: string
  season?: boolean
}

export type TopicMatchStatus = 'Pending' | 'Approved' | 'Rejected'

export interface TopicPathItemDTO {
  id: number
  title: string | null
}

export interface TopicPathDTO {
  board: TopicPathItemDTO | null
  grade: TopicPathItemDTO | null
  subject: TopicPathItemDTO | null
  topic: TopicPathItemDTO | null
  /** The topic's first published tutorial (GAMA side only). */
  tutorial: TopicPathItemDTO | null
}

/** A suggested match between a GAMA topic and another board's topic. */
export interface TopicMatchDTO {
  id: number
  confidence: number
  reasoning: string | null
  aiModel: string | null
  status: TopicMatchStatus
  /** Exact: lists bring in each other's content; Partial: only "related" on a page. */
  kind?: 'Exact' | 'Partial' | null
  reviewedBy: string | null
  creationDate: string
  gama: TopicPathDTO
  external: TopicPathDTO
}

export interface GetTopicMatchParams {
  page: number
  pageSize: number
  topicId?: number | null
  /** A subject on either side. */
  subjectId?: number | null
  status?: TopicMatchStatus | null
}

export interface TopicMatchSuggestDTO {
  added: number
  items: TopicMatchDTO[]
  errors: string[]
}

/** A tutorial video's way to YouTube: the bot's upload waits (Pending) for an admin; Approved ones are uploaded by a job. */
export type TutorialVideoStatus = 'Pending' | 'Approved' | 'Uploading' | 'Published' | 'Rejected' | 'Failed'

/** Who can watch it on YouTube; only Public and Unlisted videos are shown on the tutorial page. */
export type VideoPrivacy = 'Public' | 'Unlisted' | 'Private'

export interface AdminTutorialVideoDTO {
  id: number
  tutorialId: number
  tutorialTitle: string | null
  tutorialUrl: string | null
  tutorialStatus: TutorialStatus | null
  status: TutorialVideoStatus
  title: string
  description: string | null
  tags: string[]
  categoryId: string
  privacy: VideoPrivacy
  madeForKids: boolean
  language: string
  durationSeconds: number
  /** Its place in a series (a long tutorial as several short videos); null for a single video. */
  part?: AdminTutorialVideoPartDTO | null
  fileSize: number | null
  reviewNote: string | null
  youTubeVideoId: string | null
  youTubeUrl: string | null
  publishError: string | null
  /** Why YouTube refused the cover (e.g. a channel that is not verified); the video stays published. */
  thumbnailError: string | null
  /** Whether the video is in its subject's YouTube playlist (absent before the backend has playlists). */
  inPlaylist?: boolean
  /** Why it is not in its playlist yet; the backend tries again a day later. */
  playlistError?: string | null
  creationDate: string
  reviewDate: string | null
  publishDate: string | null
  /** A short signed link to watch the stored file (one video only, until it is on YouTube). */
  previewUrl: string | null
  /** A short signed link to the cover (the YouTube thumbnail). */
  thumbnailUrl: string | null
}

export interface AdminTutorialVideoPartDTO {
  number: number
  count: number
  title: string | null
  /** The heading of the tutorial's section the part ends with; the page shows the video after it. */
  afterHeading: string | null
  /** The series' YouTube playlist, once its first part is published. */
  playlistUrl: string | null
  inPlaylist: boolean
}

/** The YouTube fields the admin reviews; what is sent to YouTube on approval (or on save, once published). */
export type AdminTutorialVideoEditDTO = {
  title: string
  description: string
  tags: string[]
  categoryId: string
  privacy: VideoPrivacy
  madeForKids: boolean
  language: string
}

export interface GetAdminTutorialVideoParams {
  page: number
  pageSize: number
  status?: TutorialVideoStatus | null
  tutorialId?: number | null
}
