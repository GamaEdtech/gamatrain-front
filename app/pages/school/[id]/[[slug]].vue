<template>
  <div class="school-page">
    <v-container
      v-if="contentData"
      class="school-container"
    >
      <!-- Mobile: header, media, contact/location, details. Desktop: details left, contact sidebar right. -->
      <div :class="['school-layout', { 'school-layout--no-media': !showMedia }]">
        <!-- Exam results sit with the header: when a country has none, there's no empty grid row left behind. -->
        <div class="area-header d-flex flex-column ga-7">
          <school-detail-school-header
            :content="contentData"
            :rating-data="ratingData"
            :view-count="viewCount"
            @leave-comment="openCommentDialog"
          />
          <school-detail-join-hint :school-id="contentData.id" />
          <school-detail-exam-results :country-id="contentData.countryId" />
        </div>

        <!-- v-show, not v-if: the hidden block still opens the photo and tour editors from "Fill in the gaps".
             On a wrapper, because the component's own d-flex (!important) would override v-show's display. -->
        <div
          v-show="showMedia"
          class="area-media"
        >
          <school-detail-school-media
            ref="mediaRef"
            v-model:images="galleryImages"
            :content="contentData"
            :tour="tour"
            :images-loaded="imagesLoaded"
            @fetch-images="loadGalleryImages"
            @fetch-tour="loadTourPanorama"
          />
        </div>

        <aside class="area-side">
          <school-detail-school-main-info
            ref="contactRef"
            :content="contentData"
            @update="applyUpdate"
            @report="openReportDialog"
          />
          <school-detail-school-map
            ref="mapRef"
            :content="contentData"
            @location-updated="handleLocationUpdate"
          />
        </aside>

        <div class="area-main">
          <school-detail-tuition-info
            ref="tuitionRef"
            :content-data="contentData"
          />
          <school-detail-facilities
            ref="facilitiesRef"
            :facilities="contentData.tags || []"
          />
          <school-detail-boards
            ref="boardsRef"
            :school-boards="contentData.boards || []"
          />
          <!-- Study resources of the school's boards: links from each school page to its boards' papers, exams and lessons. -->
          <school-detail-study-resources
            :school-id="contentData.id"
            :school-name="contentData.name"
            :school-boards="contentData.boards || []"
          />
          <school-detail-school-description
            ref="descriptionRef"
            :content="contentData"
            @edit="handleDescriptionEdit"
            @update="handleDescriptionUpdate"
          />
          <school-detail-users-score
            :rating-data="ratingData"
            @leave-comment="openCommentDialog"
          />
          <school-detail-recent-comments
            :comment-list="commentList"
            @reaction-updated="refreshComments()"
          />
          <school-detail-school-people :school-id="contentData.id" />
          <!-- Next to "Fill in the gaps": someone who joins is the person most likely to add what's missing. -->
          <school-detail-join-school :school-id="contentData.id" />
          <!-- After the school's details, so visitors see what's known before being asked to add more. -->
          <school-detail-profile-progress
            :content="contentData"
            :images-count="galleryImages.length"
            :has-tour="!!tour"
            :media-loaded="tourLoaded"
            @contribute="contribute"
          />
        </div>
      </div>

      <div class="school-more">
        <school-detail-nearest-school
          :lat="contentData.latitude"
          :lng="contentData.longitude"
        />

        <nav
          v-if="exploreLinks.length"
          class="explore"
          aria-labelledby="explore-title"
        >
          <h2
            id="explore-title"
            class="section-title"
          >
            Browse more schools
          </h2>
          <div class="d-flex flex-wrap ga-2 mt-3">
            <v-chip
              v-for="link in exploreLinks"
              :key="link.to"
              :to="link.to"
              append-icon="mdi-chevron-right"
              variant="outlined"
              color="grey800"
              size="large"
              class="font-weight-medium gtext-t5 explore-link"
            >
              {{ link.label }}
            </v-chip>
          </div>
        </nav>
      </div>

      <!-- Dialogs mount on first use, so their code (and reCAPTCHA) only loads for people who open them. -->
      <lazy-school-detail-leave-comment-dialog
        v-if="commentDialogMounted"
        v-model="showLeaveCommentDialog"
        :content-data="contentData"
        @submitted="handleCommentSubmitted"
      />

      <lazy-school-detail-report-dialog
        v-if="reportDialogMounted"
        v-model="reportDialog"
        :school-id="String(route.params.id)"
        @open-auth-dialog="openAuthDialog"
      />
    </v-container>
    <school-finder-compare-tray above-mobile-nav />
  </div>
