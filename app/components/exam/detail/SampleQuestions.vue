<template>
  <section
    v-if="questions.length"
    aria-labelledby="exam-samples-title"
  >
    <h2
      id="exam-samples-title"
      class="gama-detail-section-title font-weight-heavy text-brandNavy"
    >
      Sample questions from {{ subject }}
    </h2>
    <p class="text-body-1 text-grey500 mt-1 mb-2">
      The first {{ questions.length }} of {{ total || questions.length }} questions. Pick an answer to check it right here.
    </p>
    <v-divider
      color="primary"
      :thickness="2"
      :opacity="1"
      class="mb-4"
      aria-hidden="true"
    />

    <ol class="sample-list d-flex flex-column ga-3 pa-0">
      <li
        v-for="(question, index) in questions"
        :key="question.id"
      >
        <v-card
          rounded="xl"
          border
          elevation="0"
          class="pa-4 pa-sm-5"
        >
          <exam-detail-sample-question
            :question="question"
            :number="index + 1"
          />
        </v-card>
      </li>
    </ol>

    <!-- A short action on the button; what it gives sits beside it (below it on a phone), so nothing has to wrap. -->
    <div
      v-if="canStart"
      class="d-flex flex-column flex-sm-row align-sm-center ga-2 ga-sm-4 mt-4"
    >
      <v-btn
        color="primary"
        size="large"
        rounded="lg"
        class="text-none"
        prepend-icon="md:play_arrow"
        @click="startExam"
      >
        Start the full test
      </v-btn>
      <span class="text-body-2 text-medium-emphasis">
        <template v-if="total">{{ total }} questions · </template>see your score and rank
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ExamSampleQuestionDTO } from '@/types'

const props = defineProps<{
  examId: string
  questions: ExamSampleQuestionDTO[]
  /** What the questions come from, e.g. "Accounting 0452/11 Oct Nov 2024". */
  subject: string
  total: number
  canStart: boolean
}>()

const { startExam } = useExamStart(() => props.examId)
</script>

<style scoped>
.sample-list {
  list-style: none;
}
</style>
