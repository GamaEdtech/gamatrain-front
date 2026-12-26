<template>
  <v-container id="main-post-div">
    <v-row>
      <v-col
        cols="12"
        class="d-flex flex-column pa-6 mt-4 position-relative"
      >
        <div
          class="bg-primary-gray-100 rounded-lg left-0 top-0 gray-background-div w-100 position-absolute"
        />
        <div class="w-100 d-flex flex-column align-center set-z-index">
          <div class="d-flex align-center ga-2 w-100">
            <v-btn
              aria-label="Previous post"
              icon
              color="primary"
              flat
              variant="outlined"
              width="30"
              height="30"
              :disabled="!contentData.previousId"
              :to="contentData.previousId ? contentPath('post', contentData.previousId, contentData.previousSlug) : undefined"
            >
              <v-icon
                color="primary"
                size="24"
              >
                md:chevron_left
              </v-icon>
            </v-btn>

            <h1 class="text-h6 text-sm-h4 text-md-h4 font-weight-bold">
              {{ contentData.title }}
            </h1>
            <v-btn
              aria-label="Next post"
              icon
              color="primary"
              flat
              variant="outlined"
              width="30"
              height="30"
              :disabled="!contentData.nextId"
              :to="contentData.nextId ? contentPath('post', contentData.nextId, contentData.nextSlug) : undefined"
            >
              <v-icon
                color="primary"
                size="24"
              >
                md:chevron_right
              </v-icon>
            </v-btn>
          </div>
          <div
            v-if="contentData.tags && contentData.tags.length > 0"
            class="w-100 d-flex flex-wrap align-center justify-end ga-2 mt-4"
          >
            <v-chip
              v-for="(tag, index) in contentData.tags"
              :key="index"
              :to="`/post?page=1&cat=${tag.id}`"
              class="text-caption text-sm-body-1 text-grey800 font-weight-bold pa-3"
              color="surfaceTertiary"
              variant="flat"
              :size="xs ? `x-small` : `default`"
            >
              {{ tag.name }}
            </v-chip>
          </div>
        </div>
        <img
          v-if="contentData.imageUri"
          class="w-100 rounded-lg main-post-img set-z-index mt-4"
          :src="
            contentData.imageUri
              ? contentData.imageUri.replace(/^http:\/\//, 'https://')
              : '/default-post-image.jpg'
          "
          :alt="contentData.title"
        >
        <div
          class="w-100 d-flex flex-wrap align-center justify-space-between mt-2 set-z-index"
        >
          <div class="w-50 d-flex align-center ga-2">
            <v-img
              :src="
                contentData.creationUserAvatarUri
                  ? contentData.creationUserAvatarUri
                  : '/images/member/avatar.svg'
              "
              width="30"
              max-width="30"
              height="30"
              rounded="circle"
            />
            <span class="text-caption font-weight-bold">{{
              contentData.creationUser
                ? contentData.creationUser
                : "Unknown Author"
            }}</span>
          </div>
          <div class="w-50 d-flex align-center justify-end ga-1 ga-sm-3">
            <v-icon
              color="#667085"
              :size="xs ? 14 : 20"
              @click="share"
            >
              md:share
            </v-icon>
            <div class="d-flex align-center ga-1">
              <v-icon
                color="#667085"
                :size="xs ? 14 : 20"
              >
                md:visibility
              </v-icon>
              <span class="gama-text-overline">
                {{ viewCount }}
              </span>
            </div>
            <div class="d-flex align-center ga-1">
              <v-icon
                color="#667085"
                :size="xs ? 14 : 20"
              >
                md:calendar_month
              </v-icon>
              <span class="gama-text-overline">
                {{ formatLocal(contentData.publishDate, "YYYY-MM-DD") }}
              </span>
            </div>
          </div>
        </div>
      </v-col>
      <v-col
        v-if="contentData.podcastUri"
        cols="12"
        class="d-flex flex-column flex-start mt-1"
      >
        <common-audio-player
          :src="contentData.podcastUri"
          :title="contentData.title"
          :auto-play="false"
          :loop="false"
          @started="recordActivity('PodcastPlay', Number(postId))"
          @listened="recordActivity('PodcastListen', Number(postId))"
        />
      </v-col>
      <v-col
        ref="postContentRef"
        cols="12"
        class="d-flex flex-column mt-6 post-content"
      >
        <!-- Halfway down the post: a read is counted once this comes into view (see markRead). -->
        <div
          ref="readMarker"
          class="post-content__read-marker"
          aria-hidden="true"
        />
        <div
          id="post-describe"
          v-safe-html="bodyHtml"
        />
      </v-col>
      <v-col
        v-if="contentData.keywords"
        cols="12"
        class="d-flex justify-center ga-1 flex-wrap"
      >
        <v-btn
          v-for="(item, index) in contentData.keywords.split(',')"
          :key="index"
          :to="canonicalPath"
          variant="plain"
          class="text-body-1 font-weight-bold"
          :x-small="xs"
          :small="sm"
        >
          #{{ item }}
        </v-btn>
      </v-col>
      <v-col
        cols="12"
        class="d-flex flex-column ga-3 align-center justify-center"
      >
        <p class="text-h6 font-weight-regular mb-4">
          Did you like this article?
        </p>
        <div class="d-flex align-center ga-2">
          <v-btn
            icon
            width="40"
            height="40"
            flat
            color="#919491"
          >
            <v-icon color="white">
              md:thumb_down
            </v-icon>
          </v-btn>
          <v-btn
            icon
            width="40"
            height="40"
            flat
            color="primary"
          >
            <v-icon color="on-primary">
              md:thumb_up
            </v-icon>
          </v-btn>
        </div>
      </v-col>
    </v-row>
    <v-col
      cols="12"
      class="mt-4"
    >
      <common-comments :id="postId" />
    </v-col>
  </v-container>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'

// Post ids are numeric, so anything else (bot probes, unfilled links) is a 404 rather than a failed API call.
definePageMeta({
  validate: route => /^\d+$/.test(route.params.id),
})

const { isDark } = useThemeMode()
const { $toast, $renderMathInElement, $ensureMathJaxReady } = useNuxtApp()
const { formatLocal } = useDateTime()
const route = useRoute()
const postId = route.params.id
const { xs, sm } = useDisplay()
const postContentRef = ref(null)

// A read is about 30 seconds on the post or half of it scrolled into view, for signed-in users (opening a tab is not a read).
// The halfway marker is watched by an IntersectionObserver, so scrolling does no work on the page; the observed area reaches
// far above the screen, so jumping past the middle counts too.
const { record: recordActivity } = useUserActivity()
const READ_AFTER_MS = 30_000
const readMarker = ref(null)
let readTimer
let readObserver
const stopReadTracking = () => {
  clearTimeout(readTimer)
  readObserver?.disconnect()
  readObserver = undefined
}
const markRead = () => {
  stopReadTracking()
  recordActivity('PostRead', Number(postId))
}
onMounted(() => {
  readTimer = setTimeout(markRead, READ_AFTER_MS)
  if (readMarker.value && 'IntersectionObserver' in window) {
    readObserver = new IntersectionObserver(
      entries => entries.some(entry => entry.isIntersecting) && markRead(),
      { rootMargin: '100000px 0px 0px 0px' },
    )
    readObserver.observe(readMarker.value)
  }
})
onBeforeUnmount(stopReadTracking)

const { data: contentData, error } = await useAsyncData(
  `post-${postId}`,
  () => useApiService.get(`/api/v2/posts/${postId}`,
    undefined,
    {
      public: true,
    },
  ),
  {
    transform: response => response.data,
  },
)

// Thrown here (top-level script, right after the data is awaited) rather than from inside the
// useAsyncData handler - that's what makes Nuxt return the real status and render the error page
// during SSR, instead of a 200 response with a fallback message. A failed request is a 500; a
// missing post (the API answers 200 with `data: null`) is a 404.
if (error.value) {
  throw createError({
    statusCode: 500,
    statusMessage: 'Something Went Wrong',
    fatal: true,
  })
}
if (!contentData.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Page Not Founded!',
    fatal: true,
  })
}

