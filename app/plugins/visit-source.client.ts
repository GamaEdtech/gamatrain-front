import { captureVisitSource } from '~/utils/visitSource'

// Before the app mounts: the router may drop the utm tags from the address, and the referrer is only the first page's.
export default defineNuxtPlugin(() => {
  isInsideAndroidApp()
  captureVisitSource()
})
