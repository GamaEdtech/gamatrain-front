<template>
  <v-container
    v-if="contentData"
    class="d-flex flex-column mt-16"
  >
    <v-row>
      <v-col
        cols="0"
        md="3"
        class="pa-0"
      >
        <div class="tree-container">
          <tutorial-lesson-tree
            v-model:show-drawer="showLessonTree"
            :units="lessonTree?.list ?? []"
          />
        </div>
      </v-col>
      <v-col
        cols="12"
        md="9"
        class="d-flex flex-column ga-1"
      >
        <v-row>
          <lazy-widgets-breadcrumb
            background-color="transparent"
            :breads="breads"
          />
        </v-row>

        <v-row>
          <v-col
            cols="12"
            class="d-flex align-center ga-1"
          >
            <v-icon color="primary">
              md:chevron_backward
            </v-icon>
            <h1 class="text-h6 font-weight-bold">
              {{ contentData.title }}
            </h1>
            <v-icon color="primary">
              md:chevron_forward
            </v-icon>
          </v-col>
          <div class="w-100 d-flex align-center ga-3 mt-8 px-4">
            <span class="text-body-1 d-flex align-end text-grey400 ga-1">
              <v-icon>md:visibility_outlined</v-icon>
              {{ contentData?.views }}
            </span>
            <span class="text-body-1 d-flex align-end text-grey400 ga-1">
              <v-icon>md:update</v-icon>
              {{ fromNowLocal(contentData?.up_date) }}
            </span>

            <v-icon color="grey400">
              md:bookmark_outlined
            </v-icon>

            <v-icon
              color="grey400"
              class="cursor-pointer"
              @click="openShare = true"
            >
              md:share_outlined
            </v-icon>
          </div>

          <!-- <div class="w-100 d-flex flex-wrap ga-2 mt-3 px-4">
          <v-chip
            class="bg-grey100"
            :small="mdAndDown"
            :to="searchLinks.board"
            flat
          >
            <span class="text-grey500 text-caption font-weight-bold">
              {{ contentData?.section_title }}
            </span>
          </v-chip>
          <v-chip
            class="bg-grey100"
            flat
            :small="mdAndDown"
            :to="searchLinks.level"
          >
            <span class="text-grey500 text-caption font-weight-bold">
              {{ contentData?.base_title }}
              Base Title
            </span>
          </v-chip>
          <v-chip
            class="bg-grey100"
            flat
            :small="mdAndDown"
            :to="searchLinks.subject"
          >
            <span class="text-grey500 text-caption font-weight-bold">
              {{ contentData?.lesson_title }}
            </span>
          </v-chip>
        </div> -->

          <!-- A long tutorial's video series: its parts at the top, each video after the section it covers. -->
          <tutorial-video-series
            v-if="seriesVideos.length"
            :videos="seriesVideos"
            class="mt-6 mx-4"
          />

          <div
            ref="bookContentRef"
            class="book-content w-100 mt-4"
          >
            <template
              v-for="(chunk, i) in contentChunks"
              :key="i"
            >
              <div
                class="bookText e-mathjax"
                v-html="chunk.html"
              />
              <tutorial-video
                v-if="chunk.video"
                :video="chunk.video"
                :next="nextPart(chunk.video)"
                class="my-6"
                @play="markWatched"
              />
            </template>
          </div>

          <!-- A single video, or parts whose section isn't in the text any more. -->
          <tutorial-video
            v-for="video in videosBelow"
            :key="video.youtubeId"
            :video="video"
            :next="nextPart(video)"
            class="mt-6"
            @play="markWatched"
          />
        </v-row>
      </v-col>
    </v-row>
    <v-row class="mt-4">
      <v-btn
        class="position-fixed d-flex d-md-none button-open-tree"
        rounded="circle"
        color="primary"
        width="48"
        height="48"
        flat
        icon
        @click="showLessonTree = !showLessonTree"
      >
        <v-icon
          color="on-primary"
          size="24"
        >
          md:format_list_bulleted
        </v-icon>
      </v-btn>
      <v-col
        cols="12"
        class="mt-6"
      >
        <lazy-common-practice-question
          :lesson="contentData.lesson"
          :topic="contentData.topic"
          :subject="contentData.lesson_title?.trim()"
        />
      </v-col>

      <v-col cols="12">
        <lazy-common-related-content
          :id="contentData.id"
          source="tutorial"
          :request="[`test`, `exam`, `question`, `tutorial`]"
        />
      </v-col>

      <!-- <v-col
        cols="12"
        class="mb-6"
      >
        <CommonComments />
      </v-col> -->

      <v-col
        cols="12"
        class="mt-6"
      >
        <span
          class="d-flex align-center ga-1 text-body-1 cursor-pointer text-crash-report"
          @click="openCrashReport = true"
        >
          <v-icon
            color="#F04438"
            class="mb-1"
          >md:warning_outlined</v-icon>
          Crash report
        </span>
      </v-col>

      <ClientOnly>
        <v-col
          cols="12"
          class="text-center mt-10"
        >
          <common-ad-banner
            v-model="isAdsLoad"
            adslot="7199289937"
          />
        </v-col>
      </ClientOnly>
    </v-row>
    <lazy-common-modal-base
      v-model:show-dialog="openCrashReport"
      title="Crash Report"
    >
      <lazy-common-modal-crash-report
        :id="contentData.id"
        type-crash-report="tutorial"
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
import { useDisplay } from 'vuetify'
import type { ApiResult, TutorialDTO, LessonTreeDTO, TutorialVideoDTO } from '@/types'

