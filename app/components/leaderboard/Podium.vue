<template>
  <div class="lb-podium d-flex align-end justify-center ga-3 ga-sm-6">
    <div
      v-for="slot in slots"
      :key="slot.place"
      class="d-flex flex-column align-center"
      :class="`lb-place-${slot.place}`"
    >
      <template v-if="slot.person">
        <span
          v-if="slot.place === 1"
          class="lb-crown"
          aria-hidden="true"
        >👑</span>
        <leaderboard-avatar
          :person="slot.person"
          :size="slot.place === 1 ? 76 : 60"
          class="lb-podium-avatar"
        />
        <div class="text-body-2 font-weight-bold text-white text-center text-truncate mt-2 lb-podium-name">
          {{ slot.person.name }}
        </div>
        <div class="text-caption font-weight-bold text-primary">
          {{ xp(slot.person.xp) }}
        </div>
      </template>
      <div
        class="lb-step d-flex align-center justify-center mt-2 rounded-t-lg"
        :style="{ height: `${slot.height}px` }"
      >
        <span class="text-h5 font-weight-black">{{ slot.place }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LeaderboardPersonDTO } from '@/types'

const props = defineProps<{ people: LeaderboardPersonDTO[] }>()
const { xp } = useLeaderboardDisplay()

const slots = computed(() => [
  { place: 2, person: props.people[1], height: 64 },
  { place: 1, person: props.people[0], height: 92 },
  { place: 3, person: props.people[2], height: 48 },
])
</script>

<style scoped>
.lb-podium > div {
  width: 30%;
  max-width: 150px;
}
.lb-podium-name {
  max-width: 100%;
}
.lb-crown {
  font-size: 26px;
  margin-bottom: -6px;
}
.lb-podium-avatar {
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.85);
}
.lb-step {
  width: 100%;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}
.lb-place-1 .lb-step {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-brandNavy));
}
</style>
