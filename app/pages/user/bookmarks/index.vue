<template>
  <div class="w-100 d-flex flex-column align-start justify-start ga-6">
    <div class="d-flex flex-column ga-1">
      <h1 class="text-h6 font-weight-bold text-grey700">
        My bookmarks
      </h1>
      <span class="text-caption font-weight-medium text-grey500">Papers and exams you saved to come back to.</span>
    </div>

    <v-chip-group
      v-model="type"
      mandatory
      selected-class="text-primary"
    >
      <v-chip
        v-for="option in typeOptions"
        :key="option.value"
        :value="option.value"
        variant="outlined"
        rounded="pill"
      >
        {{ option.title }}
      </v-chip>
    </v-chip-group>

    <v-skeleton-loader
      v-if="loading && !list"
      type="list-item-two-line@4"
      class="w-100 rounded-xl"
    />

    <div
      v-else-if="list && list.items.length === 0"
      class="w-100 bg-grey100 rounded-xl pa-8 d-flex flex-column align-center text-center ga-3"
    >
      <v-icon
        size="48"
        color="grey400"
      >
        md:bookmark_outlined
      </v-icon>
      <span class="text-body-1 font-weight-bold text-grey700">Nothing saved yet</span>
      <span class="text-caption font-weight-medium text-grey500">
        Use the bookmark button on a paper or exam page to keep it here.
      </span>
      <v-btn
        to="/search"
        color="primary"
        rounded="pill"
        flat
        class="text-body-1 font-weight-bold mt-2"
      >
        Find papers and exams
      </v-btn>
    </div>

    <template v-else-if="list">
      <v-list
        lines="two"
        class="w-100 rounded-xl border pa-0"
      >
        <v-list-item
          v-for="item in list.items"
          :key="`${item.contentType}-${item.contentId}`"
          :to="item.title ? itemPath(item) : undefined"
          :disabled="removing === key(item)"
        >
          <template #prepend>
            <v-icon :color="item.title ? 'primary' : 'grey400'">
              {{ item.contentType === 'Exam' ? 'md:quiz' : 'md:description' }}
            </v-icon>
          </template>
          <v-list-item-title class="font-weight-bold text-grey700">
            {{ item.title ?? 'No longer available' }}
          </v-list-item-title>
          <v-list-item-subtitle>
            {{ item.contentType === 'Exam' ? 'Exam' : 'Paper' }} · saved {{ formatLocal(item.creationDate, 'DD MMM YYYY') }}
          </v-list-item-subtitle>
          <template #append>
            <v-btn
              icon="md:bookmark_remove"
              variant="text"
              size="small"
              color="grey600"
              :loading="removing === key(item)"
              aria-label="Remove bookmark"
              @click.prevent.stop="remove(item)"
            />
          </template>
        </v-list-item>
      </v-list>

      <v-pagination
        v-if="pageCount > 1"
        v-model="page"
        :length="pageCount"
        rounded="circle"
        density="comfortable"
        class="w-100"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import type { BookmarkContentType, BookmarkItem, BookmarkList } from '@/composables/useBookmark'

definePageMeta({
  layout: 'dashboard-layout',
  middleware: ['auth'],
})

useHead({
  title: 'My bookmarks',
  meta: [{ name: 'robots', content: 'noindex' }],
})

const pageSize = 20
const typeOptions: { title: string, value: BookmarkContentType | 'all' }[] = [
  { title: 'All', value: 'all' },
  { title: 'Papers', value: 'papers' },
  { title: 'Exams', value: 'exams' },
]

const { getBookmarks, removeBookmark, loading } = useBookmark()
const { formatLocal } = useDateTime()

const type = ref<BookmarkContentType | 'all'>('all')
const page = ref(1)
const list = ref<BookmarkList | null>(null)
const removing = ref<string | null>(null)

const pageCount = computed(() => Math.ceil((list.value?.total ?? 0) / pageSize))
const key = (item: BookmarkItem) => `${item.contentType}-${item.contentId}`
const itemPath = (item: BookmarkItem) => contentPath(item.contentType === 'Exam' ? 'exam' : 'paper', item.contentId, slugOf(item.title))

const load = async () => {
  list.value = await getBookmarks({ type: type.value === 'all' ? undefined : type.value, page: page.value, pageSize })
}

const remove = async (item: BookmarkItem) => {
  removing.value = key(item)
  try {
    if (!await removeBookmark(item.contentType === 'Exam' ? 'exams' : 'papers', item.contentId)) return
    // Step back a page when the last item of a later page went.
    if (list.value && list.value.items.length === 1 && page.value > 1) page.value--
    else await load()
  }
  finally {
    removing.value = null
  }
}

watch(type, () => {
  if (page.value === 1) load()
  else page.value = 1
})
watch(page, load)
onMounted(load)
</script>
