<template>
  <div class="practice-explain">
    <div class="d-flex align-center ga-2 mb-2">
      <v-icon color="red-lighten-2">
        md:lightbulb
      </v-icon>
      <div class="text-subtitle-1 font-weight-bold">
        Not quite: the answer is {{ LETTERS[rightIndex] ?? '' }}
      </div>
    </div>
    <div
      v-if="rightOption?.text"
      class="practice-explain__answer mb-2"
    >
      <span class="font-weight-bold mr-1">{{ LETTERS[rightIndex] }}.</span>
      <span v-html="rightOption.text" />
    </div>
    <img
      v-else-if="rightOption?.image"
      :src="rightOption.image"
      alt="The right answer"
      class="practice-explain__option-image mb-2"
    >
    <div
      v-if="result.explanation"
      class="text-body-2 practice-explain__why"
      v-html="result.explanation"
    />
    <img
      v-if="result.explanationImage"
      :src="result.explanationImage"
      alt="Explanation"
      class="practice-explain__image mt-2"
      role="button"
      @click="emit('zoom', result.explanationImage!)"
    >
    <div class="text-caption mt-2 practice-explain__hint">
      You'll see this question again in a later round.
    </div>
    <div class="d-flex justify-end mt-3">
      <v-btn
        color="amber"
        variant="flat"
        class="font-weight-bold text-none"
        append-icon="md:arrow_forward"
        autofocus
        @click="emit('next')"
      >
        Got it
      </v-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PracticeAnswerResultDTO, PracticeQuestionDTO } from '@/types'

const props = defineProps<{ result: PracticeAnswerResultDTO, question: PracticeQuestionDTO }>()
const emit = defineEmits<{ next: [], zoom: [src: string] }>()
const LETTERS = ['A', 'B', 'C', 'D']
const rightIndex = computed(() => props.question.options.findIndex(o => o.number === props.result.correctChoice))
const rightOption = computed(() => props.question.options[rightIndex.value])
</script>

<style scoped>
.practice-explain__answer {
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(46, 158, 91, 0.35);
  border: 1px solid #7be0a5;
}
.practice-explain__answer :deep(p), .practice-explain__why :deep(p) { margin: 0 0 4px; }
.practice-explain__why { max-height: 180px; overflow-y: auto; opacity: 0.92; }
.practice-explain__why :deep(img) { max-width: 100%; background: #fff; border-radius: 6px; }
.practice-explain__image, .practice-explain__option-image { max-width: 100%; max-height: 140px; border-radius: 8px; background: #fff; cursor: zoom-in; }
.practice-explain__hint { opacity: 0.7; }
</style>
