<template>
  <div
    class="lb-row d-flex align-center ga-3 px-3 py-2 rounded-lg"
    :class="{ 'lb-row-me': person.isMe }"
  >
    <span
      class="lb-rank text-body-2 font-weight-bold text-center"
      :class="inZone ? 'text-primaryStrong' : 'text-grey500'"
    >{{ person.rank }}</span>
    <leaderboard-avatar
      :person="person"
      :size="36"
    />
    <div class="flex-grow-1 min-w-0">
      <div class="text-body-2 font-weight-bold text-grey900 text-truncate">
        {{ person.name }}<span
          v-if="person.isMe"
          class="text-grey500 font-weight-regular"
        > · you</span>
      </div>
      <div class="text-caption text-grey500">
        Level {{ person.level }}
      </div>
    </div>
    <span
      v-for="code in person.badges"
      :key="code"
      class="lb-badge d-none d-sm-inline"
      :title="code"
    >{{ family(familyOf(code)) }}</span>
    <span class="text-body-2 font-weight-bold text-grey900 text-no-wrap">{{ xp(person.xp) }}</span>
  </div>
</template>

<script setup lang="ts">
import type { LeaderboardPersonDTO } from '@/types'

defineProps<{ person: LeaderboardPersonDTO, inZone?: boolean }>()

const { family, familyOf, xp } = useLeaderboardDisplay()
</script>

<style scoped>
.lb-rank {
  width: 28px;
  flex: none;
}
.lb-row-me {
  background: rgb(var(--v-theme-primary100));
  outline: 1px solid rgb(var(--v-theme-primary));
}
.lb-badge {
  font-size: 18px;
}
.min-w-0 {
  min-width: 0;
}
</style>
