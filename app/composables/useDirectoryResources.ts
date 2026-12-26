import { computed } from 'vue'
import type { Ref } from 'vue'
import { useAsyncData, useNuxtApp } from '#app'
import { useSubjectDirectoryApi } from '~/composables/api/subject-directory/useSubjectDirectory.api'
import { DIRECTORY_RESOURCE_PRESENTATION } from '~/constants/pastpaper/directory'
import type { DirectoryPaperContext } from '~/types/subject-directory'

// The subject's non-empty resource collections, each linking to the matching Search results.
export const useDirectoryResources = (context: Ref<DirectoryPaperContext>) => {
  const nuxtApp = useNuxtApp()
  const { fetchResources } = useSubjectDirectoryApi()
  const key = computed(() => `directory-resources:${context.value.subjectId || 'none'}`)
  const { data, pending, error, refresh } = useAsyncData(key, async () => {
    const { subjectId, boardId, gradeId } = context.value
    if (!subjectId) return null
    const groups = (await fetchResources(subjectId))?.data?.list ?? []
    // Each collection's study materials list at its own URL (/search/study-materials/cambridge/igcse/...?resource=...). Worked
    // out with the resources, so the server's HTML has it and not an old URL that redirects.
    const links = await Promise.all(groups.map(async group => [String(group.type_id), await searchUrlOf({
      type: 'study-materials',
      section: boardId || undefined,
      base: gradeId || undefined,
      lesson: subjectId,
      test_type: group.type_id,
    }, nuxtApp)] as const))
    return { groups, links: Object.fromEntries(links) as Record<string, string> }
  })

  const collections = computed(() => (data.value?.groups ?? [])
    .filter(group => group.items?.length)
    .map((group) => {
      const presentation = DIRECTORY_RESOURCE_PRESENTATION[group.title?.trim().toLowerCase() ?? '']
      return {
        id: group.type_id,
        label: presentation?.label || group.title,
        icon: presentation?.icon || 'md:description_outlined',
        count: group.items.length,
        to: data.value?.links[String(group.type_id)],
      }
    }))

  return { collections, isLoadingResources: pending, resourceError: error, refreshResources: refresh }
}
