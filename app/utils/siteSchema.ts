import type { CurriculumLandingDTO, PastPaperDTO, PostDTO } from '@/types'
import { contentPath } from '@/utils/contentPath'

// JSON-LD shared by the site's own pages (home, about, contact) and by the pages that had none (post list, boards).
// Same rule everywhere: only what the page shows, and nothing instead of an empty value.

const SITE_URL = 'https://gamatrain.com'
export const ORGANIZATION_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

// Written out on every page that is part of it: a bare @id would point at a node only the home page has.
export const websiteReference = { '@type': 'WebSite', '@id': WEBSITE_ID, 'name': 'GamaTrain', 'url': SITE_URL }

// The full Organization goes on the home, about and contact pages; every other page has the short one of useSeoSchema().
// The address is the one on the contact page, the links are the footer's.
export const siteOrganizationSchema = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  'name': 'GamaTrain',
  'alternateName': 'GamaEdtech',
  'legalName': 'GAMA EDTECH LTD',
  'url': SITE_URL,
  'logo': { '@type': 'ImageObject', 'url': `${SITE_URL}/android-chrome-512x512-light.png`, 'width': 512, 'height': 512 },
  'description': 'Online exams, solved past papers, lessons and a school finder for students and teachers.',
  'email': 'contact@gamatrain.com',
  'address': {
    '@type': 'PostalAddress',
    'streetAddress': 'Office 19394, 182-184 High Street North',
    'addressLocality': 'London',
    'postalCode': 'E6 2JA',
    'addressCountry': 'GB',
  },
  'contactPoint': {
    '@type': 'ContactPoint',
    'contactType': 'customer support',
    'email': 'contact@gamatrain.com',
    'url': `${SITE_URL}/contact-us`,
  },
  'sameAs': [
    'https://x.com/GamaEdtech',
    'https://youtube.com/@GamaEdtech',
    'https://t.me/gamaedtech',
    'https://discord.gg/MwsHPu7yJx',
    'https://play.google.com/store/apps/details?id=com.gamatrain.app',
  ],
}

/** The about or contact page: a page about the organization. */
export const getOrganizationPageSchema = (type: 'AboutPage' | 'ContactPage', path: string, name: string, description?: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    siteOrganizationSchema,
    {
      '@type': type,
      '@id': `${SITE_URL}${path}#webpage`,
      'url': `${SITE_URL}${path}`,
      name,
      ...(description && { description }),
      'inLanguage': 'en',
      'isPartOf': websiteReference,
      'mainEntity': { '@id': ORGANIZATION_ID },
    },
  ],
})

const breadcrumbList = (url: string, items: { name: string, item: string }[]) => ({
  '@type': 'BreadcrumbList',
  '@id': `${url}#breadcrumb`,
  'itemListElement': items.map((item, index) => ({ '@type': 'ListItem', 'position': index + 1, ...item })),
})

// A list page: the page itself, its trail and the pages it links to, in order.
const listPage = (page: {
  url: string
  name: string
  description?: string
  crumbs: { name: string, item: string }[]
  items: { name: string, url: string }[]
}) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${page.url}#webpage`,
      'url': page.url,
      'name': page.name,
      ...(page.description && { description: page.description }),
      'isPartOf': websiteReference,
      ...(page.crumbs.length > 1 && { breadcrumb: { '@id': `${page.url}#breadcrumb` } }),
      ...(page.items.length && { mainEntity: { '@id': `${page.url}#list` } }),
    },
    // Google wants at least two steps in a trail.
    ...(page.crumbs.length > 1 ? [breadcrumbList(page.url, page.crumbs)] : []),
    ...(page.items.length
      ? [{
          '@type': 'ItemList',
          '@id': `${page.url}#list`,
          'itemListElement': page.items.map((item, index) => ({ '@type': 'ListItem', 'position': index + 1, ...item })),
        }]
      : []),
  ],
})

/** /post: the posts shown when the page opens. */
export const getPostListSchema = (posts: PostDTO[], url: string, name: string, description: string) => listPage({
  url,
  name,
  description,
  crumbs: [{ name: 'Home', item: SITE_URL }, { name: 'Posts', item: `${SITE_URL}/post` }],
  items: posts.filter(post => post.title).map(post => ({
    name: post.title.trim(),
    url: `${SITE_URL}${contentPath('post', post.id, post.slug)}`,
  })),
})

/** /boards/...: a board, level or subject and the levels or subjects under it. A subject's topics have no page of their own. */
export const getBoardPageSchema = (landing: CurriculumLandingDTO, url: string, name: string, description?: string | null) => {
  const { board, level, subject } = landing
  const boardUrl = `${SITE_URL}/boards/${board.slug}`
  const levelUrl = level ? `${boardUrl}/${level.slug}` : boardUrl
  return listPage({
    url,
    name,
    description: description ?? undefined,
    crumbs: [
      { name: 'Boards', item: `${SITE_URL}/search/past-papers` },
      { name: board.name ?? '', item: boardUrl },
      ...(level ? [{ name: level.name ?? '', item: levelUrl }] : []),
      ...(level && subject ? [{ name: subject.name ?? '', item: `${levelUrl}/${subject.slug}` }] : []),
    ].filter(crumb => crumb.name.trim()),
    items: subject
      ? []
      : landing.children.filter(child => child.slug && child.name).map(child => ({ name: child.name!.trim(), url: `${levelUrl}/${child.slug}` })),
  })
}

/** What a paper's page knows about it beyond an article: its level, subject, kind and counts. */
export const paperSchemaFields = (paper: PastPaperDTO): Record<string, unknown> => {
  const known = (value?: string | null) => value && value !== '0' ? value.trim() : ''
  const level = known(paper.base_title)
  const subject = known(paper.lesson_title)
  const board = known(paper.section_title)
  const counters = [['ViewAction', paper.views], ['DownloadAction', paper.downloads]] as const
  const statistics = counters.filter(([, count]) => Number(count) > 0).map(([action, count]) => ({
    '@type': 'InteractionCounter', 'interactionType': `https://schema.org/${action}`, 'userInteractionCount': Number(count),
  }))
  return {
    '@type': ['Article', 'LearningResource'],
    'learningResourceType': paper.is_paper ? 'Past paper' : 'Study material',
    ...(level && { educationalLevel: level }),
    ...(subject && { about: { '@type': 'Thing', 'name': subject } }),
    ...(board && level && {
      educationalAlignment: { '@type': 'AlignmentObject', 'alignmentType': 'educationalLevel', 'educationalFramework': board, 'targetName': level },
    }),
    // The page only shows when the paper was updated; the article node's own value is that same date, not a publish date.
    'datePublished': undefined,
    ...(statistics.length && { interactionStatistic: statistics }),
  }
}
