<template>
  <div class="w-100 h-100 d-flex flex-column align-start justify-start">
    <div class="w-100 d-flex flex-wrap align-center ga-2">
      <v-text-field
        v-model="name"
        label="School name or id"
        density="compact"
        hide-details
        clearable
        rounded="pill"
        variant="outlined"
        class="filter-field"
        @keyup.enter="search"
        @click:clear="name = ''; search()"
      />
      <v-select
        v-model="sort"
        :items="SORTS"
        item-title="title"
        item-value="value"
        label="Sort by"
        density="compact"
        hide-details
        rounded="pill"
        variant="outlined"
        class="filter-field filter-field--small"
        @update:model-value="search"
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
      :items="items"
      :page-count="Math.ceil(total / pageSize)"
      :total-count="total"
      :page-size-options="pageSizes"
      :loading="loading"
      item-label="Schools"
      class="mt-4"
      @update:page="fetch"
      @update:page-size="search"
    />
  </div>
</template>

<script setup lang="ts">
import type { ApiResult, DataTableHeader } from '@/types'

// Every live school, most viewed first by default. Views are counted from visitors' browsers, bots left out (see the
// backend's docs/business/schools-directory.md, "Page views"). Admins only, like the backend's admin school list.
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'All schools' })

interface AdminSchoolRow {
  id: number
  name: string | null
  localName: string | null
  cityTitle: string | null
  countryTitle: string | null
  rating: number | null
  viewCount: number
}

type SchoolSort = 'views' | 'name' | 'newest'

const SORTS: { title: string, value: SchoolSort }[] = [
  { title: 'Most viewed', value: 'views' },
  { title: 'Name (A-Z)', value: 'name' },
  { title: 'Newest', value: 'newest' },
]

const { handleApiResponseError, handleApiCatchError } = useApiErrorHandler()
const number = (value: number) => value.toLocaleString('en-US')

const headers: DataTableHeader<AdminSchoolRow>[] = [
  { title: 'ID', key: 'id', sortable: false, width: '7vw' },
  {
    title: 'School',
    key: 'name',
    sortable: false,
    width: '28vw',
    type: 'link',
    target: '_blank',
    getText: item => item.name || item.localName || `#${item.id}`,
    getTo: item => `/school/${item.id}`,
  },
  {
    title: 'Location',
    key: 'cityTitle',
    sortable: false,
    width: '20vw',
    getText: item => [item.cityTitle, item.countryTitle].filter(Boolean).join(', ') || '-',
  },
  { title: 'Rating', key: 'rating', sortable: false, width: '7vw', getText: item => (item.rating ? item.rating.toFixed(1) : '-') },
  { title: 'Views', key: 'viewCount', sortable: false, width: '8vw', getText: item => number(item.viewCount) },
]

const items = ref<AdminSchoolRow[]>([])
const total = ref(0)
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const pageSizes = [{ label: '20 Rows', value: 20 }, { label: '50 Rows', value: 50 }, { label: '100 Rows', value: 100 }]
const name = ref('')
const sort = ref<SchoolSort>('views')

const fetch = async () => {
  loading.value = true
  try {
    const query: Record<string, string | number | boolean> = {
      'PagingDto.PageFilter.Skip': (page.value - 1) * pageSize.value,
      'PagingDto.PageFilter.Size': pageSize.value,
      'PagingDto.PageFilter.ReturnTotalRecordsCount': true,
      'sort': sort.value,
    }
    if (name.value?.trim()) query.name = name.value.trim()
    const response = await useApiService.get<ApiResult<{ list: AdminSchoolRow[] | null, totalRecordsCount: number | null }>>('/api/v2/admin/schools', query)
    if (response.succeeded && response.data) {
      items.value = response.data.list ?? []
      total.value = response.data.totalRecordsCount ?? 0
    }
    else {
      handleApiResponseError(response)
    }
  }
  catch (err: unknown) {
    handleApiCatchError(err)
  }
  finally {
    loading.value = false
  }
}

const search = async () => {
  page.value = 1
  await fetch()
}

onMounted(fetch)
</script>

<style scoped>
.filter-field {
  min-width: 200px;
  max-width: 280px;
}

.filter-field--small {
  min-width: 160px;
  max-width: 200px;
}
</style>
