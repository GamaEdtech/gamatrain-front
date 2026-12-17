<template>
  <v-card
    flat
    rounded="lg"
    border
    tag="section"
    class="pa-4 your-place"
    to="/leader-board"
    aria-label="Your place this week"
  >
    <div class="d-flex align-center ga-3">
      <span class="your-place__emoji">{{ me.group ? display.group(me.group.name) : '🏁' }}</span>
      <div class="flex-grow-1 min-w-0">
        <template v-if="me.group">
          <p class="ma-0 text-subtitle-1 font-weight-bold text-grey900">
            #{{ me.group.rank }} in the {{ me.group.name }} group
            <v-chip
              v-if="me.group.inZone"
              size="x-small"
              color="primaryStrong"
              variant="tonal"
              class="font-weight-bold ml-1"
            >
              🏅 badge zone
            </v-chip>
          </p>
          <p class="ma-0 text-body-2 text-grey600">
            <template v-if="me.group.xpToNext">
              <b class="text-grey900">{{ me.group.xpToNext }} XP</b> to #{{ me.group.rank - 1 }} ·
            </template>
            <template v-else-if="me.group.rank === 1">
              You lead the group ·
            </template>
            top {{ me.group.zoneSize }} earn a badge · {{ display.timeLeft(me.endsAt) }} left
          </p>
        </template>
        <template v-else>
          <p class="ma-0 text-subtitle-1 font-weight-bold text-grey900">
            Join this week's race
          </p>
          <p class="ma-0 text-body-2 text-grey600">
            Your first XP this week puts you in a group of 30 learners like you.
          </p>
        </template>
      </div>
      <v-icon color="grey400">
        md:chevron_right
      </v-icon>
    </div>

    <v-progress-linear
      v-if="me.group"
      :model-value="groupPercent"
      color="primary"
      bg-color="grey200"
      height="6"
      rounded
      class="mt-3"
      aria-hidden="true"
    />

    <div class="d-flex flex-wrap ga-4 mt-3 text-caption text-grey600">
      <span><b class="text-grey900">{{ me.weekXp.toLocaleString('en-US') }}</b> XP this week</span>
      <span><b class="text-grey900">{{ me.bestWeekXp.toLocaleString('en-US') }}</b> best week</span>
      <span v-if="me.percentile">Top {{ me.percentile }}% of everyone</span>
    </div>

    <v-btn
      v-if="!me.group"
      to="/search/exam"
      color="primary"
      rounded="lg"
      class="text-none font-weight-bold mt-3"
      @click.stop
    >
      Take an online exam
    </v-btn>
  </v-card>
</template>

<script setup lang="ts">
import type { LeaderboardMeDTO } from '@/types'

const props = defineProps<{ me: LeaderboardMeDTO }>()
const display = useLeaderboardDisplay()

/** How high in the group: first place fills the bar. */
const groupPercent = computed(() => {
  const g = props.me.group
  if (!g || g.members <= 1) return 100
  return Math.round(((g.members - g.rank) / (g.members - 1)) * 100)
})
</script>

<style scoped>
.your-place {
  border-color: rgb(var(--v-theme-borderSubtle)) !important;
}
.your-place__emoji {
  font-size: 30px;
  line-height: 1;
}
.min-w-0 {
  min-width: 0;
}
</style>
