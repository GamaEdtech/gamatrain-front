<template>
  <div class="w-100 h-100 d-flex flex-column align-start justify-start">
    <div class="w-100 d-flex flex-wrap align-center ga-2">
      <v-select
        v-model="status"
        :items="STATUS_FILTERS"
        item-title="title"
        item-value="value"
        label="Status"
        density="compact"
        hide-details
        rounded="pill"
        variant="outlined"
        class="filter-field"
        @update:model-value="search"
      />
      <v-text-field
        v-model="tutorialId"
        label="Tutorial id"
        type="number"
        density="compact"
        hide-details
        clearable
        rounded="pill"
        variant="outlined"
        class="filter-field"
        @keyup.enter="search"
        @click:clear="clearTutorial"
      />
      <v-btn
        rounded="pill"
        color="primary"
        flat
        height="40"
        @click="search"
      >
        Search
      </v-btn>
    </div>

    <common-data-table
      v-model:page="page"
      v-model:page-size="pageSize"
      :headers="headers"
      :items="list"
      :page-count="pageCount"
      :total-count="totalCount"
      :page-size-options="allPageSize"
      :loading="loadingList"
      item-label="Videos"
      class="mt-4"
      @update:page="changePageNumber"
      @update:page-size="changePageSize"
    >
      <template #actions>
        <v-btn
          size="small"
          flat
          icon
          color="info"
          :loading="loadingList"
          @click="fetchVideos"
        >
          <v-icon
            color="white"
            size="20"
          >
            md:refresh
          </v-icon>
          <v-tooltip
            activator="parent"
            location="top"
          >
            Refresh Data
          </v-tooltip>
        </v-btn>
      </template>
    </common-data-table>
  </div>
</template>

<script setup lang="ts">
import type { AdminTutorialVideoDTO, DataTableHeader, TutorialVideoStatus } from '@/types'
import { ADMIN_PERMISSIONS } from '~/constants'
import { VIDEO_STATUS_TITLES, videoStatusColor, formatVideoDuration } from '~/utils/tutorialVideo'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'Tutorial videos' })

const STATUS_FILTERS = [
  { title: 'All', value: null },
  ...(Object.keys(VIDEO_STATUS_TITLES) as TutorialVideoStatus[]).map(value => ({ title: VIDEO_STATUS_TITLES[value], value })),
]

const { can } = useAdminAccess()
const { list, totalCount, pageCount, loadingList, getList } = useTutorialVideoAdmin()

const headers: DataTableHeader<AdminTutorialVideoDTO>[] = [
  { title: 'ID', key: 'id', sortable: false, width: '5vw' },
  { title: 'YouTube title', key: 'title', sortable: false, width: '22vw' },
  { title: 'Tutorial', key: 'tutorialTitle', sortable: false, width: '18vw', getText: item => `${item.tutorialId} · ${item.tutorialTitle ?? '-'}` },
  // A long tutorial's series: one video per part, uploaded to YouTube in part order.
  { title: 'Part', key: 'part', sortable: false, width: '6vw', getText: item => (item.part ? `${item.part.number}/${item.part.count}` : '-') },
  { title: 'Length', key: 'durationSeconds', sortable: false, width: '6vw', getText: item => formatVideoDuration(item.durationSeconds) },
  { title: 'Privacy', key: 'privacy', sortable: false, width: '7vw' },
  { title: 'Uploaded', key: 'creationDate', sortable: false, width: '10vw', type: 'date', dateFormat: 'DD/MM/YYYY HH:mm' },
  {
    title: 'Status',
    key: 'status',
    sortable: false,
    width: '9vw',
    type: 'chip',
    getText: item => VIDEO_STATUS_TITLES[item.status] ?? item.status,
    getChipColor: item => videoStatusColor(item.status),
  },
  {
    title: 'Action',
    key: 'Action',
    sortable: false,
    width: '9vw',
    type: 'actions',
    actions: [
      { icon: 'md:rate_review', tooltip: 'Review', href: item => `/admin/tutorial-videos/${item.id}`, show: () => can(ADMIN_PERMISSIONS.tutorialVideos.detail) },
      { icon: 'md:smart_display', tooltip: 'On YouTube', href: item => item.youTubeUrl ?? '', target: '_blank', show: item => Boolean(item.youTubeUrl) },
      { icon: 'md:visibility', tooltip: 'Tutorial', href: item => item.tutorialUrl ?? `/tutorial/${item.tutorialId}`, target: '_blank', show: () => true },
    ],
  },
]

const route = useRoute()
const page = ref(1)
const pageSize = ref(20)
const allPageSize = [
  { label: '10 Rows', value: 10 },
  { label: '20 Rows', value: 20 },
  { label: '50 Rows', value: 50 },
]
const status = ref<TutorialVideoStatus | null>((route.query.status as TutorialVideoStatus) ?? 'Pending')
const tutorialId = ref<string | null>(null)

const fetchVideos = () => getList({
  page: page.value,
  pageSize: pageSize.value,
  status: status.value,
  tutorialId: tutorialId.value ? Number(tutorialId.value) : null,
})

const search = async () => {
  page.value = 1
  await fetchVideos()
}

const clearTutorial = async () => {
  tutorialId.value = null
  await search()
}

const changePageNumber = async (value: number) => {
  page.value = value
  await fetchVideos()
}

const changePageSize = async (value: number) => {
  pageSize.value = value
  page.value = 1
  await fetchVideos()
}

onMounted(fetchVideos)
</script>

<style scoped>
.filter-field {
  min-width: 180px;
  max-width: 260px;
}
</style>
