<template>
  <v-card
    border
    flat
    rounded="xl"
    class="h-100 pa-4 pa-md-5 d-flex flex-column ga-2"
  >
    <span class="text-body-1 font-weight-bold text-grey700">{{ title }}</span>
    <span
      v-if="hint"
      class="text-caption text-grey500"
    >{{ hint }}</span>
    <span
      v-if="!rows.length"
      class="text-caption font-weight-medium text-grey500 py-4"
    >{{ emptyText }}</span>
    <v-table
      v-else
      density="compact"
      class="bg-transparent"
    >
      <thead>
        <tr class="text-caption text-grey500">
          <th
            scope="col"
            class="pl-0"
          >
            {{ nameHeader }}
          </th>
          <th
            v-for="column in columns"
            :key="column"
            scope="col"
            class="text-end text-no-wrap"
          >
            {{ column }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in shownRows"
          :key="row.id"
          class="text-body-2"
        >
          <td class="pl-0 py-2">
            <v-btn
              v-if="filterable && row.key !== null"
              variant="text"
              density="compact"
              min-width="0"
              class="text-none px-0 text-body-2 font-weight-medium"
              color="grey800"
              :append-icon="row.key === selected ? 'md:close' : undefined"
              :aria-label="row.key === selected ? `Stop showing only ${row.label}` : `Show only ${row.label}`"
              @click="emit('select', row.key === selected ? null : row.key)"
            >
              {{ row.label }}
            </v-btn>
            <nuxt-link
              v-else-if="row.to"
              :to="row.to"
              target="_blank"
              class="font-weight-medium text-grey800"
              dir="auto"
            >
              {{ row.label }}
            </nuxt-link>
            <span
              v-else
              class="font-weight-medium text-grey800"
              dir="auto"
            >{{ row.label }}</span>
            <div
              v-if="row.detail"
              class="text-caption text-grey500"
            >
              {{ row.detail }}
            </div>
          </td>
          <td class="text-end">
            {{ number(row.counts.people) }}
          </td>
          <td class="text-end">
            {{ number(row.counts.paid) }}
          </td>
          <td class="text-end">
            {{ row.counts.people ? formatPercent(percentOf(row.counts.paid, row.counts.people)) : '–' }}
          </td>
          <td class="text-end">
            {{ number(row.counts.couldNotPay) }}
          </td>
          <td class="text-end">
            {{ formatUsd(row.counts.revenueUsd) }}
          </td>
          <td
            v-if="showTotal"
            class="text-end"
          >
            {{ formatUsd(row.totalRevenueUsd ?? 0) }}
          </td>
        </tr>
      </tbody>
    </v-table>
    <v-btn
      v-if="rows.length > limit"
      variant="text"
      size="small"
      color="primaryStrong"
      class="text-none align-self-start"
      @click="showAll = !showAll"
    >
      {{ showAll ? 'Show fewer' : `Show all ${rows.length}` }}
    </v-btn>
  </v-card>
</template>

<script setup lang="ts">
import type { FunnelCountsDTO } from '@/types'
import { formatPercent, formatUsd, percentOf } from '@/utils/purchaseFunnel'

export interface FunnelTableRow {
  id: string
  key: string | null
  label: string
  detail?: string
  to?: string
  counts: FunnelCountsDTO
  totalRevenueUsd?: number | null
}

const props = withDefaults(defineProps<{
  title: string
  nameHeader: string
  rows: FunnelTableRow[]
  hint?: string
  emptyText?: string
  limit?: number
  /** A name is a button that filters the whole page by it. */
  filterable?: boolean
  selected?: string | null
}>(), {
  hint: undefined,
  emptyText: 'Nothing recorded in this period',
  limit: 8,
  filterable: false,
  selected: null,
})
const emit = defineEmits<{ (e: 'select', key: string | null): void }>()

const showAll = ref(false)
const shownRows = computed(() => showAll.value ? props.rows : props.rows.slice(0, props.limit))
const showTotal = computed(() => props.rows.some(row => row.totalRevenueUsd !== null && row.totalRevenueUsd !== undefined))
const columns = computed(() => ['Opened', 'Paid', 'Rate', 'Could not pay', 'New revenue', ...(showTotal.value ? ['With renewals'] : [])])
const number = (value: number) => value.toLocaleString('en-US')
</script>
