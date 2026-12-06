<template>
  <section class="bg-grey50 pa-4 pa-sm-6 overflow-hidden">
    <div class="d-flex flex-column flex-sm-row align-sm-start justify-space-between ga-3 mb-5">
      <div>
        <h2 class="text-h6 text-sm-h4 font-weight-bold text-grey900 mb-1">
          Published content
        </h2>
        <p class="text-body-1 text-grey500">
          Latest learning resources created and shared.
        </p>
      </div>

      <div class="d-flex ga-2 flex-shrink-0">
        <v-sheet
          width="80"
          color="grey100"
          rounded="lg"
          class="border-sm border-opacity-100 border-grey200 px-3 py-2 text-center"
        >
          <div class="text-h6 font-weight-bold text-grey900">
            {{ formatNumber(data.totalRecordsCount) }}
          </div>
          <div class="text-caption text-grey500">
            Resources
          </div>
        </v-sheet>
        <v-sheet
          width="80"
          color="grey100"
          rounded="lg"
          class="border-sm border-opacity-100 border-grey200 px-3 py-2 text-center"
        >
          <div class="text-h6 font-weight-bold text-grey900">
            {{ availableCategoryCount }}
          </div>
          <div class="text-caption text-grey500">
            Categories
          </div>
        </v-sheet>
      </div>
    </div>

    <v-btn-toggle
      v-model="selectedType"
      mandatory
      color="grey900"
      base-color="transparent"
      variant="flat"
      rounded="lg"
      class="filter-toggle d-flex align-center w-100 ga-1 bg-grey100 overflow-x-auto mb-5 text-grey700"
    >
      <v-btn
        v-for="filter in filters"
        :key="filter.value"
        :value="filter.value"
        rounded="lg"
        height="38"
        class="flex-shrink-0 px-3"
      >
        <v-icon
          v-if="filter.icon"
          :icon="filter.icon"
          size="17"
          class="mr-1"
        />
        <span
          v-else
          class="text-body-1 mr-1"
          :class="filter.iconClass"
          aria-hidden="true"
        />
        <span class="text-caption font-weight-medium">{{ filter.label }}</span>
        <v-chip
          color="grey100"
          variant="flat"
          size="x-small"
          class="filter-count text-grey500 ml-2 font-weight-medium"
        >
          {{ formatNumber(countByType(filter.value)) }}
        </v-chip>
      </v-btn>
    </v-btn-toggle>

    <v-slide-group
      v-if="visibleContent.length"
      show-arrows
      class="content-slider"
    >
      <template #prev>
        <v-btn
          icon="md:chevron_left"
          color="surface"
          variant="flat"
          size="small"
          class="border-sm border-opacity-100 border-grey200"
          aria-label="Previous published content"
        />
      </template>

      <template #next>
        <v-btn
          icon="md:chevron_right"
          color="surface"
          variant="flat"
          size="small"
          class="border-sm border-opacity-100 border-grey200"
          aria-label="Next published content"
        />
      </template>

      <v-slide-group-item
        v-for="item in visibleContent"
        :key="`${item.type}-${item.id}`"
      >
        <v-sheet
          width="280"
          color="transparent"
          class="flex-shrink-0 pa-2"
        >
          <v-card
            :to="item.to"
            height="320"
            hover
            rounded="lg"
            class="d-flex flex-column border-sm border-opacity-100 border-grey200 overflow-hidden"
          >
            <v-sheet
              height="124"
              class="d-flex align-center justify-center position-relative overflow-hidden flex-shrink-0"
              :class="typeDetails[item.type].activeColorClass"
            >
              <div class="content-card__pattern position-absolute rounded-circle" />
              <v-avatar
                rounded="lg"
                size="54"
                class="position-relative elevation-4"
                :class="typeDetails[item.type].colorClass"
              >
                <span
                  class="text-h4 text-white"
                  :class="typeDetails[item.type].iconName"
                  aria-hidden="true"
                />
              </v-avatar>
              <v-chip
                color="surface"
                variant="flat"
                size="small"
                class="position-absolute top-0 left-0 ma-3"
              >
                <v-icon
                  v-if="item.premium"
                  icon="md:lock"
                  size="14"
                  start
                />
                <span
                  class="text-caption font-weight-bold"
                  :class="typeDetails[item.type].textColorClass"
                >{{ item.premium ? 'Premium post' : typeDetails[item.type].label }}</span>
              </v-chip>
            </v-sheet>

            <div class="d-flex flex-column flex-grow-1 pa-4">
              <h3 class="line-clamp-2 text-body-1 font-weight-bold text-grey900 mb-2">
                {{ item.title }}
              </h3>
              <p class="line-clamp-2 text-caption text-grey500 mb-4">
                {{ item.description }}
              </p>

              <div class="d-flex align-center justify-space-between mt-auto pt-3 border-t-sm border-opacity-100 border-grey200">
                <span class="d-flex align-center ga-1 text-caption text-grey500">
                  <v-icon
                    :icon="item.metricIcon"
                    size="16"
                  />
                  {{ item.metric }}
                </span>
                <span class="text-caption text-grey400">{{ item.date }}</span>
              </div>
            </div>
          </v-card>
        </v-sheet>
      </v-slide-group-item>
    </v-slide-group>

    <div
      v-else
      class="d-flex flex-column align-center justify-center text-center bg-grey50 rounded-lg border-sm border-opacity-100 border-grey200 pa-8"
    >
      <v-icon
        icon="md:inventory_2"
        color="grey400"
        size="36"
        class="mb-2"
      />
      <p class="text-body-1 font-weight-medium text-grey700">
        No published content in this category yet.
      </p>
    </div>

    <div
      v-if="hasMoreContent"
      class="d-flex justify-center mt-5"
    >
      <v-btn
        disabled
        variant="outlined"
        color="grey700"
        rounded="pill"
        class="text-subtitle-1"
      >
        See all {{ selectedTypeLabel }}
        <v-chip
          color="primary"
          variant="flat"
          size="x-small"
          class="text-grey900 font-weight-bold ml-2"
        >
          Coming soon
        </v-chip>
      </v-btn>
    </div>
  </section>
