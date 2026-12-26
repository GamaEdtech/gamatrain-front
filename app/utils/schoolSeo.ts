import { buildSchoolListUrl } from './schoolListUrl'
import { schoolWebsiteUrl } from './schoolWebsite'

// JSON-LD for a school's page. Google's rules it follows: mark up only what a visitor can see on the page,
// leave a value out rather than send an empty or wrong one, and one breadcrumb trail like the visible one.

export interface SchoolSeoInput {
  name?: string | null
  localName?: string | null
  description?: string | null
  address?: string | null
  zipCode?: string | null
  cityId?: number | null
  cityTitle?: string | null
  stateId?: number | null
  stateTitle?: string | null
  countryId?: number | null
  countryTitle?: string | null
  phoneNumber?: string | null
  email?: string | null
  webSite?: string | null
  latitude?: number | string | null
  longitude?: number | string | null
  defaultImageUri?: string | null
  tags?: { name?: string | null }[] | null
}

// Addresses copied from maps carry invisible text-direction marks.
const cleanText = (value?: string | null) =>
  (value ?? '').replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()

// The city, state, postcode and country have their own fields, so they are dropped from the end of the street line.
// Some rows hold an email in the address; that is no address at all.
export const schoolStreetAddress = (school: SchoolSeoInput): string => {
  const address = cleanText(school.address)
  if (!address || /\S@\S/.test(address)) return ''
  const own = new Set([school.cityTitle, school.stateTitle, school.zipCode, school.countryTitle]
    .map(value => cleanText(value).toLowerCase()).filter(Boolean))
  const parts = address.split(',').map(part => part.trim()).filter(Boolean)
  while (parts.length > 1 && own.has(parts[parts.length - 1]!.toLowerCase())) parts.pop()
  return parts.join(', ')
}

// One field can hold several numbers ("+55 31 99774-2362;+55 31 99546-4087").
export const schoolPhoneNumbers = (phoneNumber?: string | null): string[] =>
  cleanText(phoneNumber).split(/[/;]/).map(part => part.trim()).filter(part => part.replace(/\D/g, '').length >= 5)

const PLACE_LEVELS = [
  { scope: 'country', id: 'countryId', title: 'countryTitle' },
  { scope: 'state', id: 'stateId', title: 'stateTitle' },
  { scope: 'city', id: 'cityId', title: 'cityTitle' },
] as const

// "Schools > Zimbabwe > Harare > Chitungwiza > school", the trail in the page's header.
const breadcrumb = (school: SchoolSeoInput, url: string, siteUrl: string) => {
  const items = [
    { name: 'Schools', path: '/school' },
    ...PLACE_LEVELS
      // Without its id a place has no list of its own to link to.
      .filter(level => school[level.id] && cleanText(school[level.title]))
      .map(level => ({ name: cleanText(school[level.title]), path: buildSchoolListUrl(level.scope, school) })),
  ].map(({ name, path }) => ({ name, item: new URL(path, siteUrl).href }))

  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    'itemListElement': [...items, { name: cleanText(school.name), item: url }]
      .map((item, index) => ({ '@type': 'ListItem', 'position': index + 1, ...item })),
  }
}

const geo = (school: SchoolSeoInput) => {
  const latitude = Number(school.latitude)
  const longitude = Number(school.longitude)
  // 0,0 is a school without a position.
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (!latitude && !longitude)) return null
  // Seven decimals is about a centimetre; the rest is floating point noise.
  return { '@type': 'GeoCoordinates', 'latitude': Number(latitude.toFixed(7)), 'longitude': Number(longitude.toFixed(7)) }
}

const single = (values: string[]) => values.length > 1 ? values : values[0]

export function getSchoolStructuredData(school: SchoolSeoInput | null | undefined, url: string) {
  const name = cleanText(school?.name)
  // A nameless school would be an Organization without its one required field.
  if (!school || !name) return null

  const siteUrl = new URL(url).origin
  const localName = cleanText(school.localName)
  const description = cleanText(school.description)
  const phones = schoolPhoneNumbers(school.phoneNumber)
  const website = schoolWebsiteUrl(school.webSite)
  const position = geo(school)
  const facilities = (school.tags ?? []).map(tag => cleanText(tag?.name)).filter(Boolean)
  const address = Object.fromEntries(Object.entries({
    streetAddress: schoolStreetAddress(school),
    addressLocality: cleanText(school.cityTitle),
    addressRegion: cleanText(school.stateTitle),
    postalCode: cleanText(school.zipCode),
    addressCountry: cleanText(school.countryTitle),
  }).filter(([, value]) => value))

  return {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumb(school, url, siteUrl),
      // The page is GamaTrain's; the school is what it is about.
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name,
        'breadcrumb': { '@id': `${url}#breadcrumb` },
        'mainEntity': { '@id': `${url}#school` },
        'publisher': { '@type': 'Organization', '@id': `${siteUrl}/#organization`, 'name': 'GamaTrain', 'url': siteUrl },
      },
      {
        '@type': 'School',
        '@id': `${url}#school`,
        name,
        ...(localName && localName !== name && { alternateName: localName }),
        // Only the school's own text: the meta description made up for the others isn't shown on the page.
        ...(description && { description }),
        url,
        'mainEntityOfPage': { '@id': url },
        ...(school.defaultImageUri && {
          image: [{ '@type': 'ImageObject', 'url': school.defaultImageUri.replace(/^http:\/\//, 'https://') }],
        }),
        ...(website && { sameAs: [website] }),
        ...(phones.length && { telephone: single(phones) }),
        ...(school.email && { email: school.email.trim() }),
        ...(Object.keys(address).length && { address: { '@type': 'PostalAddress', ...address } }),
        ...(position && { geo: position }),
        ...(facilities.length && {
          amenityFeature: facilities.map(facility => ({ '@type': 'LocationFeatureSpecification', 'name': facility, 'value': true })),
        }),
      },
    ],
  }
}
