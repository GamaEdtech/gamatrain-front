<template>
  <div class="practice-question">
    <div class="d-flex align-center flex-wrap ga-2 mb-1">
      <div
        v-if="total"
        class="practice-question__count"
      >
        <svg
          viewBox="0 0 36 36"
          class="practice-question__ring"
          aria-hidden="true"
        >
          <circle
            cx="18"
            cy="18"
            r="15"
            class="practice-question__ring-bg"
          />
          <circle
            :key="question.id"
            cx="18"
            cy="18"
            r="15"
            class="practice-question__ring-fg"
          />
        </svg>
        <span>Question {{ (index ?? 0) + 1 }} / {{ total }}</span>
      </div>
      <v-chip
        v-if="question.isBoss"
        color="amber"
        variant="flat"
        size="x-small"
        class="font-weight-bold"
      >
        Boss question · ×2 XP
      </v-chip>
      <v-chip
        v-if="question.isReview"
        color="light-blue-lighten-3"
        variant="flat"
        size="x-small"
        class="font-weight-bold"
      >
        <v-icon
          start
          size="x-small"
        >
          md:replay
        </v-icon>
        Second chance
      </v-chip>
    </div>
    <div
      v-if="question.title"
      class="text-caption text-white practice-question__title"
      v-html="question.title"
    />
    <div
      class="text-subtitle-1 font-weight-bold practice-question__text"
      v-html="question.text"
    />
    <div
      v-if="question.image"
      class="practice-question__image mt-2"
      role="button"
      tabindex="0"
      aria-label="Zoom the image"
      @click="emit('zoom', question.image!)"
      @keydown.enter="emit('zoom', question.image!)"
    >
      <img
        :src="question.image"
        alt="Question image"
      >
      <v-icon
        size="small"
        class="practice-question__zoom"
      >
        md:zoom_in
      </v-icon>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PracticeQuestionDTO } from '@/types'

// The ring drains over 10 seconds: the window for the speed bonus.
defineProps<{ question: PracticeQuestionDTO, index?: number, total?: number }>()
const emit = defineEmits<{ zoom: [src: string] }>()
</script>

<style scoped>
.practice-question__title { opacity: 0.75; }
.practice-question__title :deep(p), .practice-question__text :deep(p) { margin: 0 0 4px; }
.practice-question__text :deep(img) { max-width: 100%; height: auto; background: #fff; border-radius: 6px; }
.practice-question__image {
  position: relative;
  display: flex;
  justify-content: center;
  cursor: zoom-in;
}
.practice-question__image img {
  max-height: 150px;
  max-width: 100%;
  border-radius: 8px;
  background: #fff;
}
.practice-question__count {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.9;
}
.practice-question__ring { width: 20px; height: 20px; rotate: -90deg; }
.practice-question__ring-bg { fill: none; stroke: rgba(255, 255, 255, 0.2); stroke-width: 5; }
.practice-question__ring-fg {
  fill: none;
  stroke: #ffd54f;
  stroke-width: 5;
  stroke-linecap: round;
  stroke-dasharray: 94.25;
  animation: practice-ring 10s linear forwards;
}
@keyframes practice-ring {
  from { stroke-dashoffset: 0; }
  to { stroke-dashoffset: 94.25; stroke: rgba(255, 255, 255, 0.35); }
}
@media (prefers-reduced-motion: reduce) {
  .practice-question__ring { display: none; }
}
.practice-question__zoom { position: absolute; right: 6px; bottom: 6px; color: #333; }
</style>