const { views: viewCount } = useContentViews('posts', () => Number(postId), () => contentData.value?.viewCount)

// Posts carry inline colours written for a white page; the dark theme flips their lightness (utils/darkHtmlColors.ts).
// Cleaned first so the style attributes are in the sanitizer's normal form (v-safe-html still cleans the result).
const bodyHtml = computed(() => isDark.value
  ? darkHtmlColors(sanitizeUserHtml(contentData.value?.body))
  : contentData.value?.body)

// The post API doesn't echo the id back, so the route's is normalised: "/post/0126" is post 126.
const { path: canonicalPath, url: canonicalUrl } = await useCanonicalContentPath('post', Number(postId), contentData.value.slug)

const organizationSchema = {
  '@type': 'Organization',
  '@id': 'https://gamatrain.com/#organization',
  'name': 'GamaTrain',
  'url': 'https://gamatrain.com',
  'logo': {
    '@type': 'ImageObject',
    'url': 'https://gamatrain.com/android-chrome-512x512-light.png',
  },
}
const breadcrumbSchema = computed(() => {
  return {
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': 'https://gamatrain.com',
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Posts',
        'item': 'https://gamatrain.com/post',
      },
      {
        '@type': 'ListItem',
        'position': 3,
        'name': contentData.value.title,
        'item': canonicalUrl,
      },
    ],
  }
})

