<template>
  <v-card
    border
    flat
    rounded="xl"
    class="h-100 pa-4 pa-md-5 d-flex flex-column ga-3"
  >
    <span class="text-body-1 font-weight-bold text-grey700">Per day</span>
    <LineChart
      :data="chartData"
      :options="chartOptions"
      aria-label="People who opened the payment page and people who paid, per day"
    />
  </v-card>
</template>

<script setup lang="ts">
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import dayjs from 'dayjs'
import { Line as LineChart } from 'vue-chartjs'
import { useDisplay, useTheme } from 'vuetify'
import type { PurchaseFunnelDTO } from '@/types'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

const props = defineProps<{ daily: PurchaseFunnelDTO['daily'] }>()

const theme = useTheme()
const { smAndDown } = useDisplay()
const color = (name: string) => theme.current.value.colors[name] as string

const series = (label: string, colorName: string, data: number[]) => ({
  label,
  data,
  borderColor: color(colorName),
  backgroundColor: color(colorName),
  pointRadius: data.length <= 7 ? 4 : 0,
  pointHoverRadius: 4,
  borderWidth: 2,
})

const chartData = computed(() => ({
  labels: props.daily.map(day => dayjs(day.date).format('D MMM')),
  datasets: [
    series('Opened the payment page', 'blue500', props.daily.map(day => day.people)),
    series('Paid', 'success500', props.daily.map(day => day.paid)),
  ],
}))

const chartOptions = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  aspectRatio: smAndDown.value ? 1.4 : 2.2,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16, color: color('grey600') } },
  },
  scales: {
    x: { grid: { display: false }, ticks: { maxTicksLimit: 10, color: color('grey500') } },
    y: { beginAtZero: true, grid: { color: color('surfaceTertiary') }, ticks: { precision: 0, color: color('grey500') } },
  },
}))
</script>