</template>

<script setup lang="ts">
import type {
  PublicProfileContentDTO,
  PublicProfileExamDTO,
  PublicProfilePastPaperDTO,
  PublicProfilePostDTO,
} from '@/types'
import { GENERAL_SEARCH_CATEGORIES } from '@/constants/search'

type ContentType = 'paper' | 'exam' | 'post'
type ContentFilter = 'all' | ContentType

interface PublishedContentItem {
  id: number
  type: ContentType
  title: string
  description: string
  metric: string
  metricIcon: string
  date: string
  publishedAt: number
  to: string
  premium?: boolean
}

const props = defineProps<{
  data: PublicProfileContentDTO
}>()

const selectedType = ref<ContentFilter>('all')
const { formatNumber } = useFormatNumber()
const { formatLocal } = useDateTime()

const paperCategory = GENERAL_SEARCH_CATEGORIES.find(category => category.value === 'Past Papers')!
const examCategory = GENERAL_SEARCH_CATEGORIES.find(category => category.value === 'Exam Hub')!
const postCategory = GENERAL_SEARCH_CATEGORIES.find(category => category.value === 'Post')!

const filters: Array<{ label: string, value: ContentFilter, icon?: string, iconClass?: string }> = [
  { label: 'All', value: 'all', icon: 'md:grid_view' },
  { label: 'Past papers', value: 'paper', iconClass: paperCategory.iconName },
  { label: 'Exams', value: 'exam', iconClass: examCategory.iconName },
  { label: 'Posts', value: 'post', iconClass: postCategory.iconName },
]

const typeDetails: Record<ContentType, { label: string, pluralLabel: string, iconName: string, colorClass: string, activeColorClass: string, textColorClass: string }> = {
  paper: {
    label: 'Past paper',
    pluralLabel: 'past papers',
    iconName: paperCategory.iconName,
    colorClass: paperCategory.colorClass,
    activeColorClass: paperCategory.activeColorClass,
    textColorClass: paperCategory.colorClass.replace('bg-', 'text-'),
  },
  exam: {
    label: 'Online exam',
    pluralLabel: 'exams',
    iconName: examCategory.iconName + ' ml-2',
    colorClass: examCategory.colorClass,
    activeColorClass: examCategory.activeColorClass,
    textColorClass: examCategory.colorClass.replace('bg-', 'text-'),
  },
  post: {
    label: 'Post',
    pluralLabel: 'posts',
    iconName: postCategory.iconName + ' ml-2',
    colorClass: postCategory.colorClass,
    activeColorClass: postCategory.activeColorClass,
    textColorClass: postCategory.colorClass.replace('bg-', 'text-'),
  },
}

