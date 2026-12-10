<template>
  <div :aria-busy="status === 'pending'">
    <v-alert
      v-if="status === 'error'"
      type="error"
      variant="tonal"
    >
      Could not load the download events for this paper.
      <v-btn
        variant="text"
        @click="refresh()"
      >
        Retry
      </v-btn>
    </v-alert>
    <common-data-table
      v-else
      v-model:page="page"
      v-model:page-size="pageSize"
      :headers="headers"
      :items="events?.items ?? []"
      :page-count="Math.ceil((events?.total ?? 0) / pageSize)"
      :page-size-options="pageSizes"
      :total-count="events?.total ?? 0"
      :loading="status === 'pending'"
      item-label="download events"
    />
  </div>
</template>

<script setup lang="ts">
import type { DataTableHeader } from '@/types'
import type { DownloadReportChannel, DownloadReportPageSize, DownloadReportPaymentSource, DownloadReportRowDTO, DownloadReportSelection } from '@/types/downloadReport'
import { useDownloadReport } from '@/composables/api/download-report/useDownloadReport.api'

const props = defineProps<{ paperId: number, filters: DownloadReportSelection }>()
const page = ref(1)
const pageSize = ref<DownloadReportPageSize>(10)
const pageSizes = [10, 20, 50].map(value => ({ label: `${value} rows`, value }))
const { getPaperEvents } = useDownloadReport()
const eventsKey = `admin-paper-download-events-${props.paperId}-${JSON.stringify(props.filters)}`

watch(pageSize, () => {
  page.value = 1
}, { flush: 'sync' })

const { data: events, status, refresh } = useAsyncData(eventsKey,
  () => getPaperEvents(props.paperId, { ...props.filters, page: page.value, pageSize: pageSize.value }),
  { server: false, watch: [page, pageSize], dedupe: 'cancel' },
)

const number = new Intl.NumberFormat()
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })

const paymentLabels: Record<DownloadReportPaymentSource, string> = {
  Points: 'Gems',
  SubscriptionQuota: 'Subscription allowance',
  Free: 'Free',
  Owned: 'Previously purchased',
  Unknown: 'Unknown',
}

const channelLabels: Record<DownloadReportChannel, string> = {
  Website: 'Website',
  ExamImport: 'Exam import',
}

const headers: DataTableHeader<DownloadReportRowDTO>[] = [
  {
    title: 'Paper',
    key: 'paperTitle',
    type: 'link',
    sortable: false,
    align: 'start',
    getTo: item => `/paper/${item.paperId}#paper-downloads`,
  },
  { title: 'Classification', key: 'classification', sortable: false, align: 'start', emptyText: 'Unclassified' },
  { title: 'File type', key: 'fileTypeName', sortable: false, align: 'start' },
  {
    title: 'Payment',
    key: 'paymentSource',
    type: 'chip',
    sortable: false,
    getText: item => item.paymentSource ? paymentLabels[item.paymentSource] : (item.paid ? 'Paid' : 'Unknown'),
    getChipColor: item => item.paid ? 'success' : 'grey700',
  },
  { title: 'Channel', key: 'channel', sortable: false, align: 'start', getText: item => item.channel ? channelLabels[item.channel] : '—' },
  { title: 'Gems paid', key: 'gemsPaid', sortable: false, align: 'end', getText: item => number.format(item.gemsPaid) },
  { title: 'Downloaded (UTC)', key: 'downloadedAt', sortable: false, getText: item => dateTime.format(new Date(item.downloadedAt)) },
]
</script>
