/**
 * Board pickers show a long board's short name (BISE Barishal) in the field and on the option's first line, its full
 * name under it, so a phone shows every option whole. The boards list carries `shortTitle` (see useCurriculum); lists
 * that come from elsewhere (search/types, admin type lists) or are copied into `{ id, title }` find it by the board's id.
 */
type BoardOption = { id?: string | number, value?: string | number, title?: string, shortTitle?: string | null }

export const useBoardTitles = () => {
  const { data: boards, getData } = useBoard()

  onMounted(() => {
    if (!boards.value.length) void getData()
  })

  const boardShortTitle = (item: BoardOption) => {
    if (item.shortTitle) return item.shortTitle
    const id = String(item.id ?? item.value ?? '')
    return id ? boards.value.find(board => String(board.id) === id)?.shortTitle ?? null : null
  }

  /** For a v-select/v-autocomplete's `item-props`: the short name as the title, the full name under it. */
  const boardItemProps = (item: BoardOption) => {
    const shortTitle = boardShortTitle(item)
    return shortTitle ? { title: shortTitle, subtitle: item.title } : {}
  }

  /** For a v-autocomplete's `filter-keys`: typing part of the full name still finds the board. */
  const boardFilterKeys = ['title', 'props.subtitle']

  return { boardShortTitle, boardItemProps, boardFilterKeys }
}
