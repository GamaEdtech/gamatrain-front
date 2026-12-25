<template>
  <div class="w-100">
    <h1 class="text-h5 font-weight-bold mb-1">
      Sales and Download Reports
    </h1>
    <p class="text-body-2 text-grey600 mb-4">
      Dates and times are shown in UTC.
    </p>

    <v-card
      border
      flat
      rounded="xl"
      class="pa-4 pa-md-5 mb-4"
    >
      <v-row>
        <v-col
          cols="12"
          sm="6"
          md="4"
          lg
        >
          <DownloadReportDateRange
            v-model="dateRange"
            :max="today"
          />
        </v-col>
        <v-col
          cols="12"
          sm="6"
          md="4"
          lg
        >
          <v-autocomplete
            v-model="boardId"
            :items="filterOptions?.boards ?? []"
            item-title="title"
            item-value="value"
            :loading="optionsStatus === 'pending'"
            label="Board"
            placeholder="All boards"
            persistent-placeholder
            clearable
            density="compact"
            variant="outlined"
            hide-details
          />
        </v-col>
        <v-col
          cols="12"
          sm="6"
          md="4"
          lg
        >
          <v-autocomplete
            v-model="classificationId"
            :items="classificationOptions"
            item-title="title"
            item-value="value"
            :loading="optionsStatus === 'pending'"
            :disabled="boardId === null"
            label="Classification"
            :placeholder="boardId === null ? 'Choose a board first' : 'All classifications'"
            persistent-placeholder
            clearable
            density="compact"
            variant="outlined"
            hide-details
          />
        </v-col>
        <v-col
          cols="12"
          sm="6"
          md="4"
          lg
        >
          <v-autocomplete
            v-model="fileType"
            :items="filterOptions?.fileTypes ?? []"
            item-title="title"
            item-value="value"
            :loading="optionsStatus === 'pending'"
            label="File type"
            placeholder="All file types"
            persistent-placeholder
            clearable
            density="compact"
            variant="outlined"
            hide-details
          />
        </v-col>
        <v-col
          cols="12"
          sm="6"
          md="4"
          lg
        >
          <v-select
            v-model="payment"
            :items="paymentOptions"
            label="Payment"
            density="compact"
            variant="outlined"
            hide-details
          />
        </v-col>
        <v-col
          cols="12"
          sm="6"
          md="4"
          lg
        >
          <v-select
            v-model="channel"
            :items="filterOptions?.channels ?? []"
            :loading="optionsStatus === 'pending'"
            label="Download channel"
            placeholder="All channels"
            persistent-placeholder
            clearable
            density="compact"
            variant="outlined"
            hide-details
          />
        </v-col>
      </v-row>
      <v-alert
        v-if="optionsStatus === 'error'"
        type="error"
        variant="tonal"
        class="mt-4"
      >
        Could not load the report filters.
        <v-btn
          variant="text"
          @click="refreshOptions()"
        >
          Retry
        </v-btn>
      </v-alert>
    </v-card>

    <v-alert
      v-if="status === 'error'"
      type="error"
      variant="tonal"
    >
      Could not load the download report.
      <v-btn
        variant="text"
        @click="refresh()"
      >
        Retry
      </v-btn>
    </v-alert>
    <v-progress-linear
      v-else-if="!report"
      aria-label="Loading download report"
      color="primary"
      indeterminate
    />

    <template v-else>
      <v-row class="mb-1">
        <v-col
          v-for="metric in metrics"
          :key="metric.label"
          cols="12"
          sm="6"
          md="3"
        >
          <v-card
            border
            flat
            rounded="xl"
            :color="metric.color"
            class="pa-4 h-100"
          >
            <div class="text-body-2">
              {{ metric.label }}
            </div>
            <div class="text-h5 font-weight-bold mt-1">
              {{ number.format(metric.value) }}
            </div>
            <div
              v-if="metric.detail"
              class="text-body-2 mt-1"
            >
              {{ metric.detail }}
            </div>
          </v-card>
        </v-col>
      </v-row>

      <SalesDownloadPie :file-types="report.fileTypes" />

      <h2 class="text-h6 font-weight-bold mt-6 mb-2">
        Paper sales and downloads
      </h2>
      <common-data-table
        v-model:page="page"
        v-model:page-size="pageSize"
        :headers="headers"
        :items="report.items"
        item-value="paperId"
        dir="ltr"
        :expanded="expandedPaperId === null ? [] : [expandedPaperId]"
        :page-count="Math.ceil(report.totalPapers / pageSize)"
        :page-size-options="pageSizes"
        :total-count="report.totalPapers"
        :loading="status === 'pending'"
        item-label="papers"
      >
        <template #[paperTitleSlot]="{ item }">
          <NuxtLink
            :to="`/paper/${item.paperId}#paper-downloads`"
            class="d-block text-start text-wrap text-grey600 text-body-1 font-weight-bold text-decoration-none"
          >
            {{ item.paperTitle }}
          </NuxtLink>
        </template>
        <template #[paperDownloadsSlot]="{ item }">
          <div class="d-flex justify-end">
            <v-btn
              variant="text"
              color="primary"
              class="text-none font-weight-bold my-1"
              :disabled="item.totalDownloads === 0"
              :aria-expanded="expandedPaperId === item.paperId"
              :append-icon="item.totalDownloads > 0 ? (expandedPaperId === item.paperId ? 'md:expand_less' : 'md:expand_more') : undefined"
              @click="expandedPaperId = expandedPaperId === item.paperId ? null : item.paperId"
            >
              {{ number.format(item.totalDownloads) }} downloads
            </v-btn>
          </div>
        </template>
        <template #expanded-row="{ item }">
          <DownloadReportPaperEvents
            :key="item.paperId"
            :paper-id="item.paperId"
            :filters="filters"
          />
        </template>
      </common-data-table>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { DataTableHeader } from '@/types'
