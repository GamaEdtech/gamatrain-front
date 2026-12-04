import type { FilterConfiguration, FilterItem, SearchConditionalFilter, SearchServiceId, SearchServiceOptions } from '@/types/search'
import {
  ALL_SEARCH_MONTHS,
  DEFAULT_SEARCH_SERVICE,
  getPaperOptionsPerRow,
  getPaperOptionTitle,
  PAPER_VARIANT_OPTIONS,
  SEARCH_BOARD_ICON_BY_TITLE,
  SEARCH_MONTHS_BY_LEVEL,
  SEARCH_SERVICE_OPTIONS,
} from '@/constants'

export const useSearchFilters = ({
  activeService,
}: SearchServiceOptions) => {
  const searchQuery = useSearchQuery()
  // The board's panel from the curriculum model, once the backend's switch says so; today's lists otherwise.
  const { filter: curriculumFilter } = useCurriculumPanel()
  // The board's own name for a filter ("Exam" for a level, "Paper version" for a variant), shown in place of the title.
  const curriculumLabel = (key: string) => curriculumFilter(key)?.label || undefined
  const curriculumOptions = (key: string) => curriculumFilter(key)?.options.map(t => ({ title: t.label, id: Number.isNaN(Number(t.value)) ? t.value : Number(t.value) })) ?? null

  const makeFilter = (overrides: Partial<FilterConfiguration> & Pick<FilterConfiguration, 'title' | 'queryKey'>): FilterConfiguration => ({
    selectedItem: null,
    disabled: false,
    hasSearch: true,
    refElement: null,
    api: null,
    idInParams: false,
    extraApiParams: {},
    dependencies: [],
    children: [],
    closable: true,
    boxed: true,
    ...overrides,
  })

  // A board's logo: its uploaded one (logoUrl, see boardLogoSrc), else the site's SVG picked by title, else the one the
  // boards list names.
  const withBoardIcons = async (boards: FilterItem[]): Promise<FilterItem[]> => boards.map(board => ({
    ...board,
    apiIcon: board.icon || null,
    icon: SEARCH_BOARD_ICON_BY_TITLE[board.title] || board.icon || null,
  }))

  return computed(() => {
    const service = activeService.value
    const filtersByService: Partial<Record<SearchServiceId, SearchConditionalFilter[]>> = {
      'paper': ['year', 'session', 'paper', 'variant'],
      'study-materials': ['material', 'topic'],
      'quizhub': ['topic', 'year', 'session', 'exam-type'],
      'tutorial': ['topic'],
    }
    const conditionalFilters = filtersByService[service] || []

    const index: Record<'board' | 'level' | 'subject' | 'service', number> & Partial<Record<SearchConditionalFilter, number>> = {
      board: 0,
      level: 1,
      subject: 2,
      service: 3,
    }
    conditionalFilters.forEach((name, offset) => {
      index[name] = offset + 4
    })

    const boardChildren = [index.level]
    if (index.paper !== undefined) boardChildren.push(index.paper)
    if (index.material !== undefined) boardChildren.push(index.material)
    const subjectChildren = index.topic === undefined ? [] : [index.topic]
    const serviceChildren = conditionalFilters.map((_, offset) => offset + 4)

    const result = [
      makeFilter({
        title: 'Board',
        api: '/api/v2/boards',
        listTransform: withBoardIcons,
        showItemIcon: true,
        iconSrc: item => boardLogoSrc(item),
        fallbackIcon: 'md:school_outlined',
        fallbackIconPadding: 4,
        queryKey: 'section',
        children: boardChildren,
      }),
      makeFilter({
        title: 'Level',
        label: curriculumLabel('level'),
        disabled: true,
        api: '/api/v2/search/types',
        extraApiParams: { type: 'base' },
        dependencies: [{ parent: index.board, targetKey: 'section_id', sourceKey: 'code' }],
        queryKey: 'base',
        children: [index.subject],
        childrenForGetStaticData: index.session === undefined ? [] : [index.session],
      }),
      makeFilter({
        title: 'Subject',
        label: curriculumLabel('subject'),
        disabled: true,
        api: '/api/v2/search/types',
        extraApiParams: { type: 'lesson' },
        dependencies: [{ parent: index.level, targetKey: 'base_id', sourceKey: 'id' }],
        queryKey: 'lesson',
        children: subjectChildren,
      }),
      makeFilter({
        title: 'Services',
        hasSearch: false,
        staticList: SEARCH_SERVICE_OPTIONS,
        queryKey: 'type',
        children: serviceChildren,
        closable: false,
        defaultValue: DEFAULT_SEARCH_SERVICE,
        showItemIcon: true,
        iconSrc: item => item.icon,
        fallbackIcon: 'md:category',
      }),
    ]

    const factories = {
      'topic': () => makeFilter({
        title: 'Topic',
        disabled: true,
        api: '/api/v2/search/types',
        extraApiParams: { type: 'topic' },
        dependencies: [{ parent: index.subject, targetKey: 'lesson_id', sourceKey: 'id' }],
        queryKey: 'topic',
        controlIcon: 'md:sell_outlined',
        controlIconPadded: true,
      }),
      'year': () => makeFilter({
        title: 'Year',
        label: curriculumLabel('year'),
        dependencies: [{ parent: index.service, targetKey: 'type', sourceKey: 'id' }],
        staticList: curriculumOptions('year') ?? Array.from({ length: 14 }, (_, index) => 2013 + index)
          .reverse()
          .map(year => ({ title: `${year}`, id: year })),
        queryKey: 'edu_year',
        controlIcon: 'md:calendar_today_outlined',
        controlIconPadded: true,
      }),
      'session': () => makeFilter({
        title: 'Session',
        label: curriculumLabel('series'),
        dependencies: [{ parent: index.service, targetKey: 'type', sourceKey: 'id' }],
        staticList: [],
        dependenciesForGetStaticData: [index.level],
        getStaticList: (id = searchQuery.value.base) => {
          const fromModel = curriculumOptions('series')
          if (fromModel?.length) return fromModel
          const levelId = id === 'reset' ? searchQuery.value.base : (id || searchQuery.value.base)
          const months = levelId ? SEARCH_MONTHS_BY_LEVEL[Number(levelId)] : undefined
          return months || ALL_SEARCH_MONTHS
        },
        queryKey: 'edu_month',
      }),
      'paper': () => curriculumOptions('paper')?.length
        ? makeFilter({
            title: curriculumFilter('paper')!.label,
            staticList: curriculumOptions('paper')!,
            queryKey: 'test_type',
            inlineOptions: true,
            inlineAllowClear: true,
          })
        : makeFilter({
            title: 'Paper',
            disabled: true,
            api: '/api/v2/search/types',
            extraApiParams: { type: 'test_type' },
            dependencies: [{ parent: index.board, targetKey: 'section_id', sourceKey: 'code' }],
            itemFilter: item => item.is_paper === true,
            queryKey: 'test_type',
            inlineOptions: true,
            inlineAllowClear: true,
            inlineItemsPerRow: filterState => getPaperOptionsPerRow(filterState[index.board]?.selectedItem?.code),
            itemTitle: getPaperOptionTitle,
          }),
      'variant': () => makeFilter({
        title: 'Variant',
        label: curriculumLabel('variant'),
        staticList: curriculumOptions('variant') ?? PAPER_VARIANT_OPTIONS,
        queryKey: 'variant',
        inlineOptions: true,
        inlineAllowClear: true,
      }),
      'material': () => makeFilter({
        title: 'Material Type',
        disabled: true,
        api: '/api/v2/search/types',
        extraApiParams: { type: 'test_type' },
        dependencies: [{ parent: index.board, targetKey: 'section_id', sourceKey: 'code' }],
        itemFilter: item => item.is_paper === false,
        queryKey: 'test_type',
      }),
      'exam-type': () => makeFilter({
        title: 'Exam Type',
        api: '/api/v2/search/types',
        extraApiParams: { type: 'exam_type' },
        queryKey: 'exam_type',
      }),
    }

    conditionalFilters.forEach(name => result.push(factories[name]()))
    return result
  })
}