const articleSchema = computed(() => {
  if (!contentData.value) return null

  const image
    = contentData.value?.imageUri
      || contentData.value?.imageUri?.replace(/^http:\/\//, 'https://')
      || 'https://gamatrain.com/android-chrome-512x512-light.png'

  const plainBody = htmlToPlainText(contentData.value?.body)
  const tagNames = (contentData.value?.tags ?? []).map(tag => tag?.name).filter(Boolean)
  const keywords = contentData.value?.keywords || tagNames.join(', ')
  const views = Number(contentData.value?.viewCount) || 0

  return {
    // BlogPosting: "PostPosting" isn't a schema.org type, so Google ignored the whole article markup.
    '@type': 'BlogPosting',
    '@id': `${canonicalUrl}#article`,
    'headline': contentData.value?.title || 'Post Post',
    'description': contentData.value?.summary || 'Read this post post on Gamatrain',
    'image': [image],
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    'author': {
      '@type': 'Person',
      'name': `${contentData.value.creationUser}`,
    },
    'publisher': {
      '@type': 'Organization',
      '@id': 'https://gamatrain.com/#organization',
    },
    'dateModified': new Date(contentData.value.publishDate).toISOString(),
    'datePublished': new Date(contentData.value.publishDate).toISOString(),
    ...(keywords && { keywords }),
    ...(tagNames.length && { articleSection: tagNames }),
    'articleBody': plainBody.substring(0, 5000),
    'wordCount': plainBody ? plainBody.split(' ').length : 0,
    'url': canonicalUrl,
    'inLanguage': 'en',
    ...(contentData.value?.podcastUri && {
      audio: { '@type': 'AudioObject', 'name': contentData.value.title, 'contentUrl': contentData.value.podcastUri },
    }),
    ...(views && {
      interactionStatistic: { '@type': 'InteractionCounter', 'interactionType': 'https://schema.org/ViewAction', 'userInteractionCount': views },
    }),
  }
})

const fullSchema = computed(() => {
  if (!articleSchema.value) return null

  const graph = [
    organizationSchema,
    articleSchema.value,
  ]

  if (breadcrumbSchema.value) {
    graph.push(breadcrumbSchema.value)
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
})
// SEO
useHead({
  title: contentData.value?.title || 'Post Post',
  meta: [
    {
      hid: 'apple-mobile-web-app-title',
      name: 'apple-mobile-web-app-title',
      content: contentData.value?.title || 'Post Post',
    },
    {
      hid: 'og:title',
      name: 'og:title',
      content: contentData.value?.title || 'Post Post',
    },
    {
      hid: 'og:site_name',
      name: 'og:site_name',
      content: 'GamaTrain',
    },
    {
      hid: 'description',
      name: 'description',
      content: contentData.value?.summary || 'Read this post post on Gamatrain',
    },
    {
      hid: 'og:description',
      name: 'og:description',
      content: contentData.value?.summary || 'Read this post post on Gamatrain',
    },
    {
      property: 'og:image',
      content: contentData.value?.imageUri.replace(/^http:\/\//, 'https://'),
    },
    {
      hid: 'twitter:card',
      name: 'twitter:card',
      content: 'summary_large_image',
    },
    {
      hid: 'twitter:title',
      name: 'twitter:title',
      content: contentData.value?.title || 'Post Post',
    },
    {
      hid: 'twitter:description',
      name: 'twitter:description',
      content: contentData.value?.summary || 'Read this post post on Gamatrain',
    },
    {
      hid: 'twitter:image',
      name: 'twitter:image',
      content: contentData.value?.imageUri?.replace(/^http:\/\//, 'https://'),
    },
    {
      hid: 'keywords',
      name: 'keywords',
      content: contentData.value?.keywords || '',
    },
  ],
  script: [
    {
      key: 'json-ld-schema',
      type: 'application/ld+json',
      innerHTML: JSON.stringify(fullSchema.value),
    },
  ],
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl,
    },
  ],
})

const share = async () => {
  if (navigator.share) {
    try {
      await navigator.share({
        title: contentData.value.title,
        text: contentData.value.summary,
        url: canonicalUrl,
      })
    }
    catch (error) {
      console.error('Error sharing:', error)
    }
  }
  else {
    try {
      await navigator.clipboard.writeText(canonicalUrl)
      $toast.success('Link copied to clipboard!')
    }
    catch (error) {
      console.warn(
        'Share API and clipboard API are not supported in this browser',
        error,
      )
      $toast.info('Share feature is not supported in this browser')
    }
  }
}

const typesetMathInSpecificContainer = async (containerRef) => {
  if (import.meta.client && containerRef.value) {
    try {
      await $ensureMathJaxReady()

      if (!window.MathJax || !window.MathJax.Hub) {
        return
      }

      let elementToProcess = null
      if (
        containerRef.value.$el
        && containerRef.value.$el instanceof HTMLElement
      ) {
        elementToProcess = containerRef.value.$el
      }
      else if (containerRef.value instanceof HTMLElement) {
        elementToProcess = containerRef.value
      }

      if (elementToProcess) {
        await nextTick()
        $renderMathInElement(elementToProcess)
      }
    }
    catch (error) {
      console.error('Error during MathJax typesetting:', error)
    }
  }
}
onMounted(() => {
  typesetMathInSpecificContainer(postContentRef)
})

// The theme switch swaps the body HTML, which drops the rendered formulas.
watch(isDark, async () => {
  await nextTick()
  typesetMathInSpecificContainer(postContentRef)
})
</script>

<style>
.post-content {
  position: relative;
}

.post-content__read-marker {
  position: absolute;
  top: 50%;
  left: 0;
  width: 1px;
  height: 1px;
  pointer-events: none;
}

#main-post-div {
  margin-top: 64px;
  min-height: 100vh;
  max-width: 800px !important;
}

#main-post-div table{
  width: 100%;
  /* The inherited `word-break: break-word` lets auto table layout shrink a column until its words split
     mid-word ("Circu/it"); overflow-wrap keeps whole words and the figure scrolls if the table is too wide. */
  word-break: normal;
  overflow-wrap: break-word;
}
#post-describe figure.table {
  display: block;
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin-inline: 0;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  -webkit-overflow-scrolling: touch;
}

