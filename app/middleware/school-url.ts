/** The school finder's old URLs (`/school?country=1&sort=lastModifyDate`) go to today's with a 301: they showed the same list. */
export default defineNuxtRouteMiddleware((to) => {
  const query = withoutLegacySchoolQuery(to.query)
  if (query) return navigateTo({ path: to.path, query, hash: to.hash }, { redirectCode: 301, replace: true })
})