</template>

<script setup>
definePageMeta({
  // The site-wide post slider has nothing to do with a school; nearby schools and area links replace it.
  hidePostSlider: true,
})

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const { requireSignIn } = useContributeGate()

const showLeaveCommentDialog = ref(false)
const commentDialogMounted = ref(false)
const reportDialog = ref(false)
const reportDialogMounted = ref(false)
const commentList = ref([])
const contentData = ref(null)
const ratingData = ref(null)
const galleryImages = ref([])
const imagesLoaded = ref(false)
const tour = ref(null)
const tourLoaded = ref(false)
// Set when someone starts adding a tour to a school with nothing to show, so the media block opens for it.
const mediaExpanded = ref(false)

const mediaRef = ref(null)
const contactRef = ref(null)
const mapRef = ref(null)
const tuitionRef = ref(null)
const facilitiesRef = ref(null)
const boardsRef = ref(null)
const descriptionRef = ref(null)

const breadcrumbSchema = computed(() => {
  if (!contentData.value?.name) return null

  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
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
        'name': 'Schools',
        'item': 'https://gamatrain.com/school',
      },
      {
        '@type': 'ListItem',
        'position': 3,
        'name': contentData.value.name,
        'item': canonicalUrl,
      },
    ],
  }
})

const ratingSchema = computed(() => {
  if (
    !ratingData.value
    || !ratingData.value.averageRate
    || !ratingData.value.totalCount
  ) {
    return null
  }

  return {
    '@type': 'AggregateRating',
    'ratingValue': ratingData.value.averageRate.toFixed(1),
    'reviewCount': ratingData.value.totalCount,
  }
})

