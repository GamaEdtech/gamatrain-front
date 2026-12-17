<template>
  <div class="dashboard-card pa-4 d-flex flex-column ga-4 w-100">
    <div class="d-flex justify-space-between align-center">
      <p class="text-body-1 text-sm-h6 font-weight-bold text-grey900">
        Your Achievements
        <span
          v-if="data"
          class="text-body-2 text-grey500 font-weight-medium"
        >· {{ data.earned }} of {{ data.badges.length }}</span>
      </p>
      <v-btn
        v-if="data"
        variant="text"
        color="primaryStrong"
        class="text-none font-weight-bold"
        @click="showAll = true"
      >
        See all
      </v-btn>
    </div>

    <v-skeleton-loader
      v-if="!data"
      type="avatar@6"
      class="bg-transparent"
    />
    <template v-else>
      <p
        v-if="next"
        class="ma-0 text-body-2 text-grey700"
      >
        Next: <b>{{ next.name }} · {{ display.tier(next.tier).name }}</b>, {{ next.goal - next.value }} more {{ next.unit }}
      </p>
      <div class="d-flex flex-wrap ga-5">
        <div
          v-for="item in families"
          :key="item.family"
          class="d-flex flex-column align-center ga-2 badge-item"
        >
          <v-progress-circular
            :model-value="item.progress"
            :size="smAndUp ? 64 : 54"
            :width="4"
            :color="item.best ? display.tier(item.best.tier).color : 'grey300'"
            bg-color="grey100"
          >
            <span
              class="badge-emoji"
              :class="{ 'badge-locked': !item.best }"
              aria-hidden="true"
            >{{ display.family(item.family) }}</span>
          </v-progress-circular>
          <span
            class="text-caption text-center font-weight-bold"
            :class="item.best ? 'text-grey800' : 'text-grey500'"
          >{{ item.title }}</span>
          <span
            class="text-caption text-center text-grey500 badge-sub"
          >{{ item.best ? display.tier(item.best.tier).name : item.next ? `${item.next.value}/${item.next.goal}` : '' }}</span>
        </div>
      </div>
    </template>

    <common-modal-base
      v-model:show-dialog="showAll"
      title="All badges"
    >
      <v-list
        density="compact"
        class="pa-0"
      >
        <v-list-item
          v-for="badge in data?.badges ?? []"
          :key="badge.code"
          class="px-1"
        >
          <template #prepend>
            <span
              class="badge-emoji-sm mr-3"
              :class="{ 'badge-locked': !badge.earned }"
            >{{ display.family(badge.family) }}</span>
          </template>
          <v-list-item-title class="text-body-2 font-weight-bold">
            {{ badge.name }} · <span :style="{ color: display.tier(badge.tier).color }">{{ display.tier(badge.tier).name }}</span>
          </v-list-item-title>
          <v-list-item-subtitle class="text-caption">
            {{ badge.earned ? 'Earned' : `${Math.min(badge.value, badge.goal)} of ${badge.goal} ${badge.unit}` }}
          </v-list-item-subtitle>
          <template #append>
            <v-icon
              v-if="badge.earned"
              color="success500"
            >
              mdi-check-circle
            </v-icon>
          </template>
        </v-list-item>
      </v-list>
    </common-modal-base>

    <!-- The unlock moment: once per new badge, never blocking. -->
    <v-snackbar
      v-model="showUnlock"
      :timeout="7000"
      location="top"
      color="inverseSurfaceStrong"
      rounded="xl"
    >
      <div class="d-flex align-center ga-3">
        <span class="badge-emoji">🎉</span>
        <div>
          <div class="text-body-1 font-weight-bold">
            New badge: {{ unlocked?.name }} · {{ unlocked ? display.tier(unlocked.tier).name : '' }}
          </div>
          <div class="text-caption">
            {{ unlockedMore > 0 ? `and ${unlockedMore} more · ` : '' }}Keep going!
          </div>
        </div>
      </div>
      <template #actions>
        <v-btn
          variant="text"
          color="primary"
          @click="showUnlock = false"
        >
          Nice
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script setup lang="ts">
import { useDisplay } from 'vuetify'
import type { BadgeDTO, BadgesDTO } from '@/types'

const { smAndUp } = useDisplay()
const display = useLeaderboardDisplay()
const { getBadges, markBadgesSeen } = useLeaderboard()

const titles: Record<string, string> = {
  'school-guide': 'School Guide',
  'exam-geek': 'Exam Geek',
  'forum-helper': 'Forum Helper',
  'content-creator': 'Content Creator',
  'quiz-master': 'Quiz Master',
  'top-scorer': 'Top Scorer',
}

const data = ref<BadgesDTO | null>(null)
const showAll = ref(false)
const showUnlock = ref(false)
const unlocked = ref<BadgeDTO | null>(null)
const unlockedMore = ref(0)

const next = computed(() => data.value?.badges.find(b => b.code === data.value?.nextCode) ?? null)

/** One medallion per family: its best earned tier, with a ring for the next one. The nearest badge first. */
const families = computed(() => {
  const list = Object.keys(titles).map((family) => {
    const tiers = (data.value?.badges ?? []).filter(b => b.family === family).sort((a, b) => a.tier - b.tier)
    const best = [...tiers].reverse().find(b => b.earned) ?? null
    const upcoming = tiers.find(b => !b.earned) ?? null
    const progress = upcoming ? Math.min(100, Math.round((upcoming.value / Math.max(upcoming.goal, 1)) * 100)) : 100
    return { family, title: titles[family]!, best, next: upcoming, progress }
  })
  return list.sort((a, b) => Number(b.next?.code === data.value?.nextCode) - Number(a.next?.code === data.value?.nextCode))
})

onMounted(async () => {
  const response = await getBadges()
  if (!response.succeeded || !response.data) return
  data.value = response.data
  const fresh = response.data.badges.filter(b => b.isNew)
  if (fresh.length) {
    unlocked.value = fresh.sort((a, b) => b.tier - a.tier)[0]!
    unlockedMore.value = fresh.length - 1
    showUnlock.value = true
    markBadgesSeen()
  }
})
</script>

<style scoped>
.badge-item {
  width: 84px;
}
.badge-emoji {
  font-size: 26px;
  line-height: 1;
}
.badge-emoji-sm {
  font-size: 22px;
}
.badge-locked {
  filter: grayscale(1);
  opacity: 0.45;
}
.badge-sub {
  margin-top: -6px;
}
</style>
