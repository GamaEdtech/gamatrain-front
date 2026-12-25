<template>
  <!-- Same layout as the school page's study resources (school/detail/StudyResources.vue): exams first, one tab per
       type, one row per item with the type's icon. brandNavy, not secondary, for the tab and button text: secondary is a
       dark navy in the dark theme too, so the selected tab was unreadable there. -->
  <section
    class="d-flex flex-column ga-4 pa-4 pa-sm-6 bg-grey50"
    aria-labelledby="published-content-title"
  >
    <div>
      <h2
        id="published-content-title"
        class="text-h6 text-sm-h4 font-weight-bold text-grey700"
      >
        Published content
      </h2>
      <p class="gtext-t5 text-grey600 mt-1 mb-0">
        Exams, past papers and posts by this member, newest first.
      </p>
    </div>

    <div>
      <v-tabs
        v-model="selectedType"
        color="brandNavy"
        slider-color="primary"
        density="comfortable"
        show-arrows
        class="content-tabs"
      >
        <v-tab
          v-for="tab in tabs"
          :key="tab.type"
          :value="tab.type"
          class="text-none font-weight-semibold gtext-t5 content-tab"
        >
          {{ tab.label }}
          <v-chip
            size="x-small"
            label
            variant="tonal"
            class="ml-2 font-weight-bold content-count"
          >
            {{ formatNumber(tab.total) }}
          </v-chip>
        </v-tab>
      </v-tabs>

      <!-- Every tab's list is in the HTML (v-show), so crawlers see all the links. -->
      <div
        v-for="tab in tabs"
        v-show="tab.type === selectedType"
        :key="tab.type"
      >
        <v-list
          lines="two"
          density="comfortable"
          class="py-0 bg-transparent"
        >
          <v-list-item
            v-for="(item, index) in tab.items"
            :key="item.id"
            :to="item.to"
            :class="['px-1', rowClass(tab.type, index)]"
            rounded="lg"
          >
            <template #prepend>
              <v-avatar
                color="softGold"
                rounded="lg"
                size="40"
                class="mr-1 content-icon"
              >
                <v-icon
                  color="primaryStrong"
                  size="22"
                >
                  {{ typeIcons[tab.type] }}
                </v-icon>
              </v-avatar>
            </template>
            <v-list-item-title class="font-weight-semibold gtext-t5 text-grey800 content-title">
              {{ item.title }}
            </v-list-item-title>
            <v-list-item-subtitle class="gtext-t6">
              <!-- The minor parts are left out on phones, so the line fits. -->
              <span
                v-for="(part, partIndex) in item.detail"
                :key="partIndex"
                :class="{ 'd-none d-sm-inline': part.wide }"
              >{{ partIndex ? ' · ' : '' }}{{ part.text }}</span>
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

        <div
          v-if="tab.items.length > MOBILE_ROWS || tab.total > tab.items.length"
          class="d-flex flex-column flex-sm-row align-sm-center ga-3 mt-3"
        >
          <v-btn
            v-if="tab.items.length > MOBILE_ROWS"
            variant="outlined"
            color="brandNavy"
            rounded="lg"
            :append-icon="expanded[tab.type] ? 'md:expand_less' : 'md:expand_more'"
            :aria-expanded="!!expanded[tab.type]"
            :class="['text-none font-weight-bold gtext-t5 show-all', { 'd-sm-none': tab.items.length <= ROWS }]"
            @click="expanded[tab.type] = !expanded[tab.type]"
          >
            {{ expanded[tab.type] ? 'Show fewer' : `Show all ${tab.items.length}` }}
          </v-btn>
          <span
            v-if="tab.total > tab.items.length"
            class="gtext-t6 text-grey600"
          >
            The latest {{ tab.items.length }} of {{ formatNumber(tab.total) }} {{ tab.label.toLowerCase() }}.
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { PublicProfileContentDTO } from '@/types'
import { contentPath } from '@/utils/contentPath'

