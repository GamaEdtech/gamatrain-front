<template>
  <v-row dense>
    <v-col
      v-for="tile in tiles"
      :key="tile.title"
      cols="6"
      lg="3"
    >
      <v-card
        border
        flat
        rounded="xl"
        class="h-100 pa-4 d-flex flex-column ga-2"
      >
        <div class="d-flex align-center justify-space-between ga-2">
          <span class="text-caption font-weight-medium text-grey500">{{ tile.title }}</span>
          <v-avatar
            :color="tile.color"
            variant="tonal"
            rounded="lg"
            size="32"
          >
            <v-icon size="18">
              {{ tile.icon }}
            </v-icon>
          </v-avatar>
        </div>
        <span class="text-h4 font-weight-bold text-grey800">{{ tile.value }}</span>
        <span class="text-caption text-grey500">{{ tile.previous }} the period before</span>
      </v-card>
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import type { FunnelCountsDTO } from '@/types'
import { formatPercent, formatUsd, percentOf } from '@/utils/purchaseFunnel'

const props = defineProps<{ totals: FunnelCountsDTO, previous: FunnelCountsDTO }>()

const number = (value: number) => value.toLocaleString('en-US')

const tiles = computed(() => {
  const compare = (value: (counts: FunnelCountsDTO) => string) => ({ value: value(props.totals), previous: value(props.previous) })
  return [
    { title: 'New subscription revenue', icon: 'md:payments', color: 'success', ...compare(t => formatUsd(t.revenueUsd)) },
    { title: 'People who paid', icon: 'md:workspace_premium', color: 'primary', ...compare(t => number(t.paid)) },
    { title: 'Payment page to paid', icon: 'md:trending_up', color: 'info', ...compare(t => formatPercent(percentOf(t.paid, t.people))) },
    { title: 'Tried but could not pay', icon: 'md:credit_card_off', color: 'error', ...compare(t => number(t.couldNotPay)) },
  ]
})
</script>