interface BreadCrumb {
  text: string
  disabled: boolean
  href: string
}

const { $renderMathInElement, $ensureMathJaxReady } = useNuxtApp()
const { fromNowLocal } = useDateTime()
const { mdAndUp } = useDisplay()
const route = useRoute()

const { buildSchema } = useSeoSchema()

const breads = ref<BreadCrumb[]>([])
const openCrashReport = ref(false)
const openShare = ref(false)
const pageDescribe = ref('')
const pageTitle = ref('')
const isAdsLoad = ref(false)
const bookContentRef = ref<HTMLElement | null>(null)
const showLessonTree = ref(false)

const { data: contentData } = await useAsyncData(
  `tutorial-${route.params.id}`,
  async () => {
    try {
      // gama-api's tutorials/{id} through gamatrain-back, which caches it and serves it from its own copy once the
      // tutorials are switched there. Anonymous on purpose, so one cached copy suits everyone.
      const response = (await useApiService.get(
        `/api/v2/search/tutorials/${route.params.id}`, undefined, { public: true, credentials: 'omit' },
      )) as ApiResult<TutorialDTO>

      return response.data ?? null
    }
    catch {
      return null
    }
  },
)

// showError inside the handler only lands in useAsyncData's error, so SSR answered 200 with an empty page.
// Throwing from setup makes Nuxt render the error page with a real 404.
if (!contentData.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Page Not Found',
    fatal: true,
  })
}

const { url: canonicalUrl } = await useCanonicalContentPath('tutorial', contentData.value.id, contentData.value.title_url)

const { data: lessonTree } = await useAsyncData(
  `lessonTree-${route.params.id}`,
  async () => {
    if (!contentData.value?.lesson) return null
    // From the curriculum model (units, chapters and linked GAMA tutorials) once the backend's switch says so.
    const fromModel = await curriculumGet<LessonTreeDTO>(`tree/${contentData.value.lesson}`)
    if (fromModel) return fromModel
    const response = await useApiService.get(
      `/api/v2/search/tutorials/lessonTree/${contentData.value?.lesson}`, undefined, { public: true, credentials: 'omit' },
    ) as ApiResult<LessonTreeDTO>
    return response.data
  },
)
// The board's, level's and subject's lists at their own URLs (/search/{type}/{board}/...), worked out in the server's render.
const { links: searchLinks, ready: searchLinksReady } = useContentSearchLinks('tutorial', () => contentData.value)
await searchLinksReady

// Content images below the first two load as they come near the screen (a tutorial can carry 25+ of them).
const contentHtml = computed(() => lazyContentImages(contentData.value?.content))

// Its videos: a series' parts (each shown after the section it covers) or one video below the text. An older backend
// sends only `video`.
const allVideos = computed<TutorialVideoDTO[]>(() => contentData.value?.videos ?? (contentData.value?.video ? [contentData.value.video] : []))
const seriesVideos = computed(() => (isVideoSeries(allVideos.value) ? allVideos.value : []))
const contentSplit = computed(() => splitContentAtParts(contentHtml.value, seriesVideos.value))
const contentChunks = computed(() => contentSplit.value.chunks)
const videosBelow = computed(() => (seriesVideos.value.length ? contentSplit.value.unplaced : allVideos.value))
const nextPart = (video: TutorialVideoDTO) =>
  video.part == null ? null : seriesVideos.value.find(v => v.part === (video.part ?? 0) + 1) ?? null
