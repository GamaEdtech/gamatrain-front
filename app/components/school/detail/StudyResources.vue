<template>
  <!-- Only when a board has a tab with 5+ items (the backend leaves the rest out). -->
  <section
    v-if="boards.length"
    class="detail-section"
    aria-labelledby="study-resources-title"
  >
    <div>
      <h2
        id="study-resources-title"
        class="section-title"
      >
        Study resources for {{ schoolName }} students
      </h2>
      <p class="gtext-t5 text-grey600 mt-1 mb-0">
        Exams, lessons, study materials and past papers for the boards this school follows.
      </p>
    </div>

    <!-- Only with two or more boards. -->
    <v-chip-group
      v-if="boards.length > 1"
      v-model="activeCode"
      mandatory
      selected-class="study-board--active"
      aria-label="Board"
    >
      <v-chip
        v-for="board in boards"
        :key="board.code"
        :value="board.code"
        variant="outlined"
        color="grey300"
        class="study-board font-weight-semibold gtext-t5"
      >
        <template
          v-if="board.logo"
          #prepend
        >
          <img
            :src="board.logo"
            alt=""
            width="20"
            height="20"
            loading="lazy"
            class="mr-2"
          >
        </template>
        {{ board.title }}
      </v-chip>
    </v-chip-group>

    <!-- Every board's tabs and lists are in the HTML (v-show), so crawlers see all the links. -->
    <div
      v-for="board in boards"
      v-show="board.code === activeCode"
      :key="board.code"
    >
      <v-tabs
        :model-value="activeTabOf(board)"
        color="secondary"
        slider-color="primary"
        density="comfortable"
        show-arrows
        class="study-tabs"
        @update:model-value="value => (activeTab[board.code] = value as SchoolResourceType)"
      >
        <v-tab
          v-for="tab in board.tabs"
          :key="tab.type"
          :value="tab.type"
          class="text-none font-weight-semibold gtext-t5 study-tab"
        >
          {{ typeLabels[tab.type] }}
          <v-chip
            size="x-small"
            label
            variant="tonal"
            class="ml-2 font-weight-bold study-count"
          >
            {{ tab.total.toLocaleString('en-US') }}
          </v-chip>
        </v-tab>
      </v-tabs>

      <div
        v-for="tab in board.tabs"
        v-show="tab.type === activeTabOf(board)"
        :key="tab.type"
      >
        <v-list
          lines="two"
          density="comfortable"
          class="py-0"
        >
          <v-list-item
            v-for="(item, index) in tab.items"
            :key="item.id"
            :to="contentPath(itemType(tab.type), item.id, item.title_url)"
            :class="['px-1', { 'd-none d-sm-flex': index >= mobileItems }]"
            rounded="lg"
          >
            <template #prepend>
              <v-avatar
                color="softGold"
                rounded="lg"
                size="40"
                class="mr-1 study-icon"
              >
                <v-icon
                  color="primaryStrong"
                  size="22"
                >
                  {{ typeIcons[tab.type] }}
                </v-icon>
              </v-avatar>
            </template>
            <v-list-item-title class="font-weight-semibold gtext-t5 text-grey800 study-title">
              {{ item.title }}
            </v-list-item-title>
            <v-list-item-subtitle
              v-if="detailOf(tab.type, item)"
              class="gtext-t6"
            >
              {{ detailOf(tab.type, item) }}
            </v-list-item-subtitle>
            <template #append>
              <v-icon
                color="grey400"
                size="20"
              >
                md:chevron_right
              </v-icon>
            </template>
          </v-list-item>
        </v-list>

        <v-btn
          v-if="searchLinks[linkKey(board.code, tab.type)]"
          :to="searchLinks[linkKey(board.code, tab.type)]"
          variant="outlined"
          color="secondary"
          rounded="lg"
          append-icon="md:arrow_forward"
          class="text-none font-weight-bold gtext-t5 mt-3 see-all"
        >
          See all {{ board.title }} {{ typeLabels[tab.type].toLowerCase() }}
        </v-btn>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { SchoolResourceItem, SchoolResourceType } from '~/composables/useSchoolStudyResources'
import type { SlugContentType } from '~/utils/contentPath'
import type { SearchServiceId } from '~/types/search'

interface SchoolBoard {
  code?: number | string | null
  title?: string | null
  icon?: string | null
  logoUrl?: string | null
  isEnabled?: boolean
}

