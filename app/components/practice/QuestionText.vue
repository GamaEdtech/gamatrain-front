<template>
  <div class="practice-question">
    <div class="d-flex align-center flex-wrap ga-2 mb-1">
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

defineProps<{ question: PracticeQuestionDTO }>()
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
.practice-question__zoom { position: absolute; right: 6px; bottom: 6px; color: #333; }
</style>
