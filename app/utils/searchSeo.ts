import type { SearchResultItem, SearchServiceId } from '@/types/search'
import { getLegacySearchType, getSearchProfileLink, getSearchResourceDescription, getSearchResourceLink } from './searchServices'

export const getSearchStructuredData = (
  page: { url: string, title: string, description: string },
  service: SearchServiceId,
  results: SearchResultItem[],
  stripHtmlTags: (value: string, length: number) => string,
) => {
  const listId = `${page.url}#results`
  const resourceType = getLegacySearchType(service)
  const items = results.flatMap((result, index) => {
    const position = index + 1
    const listItem = {
      '@type': 'ListItem',
      '@id': `${listId}-${position}`,
      position,
    }

    if (service === 'teacher') {
      if (!('handle' in result) || typeof result.handle !== 'string' || !result.handle
        || typeof result.fullName !== 'string' || !result.fullName.trim()) return []

      return [{
        ...listItem,
        name: result.fullName.trim(),
        url: new URL(getSearchProfileLink(result.handle), page.url).href,
      }]
    }

    if (!('id' in result) || (typeof result.id !== 'string' && typeof result.id !== 'number') || result.id === ''
      || typeof result.title !== 'string' || !result.title.trim()) return []

    const slug = typeof result.title_url === 'string' ? result.title_url : undefined
    const description = getSearchResourceDescription({
      description: typeof result.description === 'string' ? result.description : undefined,
      summary: typeof result.summary === 'string' ? result.summary : undefined,
    }, stripHtmlTags).trim()

    return [{
      ...listItem,
      name: result.title.trim(),
      url: new URL(getSearchResourceLink(resourceType, { id: result.id, title_url: slug }), page.url).href,
      ...(description && { description }),
    }]
  })

  if (!items.length) return null

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${page.url}#webpage`,
        'url': page.url,
        'name': page.title,
        'description': page.description,
        'mainEntity': { '@id': listId },
      },
      {
        '@type': 'ItemList',
        '@id': listId,
        'name': page.title,
        'itemListElement': items.map(item => ({ '@id': item['@id'] })),
      },
      ...items,
    ],
  }
}
