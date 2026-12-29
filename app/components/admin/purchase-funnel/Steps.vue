<template>
  <v-card
    border
    flat
    rounded="xl"
    class="h-100 pa-4 pa-md-5 d-flex flex-column ga-5"
  >
    <span class="text-body-1 font-weight-bold text-grey700">Steps</span>
    <div
      v-for="step in steps"
      :key="step.title"
      class="d-flex flex-column ga-1"
    >
      <div class="d-flex align-end justify-space-between ga-2">
        <span class="d-flex align-center ga-2 text-body-2 font-weight-medium text-grey700">
          <v-icon
            size="20"
            color="grey500"
          >
            {{ step.icon }}
          </v-icon>
          {{ step.title }}
        </span>
        <span class="text-h6 font-weight-bold text-grey800">
          {{ step.count.toLocaleString('en-US') }}
          <span class="text-caption font-weight-medium text-grey500">{{ step.count === 1 ? 'person' : 'people' }}</span>
        </span>
      </div>
      <v-progress-linear
        :model-value="step.share"
        :aria-label="step.title"
        color="blue500"
        bg-color="grey100"
        bg-opacity="1"
        height="14"
        rounded
      />
      <span class="text-caption text-grey500">{{ step.hint }}</span>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { FunnelCountsDTO } from '@/types'
import { formatPercent, percentOf } from '@/utils/purchaseFunnel'

const props = defineProps<{ totals: FunnelCountsDTO }>()

const people = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'person' : 'people'}`

const steps = computed(() => {
  const { people: opened, triedCard, paid, checkouts } = props.totals
  return [
    { title: 'Opened the payment page', icon: 'md:shopping_cart_outlined', count: opened, share: percentOf(opened, opened), hint: `${checkouts.toLocaleString('en-US')} payment pages opened in total` },
    { title: 'Tried a card', icon: 'md:credit_card', count: triedCard, share: percentOf(triedCard, opened), hint: `${formatPercent(percentOf(triedCard, opened))} of them · ${people(opened - triedCard)} left without trying` },
    { title: 'Paid', icon: 'md:check_circle_outline', count: paid, share: percentOf(paid, opened), hint: `${formatPercent(percentOf(paid, triedCard))} of those who tried · ${people(triedCard - paid)} could not pay` },
  ]
})
</script>