import type { DownloadPaperReportRowDTO, DownloadReportChannel, DownloadReportPageSize, DownloadReportRange, DownloadReportSelection } from '@/types/downloadReport'
import DownloadReportDateRange from '@/components/admin/download-report/DownloadReportDateRange.vue'
import DownloadReportPaperEvents from '@/components/admin/download-report/DownloadReportPaperEvents.vue'
import SalesDownloadPie from '@/components/admin/download-report/SalesDownloadPie.vue'
import { getBoardClassifications, useDownloadReport } from '@/composables/api/download-report/useDownloadReport.api'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'Sales and Download Reports' })

const localUtcToday = new Date().toISOString().slice(0, 10)
const selectedRange = ref<DownloadReportRange | null>(null)
const boardId = ref<number | null>(null)
const classificationId = ref<number | null>(null)
const fileType = ref<string | null>(null)
const channel = ref<DownloadReportChannel | null>(null)
const payment = ref<'all' | 'free' | 'paid'>('all')
const page = ref(1)
const expandedPaperId = ref<number | null>(null)
const pageSize = ref<DownloadReportPageSize>(10)

const paymentOptions = [
  { title: 'All', value: 'all' },
  { title: 'Free', value: 'free' },
  { title: 'Paid', value: 'paid' },
]
const pageSizes = [10, 20, 50].map(value => ({ label: `${value} rows`, value }))

const { getPaperReport, getFilterOptions } = useDownloadReport()
const { data: filterOptions, status: optionsStatus, refresh: refreshOptions } = useAsyncData(
  'admin-download-report-filters',
  getFilterOptions,
  { server: false },
)

const classificationOptions = computed(() => getBoardClassifications(filterOptions.value?.classifications ?? [], boardId.value))

watch(boardId, () => {
  classificationId.value = null
}, { flush: 'sync' })

const today = computed(() => filterOptions.value?.todayUtc ?? localUtcToday)
const dateRange = computed<DownloadReportRange>({
  get: () => selectedRange.value ?? { from: today.value, to: today.value },
  set: (range) => {
    selectedRange.value = range
  },
})
const filters = computed<DownloadReportSelection>(() => ({
  ...dateRange.value,
  boardId: boardId.value,
  classificationId: classificationId.value,
  fileType: fileType.value,
  channel: channel.value,
  paid: payment.value === 'all' ? null : payment.value === 'paid',
}))
const filterKey = computed(() => JSON.stringify(filters.value))

watch([filterKey, pageSize], () => {
  page.value = 1
}, { flush: 'sync' })

watch([filterKey, page, pageSize], () => {
  expandedPaperId.value = null
}, { flush: 'sync' })

const { data: result, status, refresh } = useAsyncData('admin-sales-download-paper-report', async () => {
  const key = filterKey.value
  const data = await getPaperReport({ ...filters.value, page: page.value, pageSize: pageSize.value })
  return { key, data }
}, { server: false, watch: [filterKey, page, pageSize], dedupe: 'cancel' })

const report = computed(() => result.value?.key === filterKey.value ? result.value.data : null)
const number = new Intl.NumberFormat()
const metrics = computed(() => [
  { label: 'Total downloads', value: report.value?.total ?? 0 },
  { label: 'Paid downloads', value: report.value?.paid ?? 0 },
  { label: 'Purchases', value: report.value?.totalPurchases ?? 0, detail: `${number.format(report.value?.quotaPurchases ?? 0)} paid with subscription allowance` },
  { label: 'Total Gems paid', value: report.value?.totalGemsPaid ?? 0, color: 'softGold' },
])

const paperTitleSlot = 'item.paperTitle'
const paperDownloadsSlot = 'item.totalDownloads'

const headers: DataTableHeader<DownloadPaperReportRowDTO>[] = [
  { title: 'Paper', key: 'paperTitle', sortable: false, align: 'start' },
  { title: 'Downloads', key: 'totalDownloads', sortable: false, align: 'end', width: 144 },
  {
    title: 'Total Gems paid',
    key: 'totalGemsPaid',
    sortable: false,
    align: 'end',
    width: 132,
    getText: item => number.format(item.totalGemsPaid),
  },
]
</script>