const contentRoute = (type: ContentType, id: number, slug: string | null) =>
  `/${type}/${id}${slug ? `/${encodeURIComponent(slug)}` : ''}`

const mapPaper = (item: PublicProfilePastPaperDTO): PublishedContentItem => ({
  id: item.id,
  type: 'paper',
  title: item.title || 'Untitled past paper',
  description: `${formatNumber(item.viewCount)} views`,
  metric: `${formatNumber(item.downloadCount)} downloads`,
  metricIcon: 'md:download',
  date: formatLocal(item.creationDate, 'MMM D, YYYY'),
  publishedAt: new Date(item.creationDate).getTime(),
  to: contentRoute('paper', item.id, item.slug),
})

const mapExam = (item: PublicProfileExamDTO): PublishedContentItem => ({
  id: item.id,
  type: 'exam',
  title: item.title || 'Untitled online exam',
  description: `${formatNumber(item.questionCount)} questions${item.durationMinutes ? ` · ${item.durationMinutes} minutes` : ''}`,
  metric: `${formatNumber(item.participantCount)} attempts`,
  metricIcon: 'md:person_check',
  date: formatLocal(item.creationDate, 'MMM D, YYYY'),
  publishedAt: new Date(item.creationDate).getTime(),
  to: contentRoute('exam', item.id, item.slug),
})

const mapPost = (item: PublicProfilePostDTO): PublishedContentItem => ({
  id: item.id,
  type: 'post',
  title: item.title || 'Untitled post',
  description: item.summary || `${formatNumber(item.likeCount)} likes`,
  metric: `${formatNumber(item.viewCount)} views`,
  metricIcon: 'md:visibility',
  date: formatLocal(item.publishDate, 'MMM D, YYYY'),
  publishedAt: new Date(item.publishDate).getTime(),
  to: contentRoute('post', item.id, item.slug),
  premium: item.visibilityType === 'Premium',
})

const publishedContent = computed<PublishedContentItem[]>(() => [
  ...props.data.pastPapers.map(mapPaper),
  ...props.data.exams.map(mapExam),
  ...props.data.posts.map(mapPost),
].sort((first, second) => second.publishedAt - first.publishedAt))

const visibleContent = computed(() => {
  if (selectedType.value === 'all')
    return publishedContent.value

  return publishedContent.value.filter(item => item.type === selectedType.value)
})

const countByType = (type: ContentFilter) => {
  if (type === 'all')
    return props.data.totalRecordsCount

  const counts: Record<ContentType, number> = {
    paper: props.data.pastPaperCount,
    exam: props.data.examCount,
    post: props.data.postCount,
  }

  return counts[type]
}

const availableCategoryCount = computed(() => [
  props.data.pastPaperCount,
  props.data.examCount,
  props.data.postCount,
].filter(Boolean).length)

const hasMoreContent = computed(() => selectedType.value !== 'all'
  && countByType(selectedType.value) > visibleContent.value.length)

const selectedTypeLabel = computed(() => selectedType.value === 'all'
  ? ''
  : typeDetails[selectedType.value].pluralLabel)
</script>

<style scoped>
.filter-toggle {
  scrollbar-width: thin;
  scrollbar-color: rgb(var(--v-theme-grey300)) transparent;
}

.filter-toggle::-webkit-scrollbar {
  height: 4px;
}

.filter-toggle::-webkit-scrollbar-track {
  background: transparent;
}

.filter-toggle::-webkit-scrollbar-thumb {
  background: rgb(var(--v-theme-grey300));
  border-radius: 999px;
}

.content-card__pattern {
  width: 180px;
  height: 180px;
  top: -85px;
  right: -45px;
  border: 24px solid rgba(var(--v-theme-grey700),0.2);
}

.filter-toggle :deep(.v-btn--active .filter-count) {
  color: rgb(var(--v-theme-grey900)) !important;
  background-color: rgb(var(--v-theme-primary)) !important;
}

.filter-toggle :deep(.v-btn--active .v-icon) {
  color: rgb(var(--v-theme-grey100)) !important;
}

.line-clamp-2 {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
</style>
