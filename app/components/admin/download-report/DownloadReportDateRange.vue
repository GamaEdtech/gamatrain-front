<template>
  <v-menu
    v-model="open"
    :close-on-content-click="false"
    :min-width="0"
    location="bottom start"
  >
    <template #activator="{ props: menuProps }">
      <v-text-field
        v-bind="menuProps"
        :model-value="formatDownloadReportRange(range)"
        label="Date range"
        readonly
        prepend-inner-icon="md:event"
        density="compact"
        variant="outlined"
        hide-details
      />
    </template>

    <v-card rounded="xl">
      <p class="px-4 pt-3 text-body-2 text-grey600">
        Pick a start and end date. For one day, pick it once.
      </p>
      <v-date-picker
        v-model="days"
        v-model:month="month"
        v-model:year="year"
        :max="max"
        multiple="range"
        color="primary"
        hide-header
        show-adjacent-months
      />
      <p
        v-if="draftRange"
        class="px-4 text-body-2"
        aria-live="polite"
      >
        {{ formatDownloadReportRange(draftRange) }}
      </p>
      <v-alert
        v-if="rangeTooLong"
        class="mx-4 mt-2"
        type="error"
        variant="tonal"
        density="compact"
      >
        Choose a range of {{ maxDownloadReportDays }} days or fewer.
      </v-alert>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          @click="open = false"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          :disabled="!draftRange || rangeTooLong"
          @click="apply"
        >
          Apply
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-menu>
</template>

<script setup lang="ts">
import { useDate } from 'vuetify'
import type { DownloadReportRange } from '@/types/downloadReport'
import { exceedsDownloadReportRange, formatDownloadReportRange, maxDownloadReportDays } from '@/utils/downloadReportDates'

defineProps<{ max: string }>()
const range = defineModel<DownloadReportRange>({ required: true })

const calendar = useDate()
const open = ref(false)
const days = ref<Date[]>([])
const month = ref<number>()
const year = ref<number>()

watch(open, (isOpen) => {
  if (!isOpen) return
  const lastDay = calendar.parseISO(range.value.to)
  month.value = calendar.getMonth(lastDay)
  year.value = calendar.getYear(lastDay)
  days.value = []
})

const draftRange = computed<DownloadReportRange | null>(() => {
  const firstDay = days.value[0]
  if (!firstDay) return null
  return {
    from: calendar.toISO(firstDay),
    to: calendar.toISO(days.value.at(-1) ?? firstDay),
  }
})

const rangeTooLong = computed(() => draftRange.value !== null && exceedsDownloadReportRange(draftRange.value))

const apply = () => {
  if (!draftRange.value || rangeTooLong.value) return
  range.value = draftRange.value
  open.value = false
}
</script>