const { markWatched } = useWatchedVideos()

const initBreadCrumb = () => {
  if (!contentData.value) return
  breads.value = []
  breads.value.push({
    text: 'Tutorial',
    disabled: false,
    href: '/search/tutorial',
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

const typesetMathInSpecificContainer = async (containerRef: Ref<HTMLElement | null>) => {
  if (import.meta.client && containerRef.value) {
    try {
      await $ensureMathJaxReady()

      if (!window.MathJax || !window.MathJax.Hub) {
        return
      }

      if (containerRef.value) {
        await nextTick()
        $renderMathInElement(containerRef.value)
      }
    }
    catch (error) {
      console.error('Error during MathJax typesetting:', error)
    }
  }
}
onMounted(() => {
  if (mdAndUp.value) {
    showLessonTree.value = true
  }
  // MathJax is ~85 KB of script plus a typeset pass: only for a tutorial that has formulas.
  if (bookContentRef.value && hasMathMarkup(contentData.value?.content)) {
    typesetMathInSpecificContainer(bookContentRef)
  }
})

const stripHtmlTags = (input: string, length = 1200) => {
  if (!input) return ''

  const text = input
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/&#\d+;/g, '')
    .replace(/&[a-zA-Z]+;/g, '')
    .replace(/\$/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  return text.length > length
    ? text.slice(0, length).trim() + '...'
    : text
}

const schema = computed(() => {
  if (!contentData.value) return null

  const dto = contentData.value

  const url = canonicalUrl

  const title = pageTitle.value
  const description = pageDescribe.value

  const body = stripHtmlTags(dto.content, 150)

  return buildSchema({
    dto,
    url,
    title,
    description,
    body,
    breadcrumbs: breads.value,
    // One VideoObject per video (each part of a series).
    video: allVideos.value.map(v => ({
      name: v.title,
      description: v.description,
      thumbnailUrl: v.thumbnailUrl,
      uploadDate: v.uploadDate,
      duration: v.duration,
      embedUrl: v.embedUrl,
    })),
    types: ['webpage', 'article-learning', 'breadcrumb'],
  })
})

// The title and description from the backend's templates (GAMA's tutorials are titled by their own title) once its
// curriculum switch says so; the ones below otherwise.
const { seo: curriculumSeo, ready: curriculumSeoReady } = useCurriculumSeo(() => contentData.value
  ? {
      page: 'Tutorial',
      section: contentData.value.section,
      values: { board: contentData.value.section_title, qualification: contentData.value.base_title, title: contentData.value.title },
    }
  : null)
await curriculumSeoReady

const setMetaData = () => {
  if (!contentData.value) return

  const dto: TutorialDTO = contentData.value

  const isGamaBoard = dto.section === '7131'

  const baseTitle = (
    isGamaBoard
      // GAMA: use only the title
      ? [dto.title]
      // Other boards: include section, base title, and title
      : [dto.section_title, dto.base_title, dto.title]
  )
    .filter(Boolean)
    .join(' ')

  pageTitle.value = baseTitle

  pageDescribe.value = `Learn ${dto.title} with step-by-step explanations and examples from the ${dto.base_title} ${dto.section_title} curriculum.`

  if (curriculumSeo.value?.title) {
    pageTitle.value = curriculumSeo.value.title
    pageDescribe.value = curriculumSeo.value.description || pageDescribe.value
  }

  const ogImage
    = dto.lesson_pic
      || 'https://gamatrain.com/android-chrome-512x512-light.png'

  useHead({
    title: `${pageTitle.value}`,
    meta: [
      {
        name: 'apple-mobile-web-app-title',
        content: pageTitle.value,
      },
      {
        name: 'og:title',
        content: pageTitle.value,
      },
      {
        name: 'og:site_name',
        content: 'GamaTrain',
      },
      {
        name: 'description',
        content: pageDescribe.value,
      },
      {
        name: 'og:description',
        content: pageDescribe.value,
      },
      {
        name: 'keywords',
        content: [
          `${dto.title} study guide`,
          `${dto.title} easy tutorial`,
          `${dto.title} tutorial`,
          `${dto.title} for students`,
          `${dto.title} note`,
          `${dto.title} revision note`,
          `${dto.title} simple guide`,
          `${dto.title} cheatsheet`,
          `${dto.title} definition`,
        ].join(', '),
      },
      {
        property: 'og:image',
        content: ogImage,
      },
      {
        name: 'twitter:card',
        content: 'summary_large_image',
      },
      {
        name: 'twitter:title',
        content: pageTitle.value,
      },
      {
        name: 'twitter:description',
        content: pageDescribe.value,
      },
      {
        name: 'twitter:image',
        content: ogImage,
      },
    ],
    link: [
      {
        rel: 'canonical',
        href: canonicalUrl,
      },
    ],
    script: schema.value
      ? [
          {
            key: 'json-ld-schema',
            type: 'application/ld+json',
            innerHTML: JSON.stringify(schema.value),
          },
        ]
      : [],
  })
}
if (contentData.value) {
  initBreadCrumb()
  setMetaData()
}
</script>

<style>
.text-crash-report {
  color: #f04438;
}
.button-open-tree{
  right: 12px;
  bottom : 70px;
  z-index : 3
}

@media (min-width: 960px) {
  .tree-container {
    position: sticky;
    top: 70px;
    height: 100vh;
  }
}

.book-content {
  overflow-x: auto !important;
}

.table-holder {
  overflow-x: auto !important;
}

.book-content img {
  max-width: 100% !important;
  height: auto !important;
  border-radius: 0.3125rem;
  margin: 0.3125rem 0.3125rem 0.3125rem 0.3125rem !important;

}

/*Message style section*/
.bookText .message {
  padding: 15px !important;
  max-width: 100vw !important;
  border-radius: 5px;
  margin-bottom: 12px;
}

.bookText .segment {
  padding: 15px !important;
  border-radius: 5px;
  margin-bottom: 12px;
}

.bookText .ui.message.red {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-error));
  box-shadow: 0 0 0 1px red inset, 0 0 0 0 transparent;
}

.bookText .ui.message.blue {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-info));
  box-shadow: 0 0 0 1px blue inset, 0 0 0 0 transparent;
}

