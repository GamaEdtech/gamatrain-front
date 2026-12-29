const androidAppReferrer = 'android-app://com.gamatrain.app'
const storageKey = 'gama-android-app'

/** The same check without Vue state, for plain functions. Browser only. */
export const isInsideAndroidApp = () => {
  const openedByApp = document.referrer.startsWith(androidAppReferrer)
  try {
    if (openedByApp) sessionStorage.setItem(storageKey, '1')
    return sessionStorage.getItem(storageKey) === '1'
  }
  catch {
    // sessionStorage can be blocked; then only the first page knows.
    return openedByApp
  }
}

/**
 * Whether the site is running inside the Gamatrain Android app (the Play Store TWA).
 *
 * The app opens its first page with `document.referrer` set to `android-app://com.gamatrain.app`; later in-app
 * navigations and reloads lose that referrer, so the first match is kept in sessionStorage for the rest of the session.
 * Always false during server rendering: hide things with it after mount, so the server HTML stays the same for everyone.
 */
export const useAndroidApp = () => {
  const isAndroidApp = useState('is-android-app', () => false)

  onMounted(() => {
    isAndroidApp.value = isInsideAndroidApp()
  })

  return { isAndroidApp }
}
