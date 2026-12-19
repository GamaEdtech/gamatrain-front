<template>
  <v-container class="flex-column margin-top-handle mt-16">
    <v-row class="justify-center">
      <div class="w-100 d-flex justify-center flex-wrap top-info-div">
        <CommonFilterList
          :filter-list="filters"
          :filter-container="ServicesFilterContainer"
          :count-data-found="totalDataFind"
          :loading="isInitialDataLoading"
          has-keyword-search
          keyword-search-in-header
          keyword-search-target="#search-workspace-keyword"
          desktop-sidebar-layout
          @change-filter="changeFilter"
        >
          <template #services-navigation="{ selectService }">
            <SearchServicesTabs
              :active-service="activeService"
              :service-counts="serviceResultCounts"
              @change="selectService"
            />
          </template>
          <template #after-inline-filters>
            <div class="subject-directory-container w-100 d-flex align-start justify-start max-width-container pt-0 pt-md-4">
              <CommonDetailSubjectDirectoryNav :content-data="data[0]" />
            </div>
          </template>
          <template #results-heading>
            <div class="search-results-heading w-100 d-flex align-end justify-space-between ga-4">
              <h1 class="search-results-title">
                {{ metadata.title }}
              </h1>
              <div
                id="search-workspace-keyword"
                class="search-workspace-keyword d-none d-md-flex"
              />
            </div>
          </template>
          <search-list
            v-if="data && data.length > 0"
            :data-list="data"
            :is-initial-loading="isInitialDataLoading"
            :is-pagination-loading="isPaginationDataLoading"
            :is-all-data-loaded="isAllDataLoaded"
            :is-previous-loading="isPreviousLoading"
            :first-loaded-page-number="firstLoadedPageNumber"
            :is-profile-mode="activeService === 'teacher'"
            @load-next-page="loadNextPageData"
            @load-previous-page="loadPreviousPageData"
          />

          <div
            v-else
            class="search-empty-state w-100 d-flex flex-column align-center justify-center ga-4"
          >
            <span class="text-h6 font-weight-bold">Be the first to add content to this category.</span>
            <v-btn
              v-if="canShowCreateAction"
              class="text-body-1 font-weight-bold"
              width="250"
              color="primaryStrong"
              rounded="pill"
              flat
              variant="tonal"
              @click="createLinkAddConent()"
            >
              <v-icon color="brandNavy">
                md:add
              </v-icon>
              Publish
            </v-btn>
          </div>
        </CommonFilterList>
      </div>
    </v-row>
  </v-container>
</template>

<script setup>
import ServicesFilterContainer from '~/components/search/servicesFilterContainer.vue'
import { serializeJsonLd } from '@/utils/jsonLd'
import { getSearchStructuredData } from '@/utils/searchSeo'
import {
  getLegacySearchType,
  normalizeSearchService,
} from '@/utils/searchServices'

// `/search/{type}/{board}/{level}/{subject}/{year-session}` (utils/searchPath.ts): the middleware resolves the URL to the
// filters' ids (searchQuery) and redirects any other URL of the same list.
// One page for every search URL: a tab or filter changes the path (/search/past-papers → /search/exam), and by default a new
// path mounts a new page, which reused the old list's results under the new tab's links (/exam/{paper id}). The page
// reloads its own list when its filters change (useSearchResults), as it did when they were the query.
definePageMeta({
  key: 'search',
  searchExperience: true,
  middleware: 'search-url',
})

const route = useRoute()
const auth = useAuth()
const { canAddExam } = useUserPermissions()
const searchQuery = useSearchQuery()
const searchState = useSearchState()
const { $stripHtmlTags } = useNuxtApp()

const activeService = computed(() => normalizeSearchService(searchQuery.value.type))
const canShowCreateAction = computed(() =>
  activeService.value !== 'quizhub' || !auth.isAuthenticated.value || canAddExam.value,
)

const filters = useSearchFilters({
  activeService,
})
// The chosen board's, level's and subject's names for the title, loaded alongside the results.
const curriculumNames = useCurriculumNames()

const scrollToPageTop = async () => {
  if (!import.meta.client) return

  await nextTick()
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: 'smooth',
  })
  await new Promise(resolve => requestAnimationFrame(resolve))
}

const {
  data,
  firstLoadedPageNumber,
  isAllDataLoaded,
  isInitialDataLoading,
  isPaginationDataLoading,
  isPreviousLoading,
  loadNextPageData,
  loadPreviousPageData,
  reloadResultsForFilters,
  serviceResultCounts,
  totalDataFind,
} = await useSearchResults({
  activeService,
  beforeReplaceResults: scrollToPageTop,
})

