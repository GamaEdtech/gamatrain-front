<template>
  <v-dialog
    :model-value="modelValue"
    max-width="460"
    scrollable
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl">
      <v-card-title class="d-flex align-center pt-4 px-5">
        <div>
          <div class="text-h6 font-weight-bold">
            This week's top players
          </div>
          <div class="text-caption text-medium-emphasis">
            XP earned since Monday. A new race every week.
          </div>
        </div>
        <v-spacer />
        <v-btn
          icon="md:close"
          variant="text"
          aria-label="Close"
          @click="emit('update:modelValue', false)"
        />
      </v-card-title>
      <v-card-text class="px-3 pb-4">
        <v-skeleton-loader
          v-if="!board"
          type="list-item@6"
        />
        <div
          v-else-if="!board.entries.length"
          class="text-body-2 text-medium-emphasis text-center py-6"
        >
          Nobody has played this week yet. Be the first!
        </div>
        <v-list
          v-else
          density="comfortable"
        >
          <v-list-item
            v-for="entry in board.entries"
            :key="entry.rank"
            :class="{ 'practice-board__me': entry.isMe }"
            rounded="lg"
          >
            <template #prepend>
              <div
                class="practice-board__rank mr-3"
                :class="`practice-board__rank--${entry.rank}`"
              >
                {{ entry.rank }}
              </div>
            </template>
            <v-list-item-title class="font-weight-bold">
              {{ entry.name }}<span v-if="entry.isMe"> (you)</span>
            </v-list-item-title>
            <template #append>
              <span class="font-weight-bold">{{ entry.xp.toLocaleString() }} XP</span>
            </template>
          </v-list-item>
        </v-list>
        <div
          v-if="board && !board.myRank"
          class="text-caption text-medium-emphasis text-center mt-2"
        >
          {{ board.myXp ? `You have ${board.myXp} XP this week. Keep going to make the top 20!` : 'Play a round to join this week\'s race.' }}
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { PracticeLeaderboardDTO } from '@/types'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
const api = usePractice()
const board = ref<PracticeLeaderboardDTO | null>(null)

watch(() => props.modelValue, async (open) => {
  if (!open)
    return
  board.value = null
  board.value = (await api.getLeaderboard()).data ?? { weekStart: '', entries: [], myRank: null, myXp: 0 }
}, { immediate: true })
</script>

<style scoped>
.practice-board__me { background: rgba(255, 193, 7, 0.15); }
.practice-board__rank {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  background: #eeeeee;
}
.practice-board__rank--1 { background: #ffd54f; }
.practice-board__rank--2 { background: #e0e0e0; }
.practice-board__rank--3 { background: #ffccbc; }
</style>