// Everything the school API knows about a place goes in: street address, postcode and coordinates are
// what local results and knowledge panels match a school on. Empty values are left out rather than sent
// as "" - and a school without a photo has no image, instead of claiming the GamaTrain logo as its own.
const schoolSchema = computed(() => {
  const school = contentData.value
  // A nameless school would be an Organization without its one required field.
  if (!school?.name) return null

  const latitude = Number(school.latitude)
  const longitude = Number(school.longitude)
  // webSite is free text and sometimes not a URL at all ("government").
  const website = /^https?:\/\/\S+\.\S+/i.test(school.webSite ?? '') ? school.webSite : null
  const address = {
    ...(school.address && { streetAddress: school.address }),
    ...(school.cityTitle && { addressLocality: school.cityTitle }),
    ...(school.stateTitle && { addressRegion: school.stateTitle }),
    ...(school.zipCode && { postalCode: school.zipCode }),
    ...(school.countryTitle && { addressCountry: school.countryTitle }),
  }

  return {
    '@type': 'School',
    '@id': `${canonicalUrl}#school`,
    'name': school.name,
    ...(school.localName && school.localName !== school.name && { alternateName: school.localName }),
    'description': school.description || metaDescription.value,
    'url': canonicalUrl,
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    ...(school.defaultImageUri && {
      image: [{
        '@type': 'ImageObject',
        'url': school.defaultImageUri.replace(/^http:\/\//, 'https://'),
      }],
    }),
    ...(website && { sameAs: [website] }),
    ...(school.phoneNumber && { telephone: school.phoneNumber }),
    ...(school.email && { email: school.email }),
    ...(Object.keys(address).length && { address: { '@type': 'PostalAddress', ...address } }),
    ...(Number.isFinite(latitude) && Number.isFinite(longitude) && (latitude || longitude) && {
      geo: { '@type': 'GeoCoordinates', latitude, longitude },
    }),
    ...(ratingSchema.value && { aggregateRating: ratingSchema.value }),
  }
})

const fullSchema = computed(() => {
  const schemaList = [
    breadcrumbSchema.value,
    schoolSchema.value,
  ].filter(Boolean)

  return schemaList.length
    ? {
        '@context': 'https://schema.org',
        '@graph': schemaList,
      }
    : null
})

// --- Description meta generation ---
function generateDefaultDescription(data) {
  try {
    const name = data?.name || ''
    const city = data?.cityTitle || ''
    const state = data?.stateTitle || ''
    const country = data?.countryTitle || ''
    const location = [city, state, country].filter(Boolean).join(', ')

    const facilities = Array.isArray(data?.tags)
      ? data.tags
          .map(t => (typeof t === 'string' ? t : t?.title || t?.name))
          .filter(t => typeof t === 'string' && t.trim().length > 0)
          .join(', ')
      : ''

    const phone = data?.phoneNumber || ''
    const site = data?.webSite || ''

    const parts = []
    if (name) {
      parts.push(`Discover ${name}${location ? ` in ${location}` : ''}`)
    }
    else if (location) {
      parts.push(`Discover schools in ${location}`)
    }
    else {
      parts.push('Discover this school')
    }
    if (facilities) parts.push(` — offering ${facilities} for students`)

    const contactBits = []
    if (phone) contactBits.push(`Call ${phone}`)
    if (site) contactBits.push(`visit ${site}`)
    if (contactBits.length > 0) parts.push(`. ${contactBits.join(' or ')}`)

    let sentence = parts.join('')
    if (!sentence.endsWith('.')) sentence = `${sentence}.`
    return sentence
  }
  catch {
    return 'Discover this school.'
  }
}

const editingDescription = ref('')
const defaultDescription = computed(() =>
  contentData.value ? generateDefaultDescription(contentData.value) : '',
)
const metaDescription = computed(() => {
  const live = editingDescription.value?.trim()
  if (live) return live
  const saved = contentData.value?.description
  if (typeof saved === 'string' && saved.trim().length > 0) return saved.trim()
  return defaultDescription.value
})

function handleDescriptionEdit(val) {
  editingDescription.value = typeof val === 'string' ? val : ''
}

function handleDescriptionUpdate(val) {
  const value = typeof val === 'string' ? val : ''
  if (contentData.value) contentData.value.description = value
  editingDescription.value = ''
}

const fetchSchoolData = async () => {
  try {
    const response = await useApiService.get(
      `/api/v2/schools/${route.params.id}`, undefined, { public: true },
    )
    if (response.succeeded) {
      return response
    }
    else {
      // Not-found signal only - the actual 404 response/error page is triggered below, right
      // after useAsyncData resolves. showError() called from inside this nested handler doesn't
      // reliably convert the SSR response to a real 404 (confirmed: page still returns 200 with
      // broken/undefined content), so this only returns null for the caller to act on.
      return null
    }
  }
  catch (error) {
    console.error('Error fetching data:', error)
    return null
  }
}

const fetchRatingData = async () => {
  try {
    const response = await useApiService.get(
      `/api/v2/schools/${route.params.id}/rate`, undefined, { public: true },
    )
    return response
  }
  catch (error) {
    console.error('Error fetching rating data:', error)
    return null
  }
}

const {
  data: contentDataRaw,
  status: _status,
  _refresh,
} = await useAsyncData(() => `contentData-${route.params.id}`, () => fetchSchoolData(), {
  server: true,
  lazy: false,
  immediate: true,
})

// Thrown here (top-level script, right after the data is awaited) rather than from inside
// fetchSchoolData - that's what actually makes Nuxt return a real 404 status and render the
// error page during SSR, instead of a 200 response with empty/undefined content.
if (!contentDataRaw.value?.data) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Page Not Founded!',
    fatal: true,
  })
}

const { views: viewCount } = useSchoolViews(() => contentDataRaw.value?.data?.id, () => contentDataRaw.value?.data?.viewCount)

const { url: canonicalUrl } = await useCanonicalContentPath('school', contentDataRaw.value.data.id, contentDataRaw.value.data.slug)

const {
  data: ratingDataRaw,
  status: _ratingStatus,
  refresh: _refreshRating,
} = await useAsyncData(() => `ratingData-${route.params.id}`, () => fetchRatingData(), {
  server: true,
  lazy: false,
  immediate: true,
})

watch(
  () => contentDataRaw.value,
  (newData) => {
    if (newData?.data) {
      contentData.value = newData.data
    }
  },
  { immediate: true },
)

// The gallery, tour and nearby schools are fetched from the API right after load.
const apiOrigin = (() => {
  try {
    return new URL(config.public.apiV2BaseUrl).origin
  }
  catch {
    return null
  }
})()

