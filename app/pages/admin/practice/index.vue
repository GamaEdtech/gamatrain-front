<template>
  <v-container class="d-flex flex-column ga-4 practice-admin">
    <div class="d-flex flex-wrap align-end justify-space-between ga-3">
      <div>
        <h1 class="text-h5 font-weight-bold text-grey900">
          Practice game
        </h1>
        <p class="ma-0 mt-1 text-body-2 text-grey600">
          Who plays the daily practice game, how often they come back, and what the reminder email does.
        </p>
      </div>
      <v-btn-toggle
        v-model="days"
        mandatory
        divided
        variant="outlined"
        density="comfortable"
        color="primary"
      >
        <v-btn
          v-for="option in [7, 30, 90]"
          :key="option"
          :value="option"
        >
          {{ option }} days
        </v-btn>
      </v-btn-toggle>
    </div>

    <v-skeleton-loader
      v-if="!stats"
      type="card, card"
    />
    <template v-else>
      <!-- Headline numbers -->
      <div class="practice-admin__tiles">
        <v-card
          v-for="tile in tiles"
          :key="tile.label"
          flat
          border
          rounded="lg"
          class="pa-4"
        >
          <div class="text-caption text-grey600">
            {{ tile.label }}
          </div>
          <div class="text-h5 font-weight-bold text-grey900">
            {{ tile.value }}
          </div>
          <div
            v-if="tile.note"
            class="text-caption text-grey600"
          >
            {{ tile.note }}
          </div>
        </v-card>
      </div>

      <!-- Daily -->
      <v-card
        flat
        border
        rounded="lg"
        class="pa-4"
      >
        <div class="d-flex align-center justify-space-between mb-2">
          <h2 class="text-subtitle-1 font-weight-bold">
            Every day
          </h2>
          <v-btn-toggle
            v-model="metric"
            mandatory
            density="compact"
            variant="outlined"
            divided
          >
            <v-btn value="players">
              Players
            </v-btn>
            <v-btn value="answers">
              Answers
            </v-btn>
          </v-btn-toggle>
        </div>
        <div class="practice-admin__chart">
          <line-chart
            :data="chartData"
            :options="chartOptions"
          />
        </div>
      </v-card>

      <v-row>
        <!-- Retention and streaks -->
        <v-col
          cols="12"
          md="6"
        >
          <v-card
            flat
            border
            rounded="lg"
            class="pa-4 h-100"
          >
            <h2 class="text-subtitle-1 font-weight-bold mb-3">
              Coming back
            </h2>
            <div class="d-flex ga-6 mb-4">
              <div>
                <div class="text-h5 font-weight-bold">
                  {{ percent(stats.retention.day1, stats.retention.cohort1Day) }}
                </div>
                <div class="text-caption text-grey600">
                  played again the next day ({{ stats.retention.cohort1Day }} new players)
                </div>
              </div>
              <div>
                <div class="text-h5 font-weight-bold">
                  {{ percent(stats.retention.day7, stats.retention.cohort7Day) }}
                </div>
                <div class="text-caption text-grey600">
                  played again a week later ({{ stats.retention.cohort7Day }} new players)
                </div>
              </div>
            </div>
            <div class="text-caption text-grey600 mb-1">
              Current streaks
            </div>
            <div
              v-for="bucket in stats.streaks"
              :key="bucket.label"
              class="d-flex align-center ga-3 mb-1"
            >
              <div class="practice-admin__bucket text-body-2">
                {{ bucket.label }}
              </div>
              <v-progress-linear
                :model-value="share(bucket.players, maxBucket)"
                color="deep-orange"
                height="10"
                rounded
              />
              <div class="text-body-2 practice-admin__count">
                {{ bucket.players }}
              </div>
            </div>
          </v-card>
        </v-col>

        <!-- Reminders and themes -->
        <v-col
          cols="12"
          md="6"
        >
          <v-card
            flat
            border
            rounded="lg"
            class="pa-4 h-100"
          >
            <div class="d-flex align-center justify-space-between">
              <h2
                id="practice-reminder-title"
                class="text-subtitle-1 font-weight-bold"
              >
                Reminder email
              </h2>
              <v-switch
                :model-value="!stats.reminders.paused"
                :loading="savingStatus"
                :disabled="savingStatus"
                color="success"
                inset
                hide-details
                class="flex-grow-0"
                aria-labelledby="practice-reminder-title"
                @update:model-value="togglePaused"
              />
            </div>
            <v-alert
              v-if="!stats.reminders.enabledOnServer"
              type="info"
              variant="tonal"
              density="compact"
              class="my-2"
            >
              This server never sends practice reminders (its PracticeReminders:Enabled setting is off).
            </v-alert>
            <div class="text-body-2 text-grey700 mb-3">
              {{ stats.totals.remindersOn }} {{ stats.totals.remindersOn === 1 ? 'player' : 'players' }} asked for it · {{ stats.totals.remindersSent }} sent in this window ·
              {{ stats.totals.reminderReturnRate }}% played within 6 hours
            </div>
            <h3 class="text-subtitle-2 font-weight-bold mb-1">
              Worlds
            </h3>
            <v-table density="compact">
              <thead>
                <tr>
                  <th>World</th>
                  <th class="text-right">
                    In use
                  </th>
                  <th class="text-right">
                    Bought
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="world in stats.themes"
                  :key="world.code"
                >
                  <td>{{ world.name }}</td>
                  <td class="text-right">
                    {{ world.equipped }}
                  </td>
                  <td class="text-right">
                    {{ world.purchases }}
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-card>
        </v-col>
      </v-row>

      <v-row>
        <v-col
          cols="12"
          md="6"
        >
          <v-card
            flat
            border
            rounded="lg"
            class="pa-4 h-100"
          >
            <h2 class="text-subtitle-1 font-weight-bold mb-2">
              Most played subjects
            </h2>
            <v-table density="compact">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th class="text-right">
                    Players
                  </th>
                  <th class="text-right">
                    Answers
                  </th>
                  <th class="text-right">
                    Right
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="subject in stats.subjects"
                  :key="subject.syllabusId"
                >
                  <td>{{ subject.title ?? subject.syllabusId }}</td>
                  <td class="text-right">
                    {{ subject.players }}
                  </td>
                  <td class="text-right">
                    {{ subject.answers }}
                  </td>
                  <td class="text-right">
                    {{ subject.accuracy }}%
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-card>
        </v-col>
        <v-col
          cols="12"
          md="6"
        >
          <v-card
            flat
            border
            rounded="lg"
            class="pa-4 h-100"
          >
            <h2 class="text-subtitle-1 font-weight-bold mb-1">
              Hardest questions
            </h2>
            <p class="text-caption text-grey600 mb-2">
              Answered at least 5 times, fewest right first. A very low score can mean a wrong answer key.
            </p>
            <v-table density="compact">
              <thead>
                <tr>
                  <th>Question</th>
                  <th class="text-right">
                    Answers
                  </th>
                  <th class="text-right">
                    Right
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="question in stats.hardestQuestions"
                  :key="question.questionId"
                >
                  <td>
                    <div class="font-weight-medium">
                      {{ question.code ?? `#${question.questionId}` }} · {{ question.syllabusTitle }}
                    </div>
                    <div class="text-caption text-grey600 practice-admin__question">
                      {{ question.text }}
                    </div>
                  </td>
                  <td class="text-right">
                    {{ question.answers }}
                  </td>
                  <td class="text-right">
                    {{ question.accuracy }}%
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-card>
        </v-col>
      </v-row>

      <!-- Reminder preview -->
      <v-card
        flat
        border
        rounded="lg"
        class="pa-4"
      >
        <h2 class="text-subtitle-1 font-weight-bold mb-2">
          Reminder preview
        </h2>
        <v-form
          class="d-flex flex-wrap align-start ga-4"
          @submit.prevent="preview"
        >
          <v-text-field
            v-model.number="userId"
            label="User id"
            type="number"
            variant="outlined"
            density="comfortable"
            hide-details="auto"
            class="practice-admin__field"
          />
          <v-btn
            type="submit"
            color="primary"
            size="large"
            class="text-none font-weight-bold"
            :loading="loadingPreview"
            :disabled="!(Number(userId) > 0)"
          >
            Preview
          </v-btn>
        </v-form>
        <template v-if="email">
          <p class="ma-0 mt-3 text-body-1">
            <v-chip
              size="small"
              variant="tonal"
              class="mr-2"
            >
              {{ email.kind ?? 'Nothing due today' }}
            </v-chip>
            <span class="text-grey600">Subject:</span> <strong>{{ email.subject }}</strong>
          </p>
          <!-- Fully sandboxed: no scripts, no same-origin access; the email is shown, never run. -->
          <iframe
            v-if="email.html"
            :srcdoc="email.html"
            sandbox=""
            title="Practice reminder email preview"
            class="mt-3 practice-admin__frame"
          />
        </template>
      </v-card>
    </template>
  </v-container>
