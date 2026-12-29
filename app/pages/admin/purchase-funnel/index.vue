<template>
  <div class="w-100 d-flex flex-column ga-5 pb-8">
    <div class="d-flex flex-column">
      <h1 class="text-h5 font-weight-bold text-grey800">
        Purchase funnel
      </h1>
      <span class="text-body-2 text-grey500">
        New subscriptions only: who opens the payment page, who pays, and who can't. Steps before the payment page are in Google Analytics.
      </span>
    </div>

    <v-card
      border
      flat
      rounded="xl"
      class="pa-4 pa-md-5"
    >
      <v-row dense>
        <v-col
          cols="12"
          sm="6"
          lg="3"
        >
          <download-report-date-range
            v-model="range"
            :max="today"
          />
        </v-col>
        <v-col
          v-for="field in filterFields"
          :key="field.name"
          cols="12"
          sm="6"
          lg
        >
          <v-autocomplete
            v-model="filters[field.name]"
            :items="field.items"
            :label="field.label"
            :placeholder="field.placeholder"
            persistent-placeholder
            clearable
            base-color="grey600"
            density="compact"
            variant="outlined"
            hide-details
          />
        </v-col>
      </v-row>
    </v-card>

    <v-progress-linear
      v-if="loadingFunnel"
      indeterminate
      color="primary"
      aria-label="Loading"
    />

    <v-skeleton-loader
      v-if="loadingFunnel && !funnel"
      type="article, table"
      class="rounded-xl"
    />

    <template v-if="funnel">
      <v-alert
        v-if="funnel.notChecked"
        type="info"
        variant="tonal"
        density="compact"
        class="text-body-2"
      >
        {{ funnel.notChecked.toLocaleString('en-US') }} finished payment pages are not checked with the payment provider yet, so
        "tried a card" and "could not pay" are a little low. They are filled in every hour.
      </v-alert>

      <admin-purchase-funnel-kpi-tiles
        :totals="funnel.totals"
        :previous="funnel.previous"
      />

      <v-row dense>
        <v-col
          cols="12"
          lg="5"
        >
          <admin-purchase-funnel-steps :totals="funnel.totals" />
        </v-col>
        <v-col
          cols="12"
          lg="7"
        >
          <admin-purchase-funnel-daily-chart :daily="funnel.daily" />
        </v-col>
        <v-col
          cols="12"
          lg="8"
        >
          <admin-purchase-funnel-group-table
            title="Countries"
            name-header="Country"
            hint="Click a name to see only that country."
            :rows="countryRows"
            :limit="10"
            filterable
            :selected="filters.country"
            @select="filters.country = $event"
          />
        </v-col>
        <v-col
          cols="12"
          lg="4"
        >
          <admin-purchase-funnel-decline-reasons :reasons="funnel.declineReasons" />
        </v-col>
        <v-col cols="12">
          <admin-purchase-funnel-group-table
            title="What they were looking at"
            name-header="Page"
            hint="The paper, exam, tutorial or post where the plan was chosen."
            :rows="contentRows"
            :limit="10"
          />
        </v-col>
        <v-col
          v-for="table in tables"
          :key="table.title"
          cols="12"
          lg="6"
        >
          <admin-purchase-funnel-group-table
            :title="table.title"
            :name-header="table.nameHeader"
            :hint="table.hint"
            :rows="table.rows"
            :filterable="!!table.filter"
            :selected="table.filter ? filters[table.filter] : null"
            @select="table.filter && (filters[table.filter] = $event)"
          />
        </v-col>
      </v-row>
    </template>
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import type { FunnelGroupDTO, PurchaseFunnelFilters } from '@/types'
import type { DownloadReportRange } from '@/types/downloadReport'
import DownloadReportDateRange from '@/components/admin/download-report/DownloadReportDateRange.vue'
import { countryLabel, declineReason, funnelLabel } from '@/utils/purchaseFunnel'

// Admin-only: the page isn't in ADMIN_PAGE_ACCESS, and the backend never delegates the report.
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'Purchase funnel' })

type TextFilter = 'country' | 'device' | 'platform' | 'channel'

const { funnel, loadingFunnel, fetchPurchaseFunnel } = useAdminDashboard()
const { data: plans, getData: getPlans } = useSubscription()

