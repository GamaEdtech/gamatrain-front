// Which tutorial videos this browser has started, for the ✓ in a series' list of parts. Kept in localStorage only (no
// account needed) and read after mount, so the server render and the first client render match.
const STORAGE_KEY = 'gama-watched-videos'
const MAX_KEPT = 500

const watched = ref<Set<string>>(new Set())
let loaded = false

const load = () => {
  if (loaded || !import.meta.client) return
  loaded = true
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown
    if (Array.isArray(stored)) watched.value = new Set(stored.filter((id): id is string => typeof id === 'string'))
  }
  catch {
    // A broken entry is just forgotten.
  }
}

export const useWatchedVideos = () => {
  onMounted(load)

  const markWatched = (youtubeId: string) => {
    load()
    if (watched.value.has(youtubeId)) return
    const next = new Set(watched.value)
    next.add(youtubeId)
    watched.value = next
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next].slice(-MAX_KEPT)))
    }
    catch {
      // Storage full or blocked: the ✓ just isn't kept.
    }
  }

  return { watched: readonly(watched), markWatched }
}
