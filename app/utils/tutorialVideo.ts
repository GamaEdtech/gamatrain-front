import type { TutorialVideoStatus } from '@/types'

export const VIDEO_STATUS_TITLES: Record<TutorialVideoStatus, string> = {
  Pending: 'Waiting for review',
  Approved: 'Approved, waiting for YouTube',
  Uploading: 'Uploading to YouTube',
  Published: 'On YouTube',
  Rejected: 'Rejected',
  Failed: 'Upload failed',
}

export const videoStatusColor = (status: TutorialVideoStatus) => {
  if (status === 'Published') return 'success'
  if (status === 'Rejected' || status === 'Failed') return 'error'
  if (status === 'Approved' || status === 'Uploading') return 'info'
  return 'warning'
}

/** 207 -> "3:27" */
export const formatVideoDuration = (seconds: number) => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

// YouTube's limits, as the backend checks them.
export const VIDEO_TITLE_LENGTH = 100
export const VIDEO_DESCRIPTION_LENGTH = 5000
export const VIDEO_TAGS_LENGTH = 500

/** YouTube counts a tag with a space as quoted (two more characters) and a comma between tags. */
export const videoTagsSize = (tags: string[]) =>
  tags.reduce((sum, tag) => sum + tag.length + (tag.includes(' ') ? 2 : 0), 0) + Math.max(tags.length - 1, 0)

export const hasAngleBrackets = (text: string | null | undefined) => /[<>]/.test(text ?? '')

/** YouTube's video categories (the ones a lesson can fit). */
export const VIDEO_CATEGORIES = [
  { title: 'Education', value: '27' },
  { title: 'Science & Technology', value: '28' },
  { title: 'Howto & Style', value: '26' },
  { title: 'People & Blogs', value: '22' },
  { title: 'Entertainment', value: '24' },
]
