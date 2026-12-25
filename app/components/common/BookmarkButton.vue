<template>
  <div
    class="d-flex flex-column align-center justify-center ga-1 text-grey700 cursor-pointer text-no-wrap"
    @click="toggle"
  >
    <v-progress-circular
      v-if="loading"
      size="18"
      width="2"
      color="text-grey700"
      indeterminate
    />
    <v-icon
      v-else
      :color="bookmarked ? 'primary' : 'text-grey700'"
    >
      {{ bookmarked ? 'md:bookmark' : 'md:bookmark_outlined' }}
    </v-icon>
    <v-tooltip
      activator="parent"
      location="top"
    >
      {{ bookmarked ? 'Remove bookmark' : 'Bookmark' }}
    </v-tooltip>
  </div>
</template>

<script setup lang="ts">
import type { BookmarkContentType } from '@/composables/useBookmark'

interface IBookmarkButton {
  type: BookmarkContentType
  id: string | number
}

const props = defineProps<IBookmarkButton>()

const auth = useAuth()
const router = useRouter()
const { isBookmarked, addBookmark, removeBookmark, loading } = useBookmark()

const bookmarked = ref(false)

const redirectToLogin = () => {
  router.push({})
  setTimeout(() => {
    router.push({ query: { auth_form: 'login', auth_noredirect: 'true' } })
  }, 100)
}

// The saved state is the signed-in user's own: read in the browser only, so cached pages stay the same for everyone.
const loadState = async () => {
  bookmarked.value = auth.isAuthenticated.value ? await isBookmarked(props.type, props.id) : false
}

onMounted(loadState)
watch(() => [props.type, props.id, auth.isAuthenticated.value], loadState)

const toggle = async () => {
  if (loading.value) return

  if (!auth.isAuthenticated.value) {
    redirectToLogin()
    return
  }

  if (bookmarked.value) {
    if (await removeBookmark(props.type, props.id)) bookmarked.value = false
  }
  else if (await addBookmark(props.type, props.id)) {
    bookmarked.value = true
  }
}
</script>
