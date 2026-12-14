import type { BoardDTO } from '@/types'

// The board and grade picked in the home finder, shared with the category cards under the hero.
export const useHomeExplorer = () => {
  const selectedBoard = useState<BoardDTO | null>('home-board', () => null)
  const selectedGrade = useState<number | null>('home-grade', () => null)

  const nuxtApp = useNuxtApp()
  const searchHref = useSearchHref()
  const queryOf = (type: string, title?: string) => ({
    type,
    section: selectedBoard.value?.code,
    base: selectedGrade.value ?? undefined,
    title: title || undefined,
  })

  // The search list of a type for the picked board and grade (/search/past-papers/cambridge/igcse): a link's address...
  const searchLink = (type: string, title?: string) => searchHref(queryOf(type, title))
  // ... and, to go there at once, the address looked up first.
  const searchUrl = (type: string, title?: string) => searchUrlOf(queryOf(type, title), nuxtApp)

  return { selectedBoard, selectedGrade, searchLink, searchUrl }
}
