<template>
  <v-container
    v-if="contentData"
    class="exam-details d-flex flex-column mt-16 pb-0"
  >
    <lazy-widgets-breadcrumb
      flush
      background-color="transparent"
      :breads="breads"
    />

    <!-- One grid so the side column runs the full height on desktop (no gap under the title), while a phone
         still reads: title, download card, sample questions, about. -->
    <div class="exam-layout mt-4">
      <div class="exam-head">
        <h1 class="gama-detail-title font-weight-heavy text-brandNavy mb-3">
          {{ seo.heading }}
        </h1>

        <v-row
          dense
          class="facts mt-5 mb-4"
        >
          <v-col
            v-for="(fact, index) in facts"
            :key="fact.label"
            :cols="factColsXs(index)"
            sm
          >
            <v-card
              rounded="lg"
              border
              elevation="0"
              class="px-3 px-lg-4 py-2 py-sm-3 h-100"
            >
              <p class="exam-fact-value text-subtitle-1 text-lg-h6 font-weight-heavy text-no-wrap text-brandNavy">
                {{ fact.value }}
              </p>
              <div
                v-if="fact.level"
                class="level-bars d-flex ga-1 mt-1"
                aria-hidden="true"
              >
                <span
                  v-for="step in 3"
                  :key="step"
                  class="rounded-pill"
                  :class="step <= fact.level ? 'bg-primary' : 'bg-grey200'"
                />
              </div>
              <p class="text-caption font-weight-medium text-grey500 mt-1">
                {{ fact.label }}
              </p>
            </v-card>
          </v-col>
        </v-row>
      </div>

      <div class="exam-side d-md-flex flex-column ga-4">
        <exam-detail-action-card
          :id="contentData.id"
          class="exam-side__action"
          :title="contentData.title"
          :title-url="contentData.title_url"
          :participation="contentData.price?.participation"
          :has-finished="hasFinished"
          @share="openShare = true"
          @report="openCrashReport = true"
        />
        <exam-detail-about-card :exam="contentData" />
        <exam-detail-topics-card :exam="contentData" />
      </div>

      <div class="exam-main d-flex flex-column ga-6">
        <exam-detail-sample-questions
          :exam-id="contentData.id"
          :questions="contentData.sampleQuestions"
          :subject="seoSubject"
          :total="Number(contentData.tests_num) || 0"
          :can-start="!!contentData.price?.participation"
          :has-finished="hasFinished"
        />
        <exam-detail-reviews
          :exam-id="contentData.id"
          :initial="reviews"
        >
          <template #before-heading>
            <div class="d-flex align-center ga-3 ga-sm-5">
              <v-avatar
                :image="contentData.avatar || '/images/member/avatar.svg'"
                size="40"
                class="flex-shrink-0"
              />
              <div class="exam-contributor-info flex-grow-1 text-body-1 text-grey600">
                Made by <b class="text-grey900">{{ authorName }}</b>
                <p class="text-caption font-weight-medium text-grey500">
                  Updated {{ fromNowLocal(contentData.up_date) }}<template v-if="firstTopic">
                    · {{ firstTopic }}
                  </template>
                </p>
              </div>
              <common-follow-button
                :user-id="contentData.user_"
                class="flex-shrink-0"
              />
            </div>
          </template>
        </exam-detail-reviews>
        <v-card
          v-if="contentData.paper"
          :to="contentPath('paper', contentData.paper.id, contentData.paper.slug)"
          rounded="xl"
          border
          elevation="0"
          class="pa-4 d-flex align-center ga-3"
        >
          <v-icon
            color="primary"
            aria-hidden="true"
          >
            md:description
          </v-icon>
          <span class="text-body-1 text-grey700">
            {{ contentData.paper.isPastPaper ? 'Original past paper: ' : 'The same questions as a downloadable set: ' }}
            <b class="text-brandNavy">{{ contentData.paper.title }}</b>
            {{ contentData.paper.isPastPaper ? '(question paper and mark scheme)' : '' }}
          </span>
        </v-card>
      </div>
    </div>

    <lazy-exam-detail-related-quizzes
      :id="contentData.id"
      :subject="contentData.lesson_title?.trim()"
      class="mt-10"
    />

    <!-- After the exam and its related quizzes, so it never competes with starting an exam. -->
    <lazy-practice-banner
      hydrate-on-visible
      class="mt-10"
    />

    <!-- Past papers (`test`) and tutorials; quizzes already have their own row above. -->
    <div class="mt-6 mx-n4">
      <lazy-common-related-content
        :id="contentData.id"
        source="exam"
        :request="[`test`, `tutorial`]"
      />
    </div>

    <exam-detail-mobile-action-bar
      :id="contentData.id"
      :can-start="!!contentData.price?.participation"
      :has-finished="hasFinished"
    />

    <lazy-common-modal-base
      v-model:show-dialog="openCrashReport"
      title="Report a problem"
    >
      <lazy-common-modal-crash-report
        :id="contentData.id"
        type-crash-report="exam"
        @close="openCrashReport = false"
      />
    </lazy-common-modal-base>

    <lazy-common-modal-base
      v-model:show-dialog="openShare"
      title="Share"
    >
      <lazy-common-modal-share :title="contentData.title" />
    </lazy-common-modal-base>
  </v-container>
