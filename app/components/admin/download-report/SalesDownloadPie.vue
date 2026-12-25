<template>
  <v-card
    border
    flat
    rounded="xl"
    class="pa-4 pa-md-5"
  >
    <h2 class="text-h6 font-weight-bold">
      Download share by file type
    </h2>
    <p
      v-if="!total"
      class="text-body-2 text-grey600 mt-2"
    >
      No downloads match these filters.
    </p>
    <v-row
      v-else
      align="center"
      class="mt-1"
    >
      <v-col
        cols="12"
        sm="5"
        class="d-flex justify-center"
      >
        <div class="pie-canvas">
          <PieChart
            :data="chartData"
            :options="chartOptions"
            aria-label="Pie chart of downloads by file type"
          />
        </div>
      </v-col>
      <v-col
        cols="12"
        sm="7"
      >
        <ul class="d-flex flex-column ga-2 pa-0 legend-list">
          <li
            v-for="item in slices"
            :key="item.fileType"
            class="d-flex align-center justify-space-between ga-3 text-body-2"
          >
            <span class="d-flex align-center ga-2">
              <v-avatar
                :color="item.color"
                size="10"
                aria-hidden="true"
              />
              {{ item.name }}
            </span>
            <span class="text-no-wrap">
              {{ number.format(item.total) }} · <strong>{{ item.share }}</strong>
            </span>
          </li>
        </ul>
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { ArcElement, Chart as ChartJS, Tooltip, type ChartData, type ChartOptions } from 'chart.js'
import { Pie as PieChart } from 'vue-chartjs'
import { useTheme } from 'vuetify'
import type { DownloadFileTypeTotalsDTO } from '@/types/downloadReport'

ChartJS.register(ArcElement, Tooltip)

const props = defineProps<{
  fileTypes: DownloadFileTypeTotalsDTO[]
}>()

const theme = useTheme()
const number = new Intl.NumberFormat()
const percentage = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })

const roleColors: Record<string, string> = {
  'question-paper': 'info',
  'mark-scheme': 'warning500',
  'extra:8043': 'grey400',
  'extra:10518': 'primary',
  'extra:6351': 'blue500',
  'extra:6705': 'teal500',
  'extra:10517': 'generalSearchQuiz',
  'extra:10519': 'success500',
  'extra:10520': 'lightError',
  'extra:10560': 'blueGray300',
  'extra:10561': 'generalSearchSchool',
  'other': 'grey600',
}
const additionalColors = ['generalSearchQuiz', 'teal500', 'success500', 'lightError', 'blueGray300', 'generalSearchSchool']
const colorForRole = (fileType: string) => {
  const code = Array.from(fileType).reduce((sum, character) => sum + character.charCodeAt(0), 0)
  return roleColors[fileType] ?? additionalColors[code % additionalColors.length] ?? 'grey600'
}

const total = computed(() => props.fileTypes.reduce((sum, item) => sum + item.total, 0))
const slices = computed(() => props.fileTypes.map(item => ({
  ...item,
  color: colorForRole(item.fileType),
  share: percentage.format(total.value ? item.total / total.value : 0),
})))

const chartData = computed<ChartData<'pie'>>(() => ({
  labels: slices.value.map(item => item.name),
  datasets: [{
    data: slices.value.map(item => item.total),
    backgroundColor: slices.value.map(item => theme.current.value.colors[item.color] ?? theme.current.value.colors.primary as string),
    borderColor: theme.current.value.colors.surface,
    borderWidth: 2,
  }],
}))

const chartOptions: ChartOptions<'pie'> = {
  aspectRatio: 1,
  responsive: true,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: ({ dataIndex }) => {
          const item = slices.value[dataIndex]
          return item ? `${number.format(item.total)} downloads · ${item.share}` : ''
        },
      },
    },
  },
}
</script>

<style scoped>
.pie-canvas {
  width: min(100%, 300px);
}

.legend-list {
  list-style: none;
}
</style>
