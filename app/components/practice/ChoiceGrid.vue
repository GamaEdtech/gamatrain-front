<template>
  <div class="practice-choices mt-3">
    <v-btn
      v-for="(option, index) in options"
      :key="option.number"
      variant="flat"
      class="practice-choices__btn text-none justify-start"
      :class="`practice-choices__btn--${states[index] ?? 'idle'}`"
      :min-height="option.image ? 96 : 48"
      height="auto"
      :disabled="disabled && (states[index] ?? 'idle') === 'idle'"
      :aria-label="`Answer ${LETTERS[index]}`"
      @click="emit('pick', index)"
    >
      <span class="practice-choices__letter">{{ LETTERS[index] }}</span>
      <img
        v-if="option.image"
        :src="option.image"
        :alt="`Answer ${LETTERS[index]}`"
        class="practice-choices__image"
      >
      <span
        v-if="option.text"
        class="practice-choices__text"
        v-html="option.text"
      />
    </v-btn>
  </div>
</template>

<script setup lang="ts">
import type { PracticeOptionDTO } from '@/types'

defineProps<{ options: PracticeOptionDTO[], states: ('idle' | 'right' | 'wrong')[], disabled: boolean }>()
const emit = defineEmits<{ pick: [index: number] }>()
const LETTERS = ['A', 'B', 'C', 'D']
</script>

<style scoped>
.practice-choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
@media (max-width: 420px) {
  .practice-choices { grid-template-columns: 1fr; }
}
.practice-choices__btn {
  background: rgba(255, 255, 255, 0.1) !important;
  color: #fff !important;
  border: 1px solid rgba(255, 255, 255, 0.28);
  padding: 8px 10px !important;
  white-space: normal;
  text-align: left;
  letter-spacing: normal;
}
.practice-choices__btn--right { background: #2e9e5b !important; border-color: #7be0a5; }
.practice-choices__btn--wrong { background: #c0392b !important; border-color: #f1948a; }
.practice-choices__btn :deep(.v-btn__content) { white-space: normal; justify-content: flex-start; width: 100%; gap: 8px; }
.practice-choices__letter {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.3);
  font-weight: 800;
  font-size: 0.8rem;
}
.practice-choices__text { line-height: 1.25; }
.practice-choices__text :deep(p) { margin: 0; }
.practice-choices__image { height: 80px; border-radius: 6px; background: #fff; }
</style>