const today = dayjs().format('YYYY-MM-DD')
const range = ref<DownloadReportRange>({ from: dayjs().subtract(29, 'day').format('YYYY-MM-DD'), to: today })
const filters = reactive<PurchaseFunnelFilters>({ country: null, device: null, platform: null, channel: null, planId: null })

const options = (values: string[]) => values.map(value => ({ title: funnelLabel(value), value }))
const DEVICES = options(['Desktop', 'Mobile', 'Tablet'])
const PLATFORMS = options(['Website', 'Pwa', 'AndroidApp'])
const CHANNELS = options(['Search', 'AiAssistant', 'Social', 'Email', 'Campaign', 'Referral', 'Direct'])

// Every country seen so far: with a country chosen, the report itself only lists that one.
const seenCountries = ref<string[]>([])
watch(funnel, (report) => {
  const codes = report?.countries.flatMap(country => country.key ?? []) ?? []
  seenCountries.value = [...new Set([...seenCountries.value, ...codes])]
})

const filterFields = computed(() => [
  {
    name: 'country' as const, label: 'Country', placeholder: 'All countries',
    items: seenCountries.value.map(value => ({ title: countryLabel(value), value })).sort((a, b) => a.title.localeCompare(b.title)),
  },
  { name: 'device' as const, label: 'Device', placeholder: 'All devices', items: DEVICES },
  { name: 'platform' as const, label: 'Website or app', placeholder: 'All', items: PLATFORMS },
  { name: 'channel' as const, label: 'Came from', placeholder: 'All channels', items: CHANNELS },
  { name: 'planId' as const, label: 'Plan', placeholder: 'All plans', items: (plans.value?.plans ?? []).map(plan => ({ title: plan.title, value: plan.id })) },
])

const groupRows = (groups: FunnelGroupDTO[], label: (group: FunnelGroupDTO) => string) => groups.map(group => ({
  id: group.key ?? 'none',
  key: group.key,
  label: label(group),
  counts: group.counts,
  totalRevenueUsd: group.totalRevenueUsd,
}))

const countryRows = computed(() => (funnel.value?.countries ?? []).map((group, index) => ({
  ...groupRows([group], item => countryLabel(item.key))[0]!,
  id: group.key ?? `none-${index}`,
  detail: group.topDeclineCode ? `Mostly: ${declineReason(group.topDeclineCode).label.toLowerCase()}` : undefined,
})))

const contentRows = computed(() => (funnel.value?.content ?? []).map(item => ({
  id: `${item.contentType}-${item.contentId}`,
  key: null,
  label: item.title ?? `${item.contentType} ${item.contentId}`,
  detail: [item.contentType, item.board].filter(Boolean).join(' · '),
  to: `/${item.contentType.toLowerCase()}/${item.contentId}`,
  counts: item.counts,
})))

const tables = computed(() => {
  const report = funnel.value
  if (!report) return []
  const byLabel = (group: FunnelGroupDTO) => funnelLabel(group.key)
  return [
    { title: 'Device', nameHeader: 'Device', filter: 'device' as TextFilter, rows: groupRows(report.devices, byLabel) },
    { title: 'Website or app', nameHeader: 'Used', filter: 'platform' as TextFilter, rows: groupRows(report.platforms, byLabel) },
    { title: 'Where they came from', nameHeader: 'Channel', hint: 'How the visit started, not the last click.', filter: 'channel' as TextFilter, rows: groupRows(report.channels, byLabel) },
    { title: 'Campaigns', nameHeader: 'Campaign', hint: 'Our sale campaigns and links tagged with utm_campaign.', rows: groupRows(report.campaigns, byLabel) },
    { title: 'Plans', nameHeader: 'Plan', rows: groupRows(report.plans, group => group.title ?? funnelLabel(group.key)) },
    { title: 'Exam boards', nameHeader: 'Board', hint: 'The board of the paper, exam or tutorial.', rows: groupRows(report.boards, byLabel) },
  ] as { title: string, nameHeader: string, hint?: string, filter?: TextFilter, rows: ReturnType<typeof groupRows> }[]
})

const load = () => fetchPurchaseFunnel({ startDate: range.value.from, endDate: range.value.to }, { ...filters })
watch([range, filters], load)

onMounted(() => {
  void load()
  void getPlans()
})
</script>