#post-describe figure.table > table {
  width: 100% !important;
  min-width: 600px;
  border-collapse: collapse;
}

.main-post-img {
  height: auto;
  object-fit: cover;
}
.gray-background-div {
  height: calc(100% - 140px);
}
.set-z-index {
  z-index: 2;
}

#post-describe {
  margin-bottom: 3rem !important;
  width: 98%;
  margin: auto auto 5.5rem auto;

  h2 {
    font-family: Inter;
    font-size: 1.875rem;
    font-style: normal;
    font-weight: 700;
    line-height: normal;
    margin-top: 1.5rem;
    margin-bottom: 1.5rem;
  }

  h3 {
    font-family: Inter;
    font-size: 1.75rem;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
  }

  h4 {
    font-family: Inter;
    font-size: 1.5rem;
    font-style: normal;
    font-weight: 800;
    line-height: normal;
  }

  h5 {
    font-family: Inter;
    font-size: 1.25rem;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
  }

  h6 {
    font-family: Inter;
    font-size: 1rem;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
  }

  p {
    color: rgba(var(--v-theme-grey900), 0.8);
    font-family: Inter;
    font-size: 0.875rem !important;
    font-style: normal;
    font-weight: 400 !important;
    line-height: 1.5rem;
    margin-bottom: 0.625rem;
  }

  ul {
    color: rgba(var(--v-theme-grey900), 0.8);
    font-family: Inter;
    font-size: 0.875rem;
    font-style: normal;
    font-weight: 400;
    line-height: 1.5rem;
  }
  img {
    border-radius: 1.25rem;
    margin-top: 1.25rem;
    margin-bottom: 0.625rem;
    height: auto;
    max-width: 100%;
  }
}
@media (min-width: 960px) {
  #main-post-div {
    margin-top: 4rem;
  }
  #post-describe {
    margin-bottom: 6.25rem !important;

    h2 {
      font-size: 2.75rem;
      font-style: normal;
      font-weight: 700;
      line-height: normal;
      margin-top: 1.5rem;
      margin-bottom: 1.5rem;
    }

    h3 {
      font-size: 2.25rem;
      font-style: normal;
      font-weight: 500;
      line-height: normal;
    }

    h4 {
      font-size: 1.875rem;
      font-style: normal;
      font-weight: 800;
      line-height: normal;
    }

    h5 {
      font-size: 1.5rem;
      font-style: normal;
      font-weight: 500;
      line-height: normal;
    }

    h6 {
      font-size: 1.25rem;
      font-style: normal;
      font-weight: 600;
      line-height: normal;
    }

    p {
      font-size: 1.25rem !important;
      font-style: normal;
      font-weight: 400 !important;
      line-height: 2rem;
      margin-bottom: 0.625rem;
    }

    ul {
      font-family: Inter;
      font-size: 1.25rem;
      font-style: normal;
      font-weight: 400;
      line-height: 2rem;
    }
    img {
      border-radius: 1.25rem;
      margin-top: 1.25rem;
      margin-bottom: 0.625rem;
      height: auto;
      max-width: 100%;
    }
  }
}