</template>

<script setup lang="ts">
import { CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip, type ChartOptions } from 'chart.js'
import dayjs from 'dayjs'
import { Line as LineChart } from 'vue-chartjs'
import { useTheme } from 'vuetify'
import type { PracticeReminderEmailDTO, PracticeStatsDTO } from '@/types'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

// Admin numbers for the practice game. Not in the admin menu yet, like the game itself: open it by its address.
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})
useHead({ title: 'Practice game' })

const api = usePractice()
const theme = useTheme()
const color = (name: string) => theme.current.value.colors[name] as string

const days = ref(30)
const metric = ref<'players' | 'answers'>('players')
const stats = ref<PracticeStatsDTO | null>(null)
const savingStatus = ref(false)
const userId = ref<number | null>(null)
const email = ref<PracticeReminderEmailDTO | null>(null)
const loadingPreview = ref(false)

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '–')
const share = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0)
const maxBucket = computed(() => Math.max(1, ...(stats.value?.streaks.map(b => b.players) ?? [1])))

const tiles = computed(() => {
  const t = stats.value?.totals
  if (!t)
    return []
  return [
    { label: 'Players', value: t.players.toLocaleString(), note: `${t.newPlayers} new in ${days.value} days` },
    { label: 'Active today', value: t.activeToday.toLocaleString(), note: `${t.active7Days} this week · ${t.active30Days} in 30 days` },
    { label: 'Rounds', value: t.rounds.toLocaleString(), note: `${t.answers.toLocaleString()} answers` },
    { label: 'Answers right', value: `${t.accuracy}%` },
    { label: 'Daily goal reached', value: `${t.goalRate}%`, note: 'of player-days' },
    { label: 'Minutes per player', value: t.minutesPerDay.toFixed(1), note: 'on a day they play' },
    { label: 'Worlds bought', value: t.themePurchases.toLocaleString() },
  ]
})

