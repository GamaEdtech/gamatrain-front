<template>
  <v-card
    rounded="xl"
    class="practice-results pa-6 text-center"
    :style="{ '--card': world.card }"
    elevation="6"
  >
    <img
      src="/game/practice/mascot.gif"
      alt="Gamatrain's robot waving"
      width="96"
      height="96"
      class="practice-results__mascot"
    >
    <div class="practice-results__stars mb-2">
      <v-icon
        v-for="n in 3"
        :key="n"
        :color="n <= stars ? 'amber' : 'rgba(255,255,255,.25)'"
        :size="n === 2 ? 64 : 48"
        class="practice-results__star"
        :style="{ animationDelay: `${n * 0.18}s` }"
      >
        md:star
      </v-icon>
    </div>
    <div class="text-h4 font-weight-black">
      {{ title }}
    </div>
    <div class="text-body-1 practice-results__muted mb-5">
      {{ summary.correct }} of {{ summary.answered }} right<span v-if="summary.bestCombo >= 3"> · best combo {{ summary.bestCombo }}</span>
    </div>

    <div class="d-flex justify-center flex-wrap ga-3 mb-5">
      <div class="practice-results__stat">
        <div class="text-h5 font-weight-black text-amber">
          +{{ (summary.xp + summary.perfectBonus).toLocaleString() }}
        </div>
        <div class="text-caption">
          XP this round
        </div>
      </div>
      <div class="practice-results__stat">
        <div class="text-h5 font-weight-black">
          {{ summary.level }}
        </div>
        <div class="text-caption">
          Level
        </div>
      </div>
      <div class="practice-results__stat">
        <div class="text-h5 font-weight-black">
          <v-icon
            color="deep-orange"
            size="24"
          >
            md:local_fire_department
          </v-icon>
          {{ profile?.streak ?? 0 }}
        </div>
        <div class="text-caption">
          Day streak
        </div>
      </div>
    </div>

    <v-alert
      v-if="summary.perfect"
      color="amber"
      variant="tonal"
      class="mb-4 text-left"
      icon="md:diamond"
    >
      Perfect round! +{{ summary.perfectBonus }} bonus XP
    </v-alert>

    <div
      v-if="summary.newBadges.length"
      class="mb-5"
    >
      <div class="text-overline">
        New badge{{ summary.newBadges.length > 1 ? 's' : '' }}
      </div>
      <div class="d-flex justify-center flex-wrap ga-2">
        <v-chip
          v-for="badge in summary.newBadges"
          :key="badge.code"
          color="amber"
          variant="flat"
          size="large"
          prepend-icon="md:emoji_events"
          class="font-weight-bold practice-results__badge"
        >
          {{ badge.name }}
        </v-chip>
      </div>
    </div>

    <div
      v-if="profile && !profile.today.goalMet"
      class="mb-5"
    >
      <v-progress-linear
        :model-value="goalPercent"
        color="amber"
        bg-color="rgba(255,255,255,.2)"
        height="10"
        rounded
      />
      <div class="text-caption mt-1 practice-results__muted">
        {{ Math.max(1, Math.ceil((profile.today.goalSeconds - profile.today.seconds) / 60)) }} more minute(s) for today's goal
      </div>
    </div>

    <div class="d-flex flex-wrap justify-center ga-2">
      <v-btn
        color="amber"
        size="large"
        variant="flat"
        class="font-weight-black text-none"
        prepend-icon="md:replay"
        autofocus
        @click="emit('again')"
      >
        Next round
      </v-btn>
      <v-btn
        size="large"
        variant="tonal"
        color="white"
        class="text-none"
        @click="emit('home')"
      >
        Done for now
      </v-btn>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { PracticeProfileDTO, PracticeRoundSummaryDTO } from '@/types'

const props = defineProps<{ summary: PracticeRoundSummaryDTO, profile: PracticeProfileDTO | null, theme: string }>()
const emit = defineEmits<{ again: [], home: [] }>()

const world = computed(() => worldFor(props.theme))
const ratio = computed(() => (props.summary.answered ? props.summary.correct / props.summary.answered : 0))
const stars = computed(() => (ratio.value >= 0.9 ? 3 : ratio.value >= 0.6 ? 2 : props.summary.answered ? 1 : 0))
const title = computed(() => ['Round done', 'Good effort!', 'Great round!', 'Outstanding!'][stars.value])
const goalPercent = computed(() => (props.profile ? Math.min(100, Math.round((props.profile.today.seconds / Math.max(1, props.profile.today.goalSeconds)) * 100)) : 0))
</script>

<style scoped>
.practice-results { color: #fff; background: var(--card) !important; }
.practice-results__mascot { display: block; margin: -8px auto 0; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.35)); }
.practice-results__muted { opacity: 0.8; }
.practice-results__stat {
  min-width: 110px;
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.08);
}
.practice-results__star { animation: practice-star 0.5s ease-out both; }
.practice-results__badge { animation: practice-star 0.5s ease-out 0.6s both; }
@keyframes practice-star {
  from { transform: scale(0) rotate(-30deg); opacity: 0; }
  to { transform: scale(1) rotate(0); opacity: 1; }
}
</style>