// The school's own photo is the biggest thing above the fold when it has one: start it early.
const heroImage = computed(() =>
  contentData.value?.defaultImageUri?.replace(/^http:\/\//, 'https://') || null)

useHead(() => ({
  htmlAttrs: {
    lang: 'en',
  },
  script: fullSchema.value
    ? [{ key: 'json-ld-schema', type: 'application/ld+json', innerHTML: JSON.stringify(fullSchema.value) }]
    : [],
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl,
    },
    {
      rel: 'icon',
      type: 'image/x-icon',
      href: '/favicon-dark.ico',
    },
    ...(apiOrigin ? [{ rel: 'preconnect', href: apiOrigin, crossorigin: '' }] : []),
    ...(heroImage.value ? [{ rel: 'preload', as: 'image', href: heroImage.value, fetchpriority: 'high' }] : []),
  ],
}))
const ogImage = contentData.value?.defaultImageUri
  ? contentData.value?.defaultImageUri.replace(/^http:\/\//, 'https://')
  : null

// Written by the backend, as for papers and exams. An older backend doesn't send it.
const pageTitle = computed(() => contentData.value?.seoTitle || `${contentData.value?.name} | GamaTrain School Finder`)

useSeoMeta({
  titleTemplate: '%s',
  title: pageTitle,
  description: () => metaDescription.value,
  ogTitle: pageTitle,
  ogDescription: () => metaDescription.value,
  ogUrl: canonicalUrl,
  twitterTitle: pageTitle,
  twitterDescription: () => metaDescription.value,
  twitterCard: 'summary_large_image',
  ogImage: () => ogImage,
  twitterImage: () => ogImage,
})

watch(
  () => ratingDataRaw.value,
  (newData) => {
    if (newData?.data) {
      ratingData.value = newData.data
    }
  },
  { immediate: true },
)

// Opens the editor for one missing detail, then scrolls it into view: an empty section stays hidden until its editor opens.
const contributeTargets = {
  photo: { ref: mediaRef, open: el => el.startAddPhoto() },
  tour: { ref: mediaRef, open: (el) => {
    mediaExpanded.value = true
    el.startAddTour()
  } },
  phone: { ref: contactRef, open: el => el.startEdit('phone') },
  website: { ref: contactRef, open: el => el.startEdit('website') },
  email: { ref: contactRef, open: el => el.startEdit('email') },
  address: { ref: contactRef, open: el => el.startEdit('address') },
  location: { ref: mapRef, open: el => el.openLocationDialog() },
  tuition: { ref: tuitionRef, open: el => el.startEdit() },
  facilities: { ref: facilitiesRef, open: el => el.openModal() },
  boards: { ref: boardsRef, open: el => el.openModal() },
  description: { ref: descriptionRef, open: el => el.startEdit() },
}

function contribute(key) {
  const target = contributeTargets[key]
  if (!target?.ref.value || !requireSignIn()) return
  target.open(target.ref.value)
  nextTick(() => target.ref.value?.$el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' }))
}

function applyUpdate(update) {
  if (contentData.value) Object.assign(contentData.value, update)
}

function openCommentDialog() {
  commentDialogMounted.value = true
  showLeaveCommentDialog.value = true
}

// A link from elsewhere (the profile page's school goal) can open one action: #contribute=review opens the review form,
// any other contributeTargets key opens that editor. A fragment, not a query: the canonical-slug 301 drops the query
// (useCanonicalContentPath) but keeps the fragment, and the server never sees it. It runs once the school and its
// sections have rendered, then clears the fragment so a refresh doesn't open it again.
const pendingContribute = ref(import.meta.client ? (/^#contribute=(\w+)$/.exec(route.hash)?.[1] ?? '') : '')
watch([contentData, mediaRef], () => {
  const key = pendingContribute.value
  if (!key || !contentData.value || (key !== 'review' && !contributeTargets[key]?.ref.value)) return
  pendingContribute.value = ''
  router.replace({ query: route.query, hash: '' })
  if (key === 'review') {
    if (requireSignIn()) openCommentDialog()
  }
  else {
    contribute(key)
  }
}, { immediate: true, flush: 'post' })

function openReportDialog() {
  reportDialogMounted.value = true
  reportDialog.value = true
}

function openAuthDialog(val) {
  router.push({ query: { auth_form: val } })
}

const exploreLinks = computed(() => {
  const school = contentData.value
  if (!school) return []
  return [
    { scope: 'city', title: school.cityTitle },
    { scope: 'state', title: school.stateTitle },
    { scope: 'country', title: school.countryTitle },
  ]
    .filter(item => item.title)
    .map(item => ({ label: `Schools in ${item.title}`, to: buildSchoolListUrl(item.scope, school) }))
})

function loadTourPanorama() {
  useApiService
    .get(`/api/v2/schools/${route.params.id}/images/Tour360`, undefined, { public: true })
    .then((response) => {
      const panoramas = response.data || []
      tour.value = panoramas.length ? panoramas[panoramas.length - 1].fileUri : null
    })
    .catch(() => {})
    .finally(() => {
      tourLoaded.value = true
    })
}

// The photo list is fetched on the server too, so the gallery has its final shape in the first HTML
// (no layout shift when more photos arrive). A failure just means "no gallery", never a broken page.
const { data: galleryData, refresh: refreshGallery } = await useAsyncData(
  () => `gallery-${route.params.id}`,
  () => useApiService
    .get(`/api/v2/schools/${route.params.id}/images/SimpleImage`, undefined, { public: true })
    .catch(() => null),
  { server: true, lazy: false, immediate: true },
)

watch(
  () => galleryData.value,
  (response) => {
    galleryImages.value = [...(response?.data || [])].reverse()
    imagesLoaded.value = true
  },
  { immediate: true },
)

// No photos and no tour: the block and its grid row go, instead of a large "No photos yet" box above the
// details. Photos are known in the server HTML, so this doesn't shift the page as it loads.
const showMedia = computed(() =>
  mediaExpanded.value || !!contentData.value?.defaultImageUri || galleryImages.value.length > 0 || !!tour.value)

function loadGalleryImages() {
  refreshGallery()
}

function handleLocationUpdate(locationData) {
  applyUpdate({
    latitude: locationData.latitude,
    longitude: locationData.longitude,
    countryId: locationData.countryId,
    stateId: locationData.stateId,
    cityId: locationData.cityId,
    countryTitle: locationData.countryTitle,
    stateTitle: locationData.stateTitle,
    cityTitle: locationData.cityTitle,
  })
}

function handleCommentSubmitted() {
  refreshComments()
}

const { data: commentsData, refresh: refreshComments } = await useAsyncData(
  `comments-${route.params.id}`,
  () =>
    useApiService.get(`/api/v2/schools/${route.params.id}/comments`, {
      'PagingDto.PageFilter.Size': 20,
    }, { public: true }),
  {
    server: true,
    lazy: false,
    immediate: true,
  },
)

watch(
  () => commentsData.value,
  (newData) => {
    if (newData?.data) {
      commentList.value = newData.data.list
    }
  },
  { immediate: true },
)

onMounted(() => {
  loadTourPanorama()
})
</script>

<style>
/* Shared look for the sections the detail components render; not scoped, so it reaches inside them. */
.school-page .detail-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.school-page .section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.school-page .section-title {
  margin: 0;
  font-size: 19px;
  line-height: 1.3;
  font-weight: 700;
  color: rgb(var(--v-theme-grey900));
}

.school-page .v-btn,
.school-page .v-chip {
  letter-spacing: normal;
}

.school-page .section-action {
  flex-shrink: 0;
  letter-spacing: normal;
}
</style>

<style scoped>
.school-container {
  max-width: 1200px;
  padding-top: 84px;
  padding-bottom: 48px;
}

.school-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    "header"
    "media"
    "side"
    "main";
  gap: 28px;
}

.area-header { grid-area: header; }
.area-media { grid-area: media; }
.area-main { grid-area: main; }
.area-side { grid-area: side; }

.area-main,
.area-side {
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-width: 0;
}

.area-side {
  gap: 20px;
}

.school-layout--no-media {
  grid-template-areas:
    "header"
    "side"
    "main";
}

@media (min-width: 960px) {
  .school-container {
    padding-top: 96px;
  }

  .school-layout {
    grid-template-columns: minmax(0, 1fr) 360px;
    grid-template-areas:
      "header header"
      "media side"
      "main side";
    column-gap: 40px;
    row-gap: 32px;
  }

  .school-layout--no-media {
    grid-template-areas:
      "header header"
      "main side";
  }

  .area-side {
    align-self: start;
    position: sticky;
    top: 84px;
  }
}

.school-more {
  display: flex;
  flex-direction: column;
  gap: 32px;
  margin-top: 48px;
}

.explore-link {
  border-color: rgb(var(--v-theme-grey200));
}
</style>