const series = (label: string, name: string, data: number[], fill = false) => ({
  label,
  data,
  borderColor: color(name),
  backgroundColor: fill ? `${color(name)}22` : color(name),
  fill,
  tension: 0.35,
  pointRadius: data.length <= 10 ? 3 : 0,
  borderWidth: 2,
})

const chartData = computed(() => {
  const daily = stats.value?.daily ?? []
  return {
    labels: daily.map(d => dayjs(d.day).format('D MMM')),
    datasets: metric.value === 'players'
      ? [
          series('Active players', 'primary', daily.map(d => d.active), true),
          series('Reached the goal', 'success', daily.map(d => d.goalMet)),
          series('New players', 'warning', daily.map(d => d.newPlayers)),
        ]
      : [
          series('Answers', 'primary', daily.map(d => d.answers), true),
          series('Right', 'success', daily.map(d => d.correct)),
          series('Reminders sent', 'warning', daily.map(d => d.reminders)),
        ],
  }
})

const chartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { position: 'bottom' } },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
}

async function load() {
  stats.value = null
  stats.value = (await api.getStats(days.value)).data ?? null
}

async function togglePaused(on: boolean | null) {
  if (!stats.value)
    return
  savingStatus.value = true
  const response = await api.setRemindersPaused(!on)
  savingStatus.value = false
  if (response.succeeded)
    stats.value = { ...stats.value, reminders: { ...stats.value.reminders, paused: !on } }
}

async function preview() {
  if (!(Number(userId.value) > 0))
    return
  loadingPreview.value = true
  email.value = (await api.previewReminder(Number(userId.value))).data ?? null
  loadingPreview.value = false
}

watch(days, load)
onMounted(load)
</script>

<style scoped>
.practice-admin__tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 12px;
}
.practice-admin__chart { height: 300px; }
.practice-admin__bucket { width: 90px; flex: none; }
.practice-admin__count { width: 48px; text-align: right; flex: none; }
.practice-admin__question {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 360px;
}
.practice-admin__field { max-width: 220px; }
.practice-admin__frame {
  width: 100%;
  height: 640px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px;
  background: #fff;
}
</style>