@media (min-width: 600px) {
  .gray-background-div {
    height: calc(100% - 140px);
  }
  #post-describe {
    margin-bottom: 4rem;
    width: 98%;
    display: block;
    margin: auto auto 4.25rem auto;

    h2 {
      font-family: Inter;
      font-size: 1.875rem;
      font-style: normal;
      font-weight: 700;
      line-height: normal;
      margin-top: 1.5rem;
      margin-bottom: 1.5rem;
    }

    h3 {
      font-family: Inter;
      font-size: 1.75rem;
      font-style: normal;
      font-weight: 500;
      line-height: normal;
    }

    h4 {
      font-size: 1.625rem;
      font-style: normal;
      font-weight: 800;
      line-height: normal;
    }

    h5 {
      font-size: 1.25rem;
      font-style: normal;
      font-weight: 500;
      line-height: normal;
    }

    h6 {
      font-size: 1rem;
      font-style: normal;
      font-weight: 500;
      line-height: normal;
    }

    p {
      font-size: 1rem !important;
      font-style: normal;
      font-weight: 400 !important;
      line-height: 1.5rem;
      margin-bottom: 0.625rem;
    }

    ul {
      font-size: 1rem;
      font-style: normal;
      font-weight: 400;
      line-height: 1.5rem;
    }
    img {
      border-radius: 1.25rem;
      margin-top: 1.25rem;
      margin-bottom: 0.625rem;
      height: auto;
      max-width: 100%;
    }
  }
}
</style>
