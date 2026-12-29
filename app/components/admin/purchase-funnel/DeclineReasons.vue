<template>
  <v-card
    border
    flat
    rounded="xl"
    class="h-100 pa-4 pa-md-5 d-flex flex-column ga-4"
  >
    <div class="d-flex flex-column">
      <span class="text-body-1 font-weight-bold text-grey700">Why they could not pay</span>
      <span class="text-caption text-grey500">People who never paid in this period</span>
    </div>
    <span
      v-if="!rows.length"
      class="text-caption font-weight-medium text-grey500 py-4"
    >No refused cards in this period</span>
    <div
      v-for="row in rows"
      :key="row.code"
      class="d-flex flex-column ga-1"
    >
      <div class="d-flex align-center justify-space-between ga-2">
        <span class="text-body-2 font-weight-medium text-grey700">{{ row.label }}</span>
        <span class="text-body-2 font-weight-bold text-grey800">{{ row.people.toLocaleString('en-US') }}</span>
      </div>
      <v-progress-linear
        :model-value="row.share"
        :aria-label="row.label"
        color="blue500"
        bg-color="grey100"
        bg-opacity="1"
        height="8"
        rounded
      />
      <span class="text-caption text-grey500">{{ row.countries }}</span>
      <span
        v-if="row.hint"
        class="text-caption text-grey500"
      >{{ row.hint }}</span>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { DeclineReasonDTO } from '@/types'
import { countryLabel, declineReason, percentOf } from '@/utils/purchaseFunnel'

const props = defineProps<{ reasons: DeclineReasonDTO[] }>()

const rows = computed(() => {
  const most = Math.max(...props.reasons.map(reason => reason.people), 0)
  return props.reasons.map(reason => ({
    ...declineReason(reason.code),
    code: reason.code,
    people: reason.people,
    share: percentOf(reason.people, most),
    countries: reason.countries.map(item => `${countryLabel(item.country)} ${item.people}`).join(' · '),
  }))
})
</script>