.bookText .ui.message.green {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-success));
  box-shadow: 0 0 0 1px green inset, 0 0 0 0 transparent;
}

.bookText .ui.message.yellow {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-primaryStrong));
  box-shadow: 0 0 0 1px #b58105 inset, 0 0 0 0 transparent;
}

/*End message style section*/

/*Segment section*/
.bookText .ui.segment.red {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-grey900));
  border-top: 2px solid red;
}

.bookText .ui.segment.red h2 {
  color: red !important;
  background: transparent !important;
}

.bookText .ui.segment.blue {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-grey900));
  border-top: 2px solid blue;
}

.bookText .ui.segment.blue h2 {
  color: red !important;
  background: transparent !important;
}

.bookText .ui.segment.green {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-grey900));
  border-top: 2px solid green;
}

.bookText .ui.segment.green h2 {
  color: red !important;
  background: transparent !important;
}

.bookText .ui.segment.brown {
  background-color: rgb(var(--v-theme-surface)) !important;
  color: rgb(var(--v-theme-grey900));
  border-top: 2px solid #795548;
}

.bookText .ui.segment.brown h2 {
  color: red !important;
  background: transparent !important;
}

/*End section section*/

.bookText .ui.table {
  width: 100%;
  background: rgb(var(--v-theme-surface));
  margin: 1em 0;
  border: 1px solid rgb(var(--v-theme-borderSubtle));
  box-shadow: none;
  border-radius: 0.178571rem;
  text-align: left;
  color: rgb(var(--v-theme-grey900));
  border-collapse: separate;
  border-spacing: 0;
  overflow-x: auto;
  display: block;
}

/*Tutorial details table style*/
.bookText .ui.table td {
  padding: 20px;
}

/*End tutorial details table style*/

/*Tutorial details image caption*/
.bookText figcaption {
  background-color: rgb(var(--v-theme-grey100));
  padding: 5px 5px 5px 5px;
  border-radius: 5px;
  font-size: 14px;
}
</style>