const props = defineProps<{
  schoolId: number | string
  schoolName: string
  schoolBoards: SchoolBoard[]
}>()

const typeLabels: Record<SchoolResourceType, string> = {
  'paper': 'Past papers',
  'study-materials': 'Study materials',
  'exam': 'Exams',
  'tutorial': 'Tutorials',
}

const typeIcons: Record<SchoolResourceType, string> = {
  'paper': 'md:description',
  'study-materials': 'md:menu_book',
  'exam': 'md:quiz',
  'tutorial': 'md:school',
}

// 5 items on wider screens, 4 on phones.
const mobileItems = 4

// A hidden board has no search page, and the backend lists enabled boards only: skip the request when there is none.
const hasEnabledBoard = computed(() => props.schoolBoards.some(board => board.isEnabled && board.code))
// Awaited, so the search links below are worked out from the real boards in the server's render (crawlers get the clean
// /search/... URLs, not the redirecting query ones).
const { data: resources } = await useSchoolStudyResources(() => props.schoolId, hasEnabledBoard)

// The backend's boards with the school's own titles and logos.
const boards = computed(() => (resources.value ?? []).flatMap((resource) => {
  const board = props.schoolBoards.find(item => String(item.code) === String(resource.code))
  return board && resource.tabs.length
    ? [{ code: resource.code, title: board.title ?? '', logo: boardLogoSrc(board), tabs: resource.tabs }]
    : []
}))

const activeCode = ref<number | undefined>()
watch(boards, (list) => {
  if (!list.some(board => board.code === activeCode.value)) activeCode.value = list[0]?.code
}, { immediate: true })
const activeTab = reactive<Record<number, SchoolResourceType | undefined>>({})
// A board opens on its first tab: the backend sends exams first.
const activeTabOf = (board: { code: number, tabs: { type: SchoolResourceType }[] }) => activeTab[board.code] ?? board.tabs[0]?.type

// Each tab's "See all" is its board's search list at its own URL (/search/past-papers/cambridge), resolved in the server's
// render. The search names the exam list `quizhub`: an unknown type would fall back to the past papers.
const searchTypes: Record<SchoolResourceType, SearchServiceId> = {
  'exam': 'quizhub',
  'tutorial': 'tutorial',
  'study-materials': 'study-materials',
  'paper': 'paper',
}
const linkKey = (code: number, type: SchoolResourceType) => `${code}:${type}`
const { links: searchLinks, ready: searchLinksReady } = useSearchLinks(() => Object.fromEntries(boards.value.flatMap(board =>
  board.tabs.map(tab => [linkKey(board.code, tab.type), { type: searchTypes[tab.type], section: board.code }]))))
await searchLinksReady

const itemType = (type: SchoolResourceType): SlugContentType => (type === 'exam' ? 'exam' : type === 'tutorial' ? 'tutorial' : 'paper')

// The second line: what it is, with its year (papers; their titles already name the session) or question count (exams).
const kindLabels: Record<SchoolResourceType, string> = {
  'paper': 'Past paper',
  'study-materials': 'Study material',
  'exam': 'Exam',
  'tutorial': 'Tutorial',
}
const detailOf = (type: SchoolResourceType, item: SchoolResourceItem) => {
  const year = Number(item.edu_year)
  const questions = Number(item.tests_num)
  const extra = type === 'exam'
    ? (questions > 0 ? `${questions} ${questions === 1 ? 'question' : 'questions'}` : '')
    : (type !== 'tutorial' && year > 0 ? String(year) : '')
  return extra ? `${kindLabels[type]} · ${extra}` : kindLabels[type]
}
</script>

<style scoped>
.study-board--active {
  background: rgb(var(--v-theme-secondary)) !important;
  border-color: rgb(var(--v-theme-secondary)) !important;
  color: rgb(var(--v-theme-on-secondary)) !important;
}

.study-tabs {
  border-bottom: 1px solid rgb(var(--v-theme-grey200));
}

@media (max-width: 599px) {
  .see-all {
    width: 100%;
  }

  /* Phones: titles wrap to two lines instead of being cut short. */
  .study-title {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    line-height: 1.35;
  }

  /* Phones: no counts and tighter tabs, so two or three tabs fit; more still scroll sideways. */
  .study-count {
    display: none;
  }

  .study-tab {
    padding-inline: 10px;
    min-width: 0;
  }

  .study-icon {
    width: 32px !important;
    height: 32px !important;
  }
}
</style>
