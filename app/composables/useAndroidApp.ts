const androidAppReferrer = 'android-app://com.gamatrain.app'
const storageKey = 'gama-android-app'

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
    try {
      if (document.referrer.startsWith(androidAppReferrer)) {
        sessionStorage.setItem(storageKey, '1')
      }
      isAndroidApp.value = sessionStorage.getItem(storageKey) === '1'
    }
    catch {
      // sessionStorage can be blocked; then only the first page knows.
      isAndroidApp.value = document.referrer.startsWith(androidAppReferrer)
    }
  })

  return { isAndroidApp }
}