</template>

<script setup lang="ts">
import type { ExamUserDataExamDetaiDTO } from '@/types'

// The page's own Download / Start quiz bar takes the bottom of the screen on a phone; the site menu under it
// doubled the bars (about 140px) with links a reader doesn't need here.
definePageMeta({ hideBottomNav: true })

interface BreadCrumb {
  text: string
  disabled: boolean
  href: string
}

const route = useRoute()
const { getItemById } = useExam()
const { fromNowLocal } = useDateTime()

const breads = ref<BreadCrumb[]>([])
const openShare = ref(false)
const openCrashReport = ref(false)

const { data: contentData } = await useAsyncData(
  `exam-${route.params.id}`,
  async () => {
    try {
      const response = await getItemById(route.params.id as string)
      return response.status == 1 && response.data ? response.data : null
    }
    catch {
      return null
    }
  },
)

// The public review summary, rendered on the server so the structured data carries the rating (no token: cacheable).
const { getReviews } = useExamReviews()
const { data: reviews } = await useAsyncData(`exam-reviews-${route.params.id}`, () => getReviews(route.params.id as string, 1, true))

// showError inside the handler only lands in useAsyncData's error, so SSR answered 200 with an empty page.
// Throwing from setup makes Nuxt render the error page with a real 404.
if (!contentData.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Page Not Found',
    fatal: true,
  })
}

const { url: canonicalUrl } = await useCanonicalContentPath('exam', contentData.value.id, contentData.value.title_url)

// The board's, level's and subject's lists at their own URLs (/search/{type}/{board}/...), worked out in the server's render.
const { links: searchLinks, ready: searchLinksReady } = useContentSearchLinks('quizhub', () => contentData.value)
await searchLinksReady

const initBreadCrumb = () => {
  if (!contentData.value) return
  breads.value = []
  breads.value.push({
    text: 'Exam Hub',
    disabled: false,
    href: '/search/exam',
  })
  breads.value.push(
    {
      text: contentData.value.section_title,
      disabled: false,
      href: searchLinks.value.board,
    },
    {
      text: contentData.value.base_title,
      disabled: false,
      href: searchLinks.value.level,
    },
    {
      text: contentData.value.lesson_title,
      disabled: false,
      href: searchLinks.value.subject,
    },
  )
}

if (contentData.value) {
  initBreadCrumb()
}
watch(
  () => contentData.value,
  () => {
    initBreadCrumb()
  },
  { immediate: true },
)

const difficultyLabels: Record<number, string> = { 1: 'Easy', 2: 'Medium', 3: 'Hard' }

const topicTitles = computed(() =>
  (contentData.value?.topics ?? []).map(topic => topic.title?.trim()).filter(Boolean) as string[],
)
const firstTopic = computed(() => topicTitles.value[0] ?? '')

const authorName = computed(() =>
  [contentData.value?.first_name, contentData.value?.last_name].map(name => name?.trim()).filter(Boolean).join(' '),
)

const hasFinished = computed(() => {
  const userData = contentData.value?.examUserData as ExamUserDataExamDetaiDTO | boolean | undefined
  return typeof userData === 'object' && userData?.status == '1'
})

