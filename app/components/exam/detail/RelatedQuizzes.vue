<template>
  <section
    v-if="loading || quizzes.length"
    aria-labelledby="exam-related-title"
  >
    <h2
      id="exam-related-title"
      class="gama-detail-section-title font-weight-heavy text-brandNavy"
    >
      More {{ subject || 'related' }} quizzes
    </h2>
    <p class="text-body-1 text-grey500 mt-1 mb-4">
      Keep going with the next unit.
    </p>

    <v-row dense>
      <template v-if="loading">
        <v-col
          v-for="index in 4"
          :key="index"
          cols="6"
          md="3"
        >
          <v-skeleton-loader
            type="card"
            height="128"
            class="rounded-xl"
          />
        </v-col>
      </template>
      <v-col
        v-for="quiz in quizzes"
        v-else
        :key="quiz.id"
        cols="6"
        md="3"
      >
        <v-card
          :to="contentPath('exam', quiz.id, quiz.title_url)"
          rounded="xl"
          border
          elevation="0"
          class="pa-4 pb-3 h-100 d-flex flex-column"
        >
          <div class="d-flex align-center ga-3 mb-3">
            <span
              class="quiz-icon d-flex align-center justify-center flex-shrink-0 rounded-lg bg-generalSearchQuizActive"
              aria-hidden="true"
            >
              <v-icon
                color="generalSearchQuiz"
                size="20"
              >md:quiz</v-icon>
            </span>
            <span
              v-if="Number(quiz.tests_num)"
              class="text-caption font-weight-medium text-grey500"
            >{{ quiz.tests_num }} questions</span>
          </div>
          <span class="text-body-1 font-weight-bold text-brandNavy two-lines">{{ formatRelatedQuizTitle(quiz.title) }}</span>
        </v-card>
      </v-col>
    </v-row>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{
  id: string
  /** The subject's name for the heading, e.g. "Mathematics 5". */
  subject?: string
}>()

// The same request as the page's other related rows (one call, server-rendered so the links reach crawlers).
// The recommendation already leaves the quiz itself out; the filter is a safety net.
const { data: related, status } = useRelatedContent('exam', () => props.id)
const quizzes = computed(() =>
  (related.value?.exams ?? []).filter(exam => String(exam.id) !== String(props.id)).slice(0, 8),
)
const loading = computed(() => status.value === 'pending' || status.value === 'idle')

// The topical quizzes' names end with "| Biology online practice" (any subject): the card already says it is a quiz.
const formatRelatedQuizTitle = (title: string) =>
  title.replace(/\s*[|:–—-]\s*[\p{L}&,. ]+?\s+online\s+practice[.!]?\s*$/iu, '').trim() || title.trim() || 'Quiz'
</script>

<style scoped>
.quiz-icon {
  width: 40px;
  height: 40px;
}
.two-lines {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