// Before the title is worked out, so the server-rendered page names the chosen board, not the first result's.
await curriculumNames.ready
const { metadata, canonicalUrl, curriculumSeoReady, setAppliedFilterTitles } = useSearchMetadata({
  activeService,
  data,
  names: curriculumNames.names,
})
// The backend's SEO texts, when its curriculum switch is on, belong in the server-rendered page.
await curriculumSeoReady

const changeFilter = async (query, titles) => {
  if (titles !== undefined) {
    setAppliedFilterTitles(query, titles)
  }

  await reloadResultsForFilters(query)
}

const createLinkAddConent = () => {
  const router = useRouter()
  if (!auth.isAuthenticated.value)

    router.push({ query: { ...route.query, auth_form: 'login' } })
  else {
    const type = getLegacySearchType(searchQuery.value.type)
    let link = ''
    switch (type) {
      case 'test':
        link = '/user/paper/create'
        break
      case 'azmoon':
        if (!canAddExam.value) return
        link = '/test-maker/create'
        break
      case 'dars':
        link = '/user/paper/create'
        break

      default:
        link = '/user/paper/create'
        break
    }
    navigateTo(link)
  }
}

const isEmpty = computed(() => !isInitialDataLoading.value && Number(totalDataFind.value) === 0)

const schema = computed(() => {
  if (isInitialDataLoading.value || isEmpty.value || searchState.value?.path !== route.path
    || Object.keys(route.query).length) return null

  return getSearchStructuredData(
    { url: canonicalUrl.value, ...metadata.value },
    activeService.value,
    data.value,
    $stripHtmlTags,
  )
})

useHead(() => ({
  meta: isEmpty.value ? [{ name: 'robots', content: 'noindex, follow' }] : [],
  script: schema.value
    ? [{ key: 'search-structured-data', type: 'application/ld+json', innerHTML: serializeJsonLd(schema.value) }]
    : [],
}))
</script>

<style scoped lang="scss">
@use 'sass:map';
@use 'vuetify/settings' as vuetify;

/* The banner renders nothing without a subject (empty results, teacher search); drop its spacing too */
.subject-directory-container:empty {
  display: none !important;
}
.top-info-div {
  display: contents !important;
}
/* mt-16 on this container clears the header the way detail pages do, so moving between them shifts nothing */
.margin-top-handle {
  min-height: 100vh;
  color: rgb(var(--v-theme-brandNavy));
  background: rgb(var(--v-theme-grey25));
}

.search-empty-state {
  min-height: 280px;
}

:deep(.custom-search-text-field .v-field__outline__start) {
  border-radius: 24px 0 0 24px !important;
  flex: 0 0 30px !important;
}
:deep(.custom-search-text-field .v-field__outline__end) {
  border-radius: 0 4px 4px 0 !important;
}

:deep(.height-badge .v-badge__wrapper .v-badge__badge) {
  height: 20px !important;
}
.max-width-container {
  max-width: 1200px;
}
.search-results-heading {
  min-width: 0;
  padding: 12px 0 8px;
  margin: 0;
}
.search-workspace-keyword {
  width: 330px;
  min-width: 330px;
  align-self: stretch;
  align-items: center;
}
.search-workspace-keyword :deep(.v-field:not(.v-field--focused) .v-field__outline) {
  color: rgb(var(--v-theme-grey400));
}
.search-results-title {
  min-width: 0;
  padding-bottom: 6px;
  margin: 0;
  color: rgb(var(--v-theme-brandNavy));
  font-size: 22px;
  font-weight: 700;
  line-height: 30px;
  text-align: left;
}
@media #{map.get(vuetify.$display-breakpoints, 'sm-and-down')} {
  .search-results-title {
    font-size: 16px;
  }
}
@media #{map.get(vuetify.$display-breakpoints, 'md-and-up')} {
  .margin-top-handle {
    width: 100%;
    max-width: none !important;
    height: auto;
    min-height: calc(100dvh - 64px);
    padding: 8px 24px;
    overflow: visible;
  }

  .margin-top-handle > .v-row {
    height: auto;
    margin: 0;
    align-content: flex-start;
  }

  .top-info-div {
    height: auto;
  }

  .search-results-heading {
    min-height: 64px;
    padding: 0 0 6px;
    align-items: flex-end !important;
  }
}
</style>
