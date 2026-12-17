/** A school page's view count: see useContentViews. */
export const useSchoolViews = (schoolId: () => number | undefined, initial: () => number | undefined) =>
  useContentViews('schools', schoolId, initial)
