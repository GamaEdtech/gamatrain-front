import { redirectLegacyPastPapersPath } from '@/utils/searchPath'

/**
 * The search page's URL (see utils/searchPath.ts): resolves it to the page's filters (useSearchState) and sends any other
 * URL of the same list to its one URL with a 301: every old `/search?type=test&section=6627&base=22&state=null` link,
 * a slug in capitals, a trailing slash, a filter's old name (`edu_year`) or an unknown id (to the list it belongs to).
 * The old past-paper path redirects even when the curriculum model is unavailable.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  // Renaming the service segment does not need a curriculum lookup or filter normalization.
  const path = redirectLegacyPastPapersPath(to.path)
  if (path !== to.path) {
    return navigateTo({ path, query: to.query, hash: to.hash }, { redirectCode: 301, replace: true })
  }

  const state = useSearchState()
  const resolved = await resolveSearchRoute(to.path, to.query)
  if (!resolved) {
    state.value = { query: { ...to.query }, path: '/search' }
    return
  }

  state.value = resolved.state
  if (!resolved.isCanonicalUrl) {
    return navigateTo({ path: resolved.location.path, query: resolved.location.query, hash: to.hash }, { redirectCode: 301, replace: true })
  }
})