const facts = computed(() => {
  const exam = contentData.value
  if (!exam) return []
  const level = Number(exam.level)
  const participants = Number(exam.participants_num) || 0
  const views = Number(exam.views) || 0
  return [
    { label: 'questions', value: Number(exam.tests_num) ? exam.tests_num : '' },
    { label: 'time limit', value: Number(exam.azmoon_time) ? `${exam.azmoon_time} min` : '' },
    { label: 'difficulty', value: difficultyLabels[level] ?? '', level: difficultyLabels[level] ? level : 0 },
    { label: participants === 1 ? 'student took it' : 'students took it', value: participants ? formatExamCount(participants) : '' },
    { label: views === 1 ? 'view' : 'views', value: views ? formatExamCount(views) : '' },
  ].filter(fact => fact.value)
})

// Phones: whole rows only (5 boxes = 3 + 2, 4 = 2 + 2), so no box gets narrower than a word; from sm up, one row.
function factColsXs(index: number) {
  const count = facts.value.length
  const perRow = count === 4 ? 2 : Math.min(count, 3)
  const lastRow = count % perRow || perRow
  return 12 / (index >= count - lastRow ? lastRow : perRow)
}

const { buildSchema } = useSeoSchema()

// Title, H1 and description worded the way people search (see utils/examSeo.ts).
const seo = computed(() => buildExamSeoText(contentData.value!))
const examDescription = computed(() => seo.value.description)
// What the sample questions come from: the paper's clean title when there is one.
const seoSubject = computed(() => contentData.value?.paper?.title?.trim() || cleanExamTitle(contentData.value?.title ?? ''))

// Quiz is schema.org's LearningResource for an assessment; breadcrumbs are what Google shows in results.
const schema = computed(() => {
  const exam = contentData.value
  if (!exam) return null
  return buildSchema({
    dto: exam,
    url: canonicalUrl,
    title: seo.value.title,
    description: examDescription.value,
    breadcrumbs: breads.value,
    types: ['webpage', 'learning', 'breadcrumb'],
    learning: examQuizSchema(exam, reviews.value),
  })
})

const shareImage = computed(() => contentData.value?.thumb_pic_url || contentData.value?.lesson_pic || undefined)

useHead(() => ({
  title: seo.value.title,
  meta: [
    { key: 'apple-mobile-web-app-title', name: 'apple-mobile-web-app-title', content: seo.value.title },
    { key: 'description', name: 'description', content: examDescription.value },
    { key: 'og:type', property: 'og:type', content: 'website' },
    { key: 'og:url', property: 'og:url', content: canonicalUrl },
    { key: 'og:site_name', property: 'og:site_name', content: 'GamaTrain' },
    { key: 'og:title', property: 'og:title', content: seo.value.title },
    { key: 'og:description', property: 'og:description', content: examDescription.value },
    { key: 'og:image', property: 'og:image', content: shareImage.value },
    { key: 'twitter:card', name: 'twitter:card', content: 'summary_large_image' },
    { key: 'twitter:title', name: 'twitter:title', content: seo.value.title },
    { key: 'twitter:description', name: 'twitter:description', content: examDescription.value },
    { key: 'twitter:image', name: 'twitter:image', content: shareImage.value },
  ],
  script: schema.value
    ? [{ key: 'json-ld-schema', type: 'application/ld+json', innerHTML: JSON.stringify(schema.value) }]
    : [],
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl,
    },
  ],
}))
</script>

<style scoped lang="scss">
@use 'sass:map';
@use 'vuetify/settings' as vuetify;

.exam-details {
  max-width: 1232px;
}
/* Vuetify's text-* classes set Roboto; the page's numbers are Inter. */
.exam-fact-value {
  font-family: Inter, sans-serif !important;
}
.level-bars span {
  flex: 1;
  height: 5px;
}
.tag-chip {
  background-color: rgb(var(--v-theme-surface));
}
.exam-contributor-info {
  min-width: 0;
  overflow-wrap: anywhere;
}
.exam-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
}
/* On a phone the side column's cards slot in around the main content; d-md-flex takes over from md up. */
.exam-side {
  display: contents;
}
.exam-head {
  order: 1;
}
.exam-side__action {
  order: 2;
}
.exam-main {
  order: 3;
}
.exam-side > :not(.exam-side__action) {
  order: 4;
}
@media #{map.get(vuetify.$display-breakpoints, 'md-and-up')} {
  .exam-layout {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    grid-template-areas:
      "head side"
      "main side";
    column-gap: 24px;
    row-gap: 32px;
  }
  .exam-side {
    grid-area: side;
    align-self: start;
  }
  .exam-head {
    grid-area: head;
  }
  .exam-main {
    grid-area: main;
  }
}
</style>
