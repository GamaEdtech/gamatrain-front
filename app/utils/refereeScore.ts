/**
 * A past paper's referee score as admins set it: stored 0 to 5, always shown as a letter so the list, the filter and the
 * review dialog read the same.
 */
export const REFEREE_SCORES = [
  { title: 'None', value: 0 },
  { title: 'D', value: 1 },
  { title: 'C', value: 2 },
  { title: 'B', value: 3 },
  { title: 'A', value: 4 },
  { title: 'A+', value: 5 },
]

/** The letter for a stored score; '-' when it has none or is out of range. */
export function refereeScoreLabel(value: number | string | null | undefined): string {
  const score = Number(value)
  return REFEREE_SCORES.find(t => t.value !== 0 && t.value === score)?.title ?? '-'
}
