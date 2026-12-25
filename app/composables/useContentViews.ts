/**
 * A content page's view count (a school, a post): its own count from the server's render, then, in the visitor's browser,
 * the count after this view (`POST {resource}/{id}/views`). The view is counted from the browser only: the page's HTML and
 * the content's answer are cached and also asked for by crawlers, so neither counts. The backend skips bots and counts one
 * network once per page an hour. See the backend's docs/business/schools-directory.md, "Page views", and
 * docs/business/exams-and-content.md, "Post page views".
 */
export const useContentViews = (resource: 'schools' | 'posts', contentId: () => number | undefined, initial: () => number | undefined) => {
  const counted = ref<number | null>(null)
  const views = computed(() => counted.value ?? initial() ?? 0)

  const record = async (id: number) => {
    // An automated browser (a test, a prerender) isn't a visitor.
    if (navigator.webdriver) return
    try {
      const response = await useApiService.post<{ succeeded?: boolean, data?: number | null }>(
        `/api/v2/${resource}/${id}/views`, undefined, { public: true, credentials: 'omit' },
      )
      if (response?.succeeded && typeof response.data === 'number') counted.value = response.data
    }
    catch {
      // A view that isn't counted changes nothing on the page.
    }
  }

  // Each page opened in this tab counts once, also when moving from one to another.
  watch(contentId, (id) => {
    counted.value = null
    if (import.meta.client && id) void record(id)
  }, { immediate: true })

  return { views }
}
