<template>
  <v-card
    rounded="xl"
    border
    elevation="0"
    class="pa-5"
  >
    <h2 class="text-body-1 font-weight-heavy text-brandNavy mb-3">
      About this quiz
    </h2>
    <dl class="about-list text-body-1">
      <template
        v-for="item in items"
        :key="item.label"
      >
        <dt class="text-grey500">
          {{ item.label }}
        </dt>
        <dd class="text-grey900 font-weight-semibold">
          <nuxt-link
            v-if="item.to"
            :to="item.to"
            :rel="item.rel"
            class="about-link text-grey900 text-decoration-none"
          >
            {{ item.value }}
          </nuxt-link>
          <template v-else>
            {{ item.value }}
          </template>
        </dd>
      </template>
    </dl>
  </v-card>
</template>

<script setup lang="ts">
import type { ExamDetaiDTO } from '@/types'

const props = defineProps<{
  exam: ExamDetaiDTO
}>()

// Board, level, subject and quiz type open the QuizHub list narrowed down to them, at its own URL
// (/search/exam/cambridge/igcse/0625-physics), worked out in the server's render.
const { links } = useSearchLinks<'board' | 'level' | 'subject' | 'examType'>(() => {
  const { section, base, lesson, azmoon_type } = props.exam
  if (!section) return {}
  const board = { type: 'quizhub', section }
  const level = base ? { ...board, base } : null
  const subject = level && lesson ? { ...level, lesson } : null
  return { board, level, subject, examType: azmoon_type ? { ...(subject ?? level ?? board), exam_type: azmoon_type } : null }
})

// Only facts the quiz actually has: an empty field leaves its row out instead of printing "-".
// (The year filter is not offered for exams in the search yet, so it stays plain text.)
const items = computed(() => {
  const exam = props.exam
  return [
    { label: 'Board', value: exam.section_title?.trim(), to: links.value.board },
    { label: 'Level', value: exam.base_title?.trim(), to: links.value.level },
    { label: 'Subject', value: exam.lesson_title?.trim(), to: links.value.subject },
    {
      label: 'Quiz type',
      value: exam.azmoon_type_title?.trim(),
      to: links.value.examType,
      // A filter of the subject's list, not a page of its own for search engines.
      rel: 'nofollow',
    },
    { label: 'Negative marking', value: exam.negative_point ? 'Yes' : 'No' },
    { label: 'Year', value: exam.edu_year?.trim() },
  ].filter(item => item.value)
})
</script>

<style scoped>
.about-list {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px 20px;
}
.about-link:hover,
.about-link:focus-visible {
  color: rgb(var(--v-theme-generalSearchQuiz)) !important;
  text-decoration: underline !important;
}
</style>