type ContentType = 'exam' | 'paper' | 'post'

interface DetailPart {
  text: string
  // Shown from the sm breakpoint up only.
  wide?: boolean
}

interface PublishedContentItem {
  id: number
  title: string
  detail: DetailPart[]
  to: string
}

const props = defineProps<{
  data: PublicProfileContentDTO
}>()

// Rows shown before "Show all": 5 on wider screens, 4 on phones (as on the school page).
const ROWS = 5
const MOBILE_ROWS = 4

const typeIcons: Record<ContentType, string> = {
  exam: 'md:quiz',
  paper: 'md:description',
  post: 'md:article',
}

const { formatNumber } = useFormatNumber()
const { formatUtc } = useDateTime()

const plural = (count: number, word: string) => `${formatNumber(count)} ${word}${count === 1 ? '' : 's'}`
const detail = (...parts: Array<DetailPart | false>) => parts.filter((part): part is DetailPart => !!part)
const day = (value: string) => formatUtc(value, 'MMM D, YYYY')

// Exams first, like the school page; a type with nothing published gets no tab.
const tabs = computed(() => [
  {
    type: 'exam' as const,
    label: 'Exams',
    total: props.data.examCount,
    items: props.data.exams.map((item): PublishedContentItem => ({
      id: item.id,
      title: item.title || 'Untitled exam',
      detail: detail(
        { text: plural(item.questionCount, 'question') },
        !!item.durationMinutes && { text: `${item.durationMinutes} min`, wide: true },
        item.participantCount > 0 && { text: plural(item.participantCount, 'attempt'), wide: true },
        { text: day(item.creationDate) },
      ),
      to: contentPath('exam', item.id, item.slug),
    })),
  },
  {
    type: 'paper' as const,
    label: 'Past papers',
    total: props.data.pastPaperCount,
    items: props.data.pastPapers.map((item): PublishedContentItem => ({
      id: item.id,
      title: item.title || 'Untitled past paper',
      detail: detail(
        item.downloadCount > 0 && { text: plural(item.downloadCount, 'download') },
        { text: day(item.creationDate) },
      ),
      to: contentPath('paper', item.id, item.slug),
    })),
  },
  {
    type: 'post' as const,
    label: 'Posts',
    total: props.data.postCount,
    items: props.data.posts.map((item): PublishedContentItem => ({
      id: item.id,
      title: item.title || 'Untitled post',
      detail: detail(
        item.visibilityType === 'Premium' && { text: 'Premium' },
        { text: day(item.publishDate) },
      ),
      to: contentPath('post', item.id, item.slug),
    })),
  },
].filter(tab => tab.items.length > 0))

const selectedType = ref<ContentType | undefined>(tabs.value[0]?.type)
watch(tabs, (list) => {
  if (!list.some(tab => tab.type === selectedType.value)) selectedType.value = list[0]?.type
})

const expanded = reactive<Partial<Record<ContentType, boolean>>>({})

// Collapsed: rows past the 4th are hidden on phones and past the 5th everywhere. Hidden with CSS, so they stay in
// the HTML. `hidden-xs` only hides: a `d-sm-flex` would replace the list item's own grid layout.
const rowClass = (type: ContentType, index: number) => {
  if (expanded[type] || index < MOBILE_ROWS) return ''
  return index < ROWS ? 'hidden-xs' : 'd-none'
}
</script>

<style scoped>
.content-tabs {
  border-bottom: 1px solid rgb(var(--v-theme-grey200));
}

@media (max-width: 599px) {
  .show-all {
    width: 100%;
  }

  /* Phones: titles wrap to two lines instead of being cut short. */
  .content-title {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    line-height: 1.35;
  }

  /* Phones: no counts and tighter tabs, so the three tabs fit. */
  .content-count {
    display: none;
  }

  .content-tab {
    padding-inline: 10px;
    min-width: 0;
  }

  .content-icon {
    width: 32px !important;
    height: 32px !important;
  }
}
</style>
