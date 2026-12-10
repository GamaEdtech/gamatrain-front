<template>
  <nav
    v-if="items.length"
    class="curriculum-browse w-100 d-flex flex-column ga-2"
    :aria-label="heading"
  >
    <h2 class="curriculum-browse__heading text-brandNavy font-weight-bold">
      {{ heading }}
    </h2>
    <div class="d-flex flex-wrap ga-2">
      <v-chip
        v-for="item in items"
        :key="item.id"
        :to="links[item.id]"
        color="primary"
        variant="outlined"
        rounded="lg"
        class="curriculum-browse__chip font-weight-semibold"
      >
        {{ item.title }}
      </v-chip>
    </div>
  </nav>
</template>

<script setup lang="ts">
import type { CurriculumPublicItemDTO, SearchServiceId } from '@/types'

/*
 * A board's or level's list with no subject chosen: its next step as links to their own lists (a level's subjects, a
 * board's levels), only those with content of this list's type (curriculum/browse), so a visitor who came for one subject
 * gets to it in one click and no link opens an empty list. Server-rendered with each list's own URL (useSearchLinks),
 * which search engines follow too.
 */
const props = defineProps<{
  service: SearchServiceId
  board?: string
  level?: string
}>()

const heading = computed(() => (props.level ? 'Browse by subject' : 'Browse by level'))

const key = computed(() => (props.board ? `curriculum-browse-${props.service}-${props.board}-${props.level ?? ''}` : ''))
const { data } = await useAsyncData(
  () => key.value || 'curriculum-browse-none',
  () => key.value
    ? curriculumGet<CurriculumPublicItemDTO[]>('browse', { type: props.service, section: props.board, base: props.level })
    : Promise.resolve(null),
  { watch: [key], default: () => null },
)

const items = computed(() => (data.value ?? [])
  .filter(item => item.legacyId && item.name?.trim())
  // With its code, as the site names a subject elsewhere: a level can have two syllabi of one name (0893 and 1113 Science).
  .map(item => ({ id: String(item.legacyId), title: item.code ? `${item.name!.trim()} (${item.code})` : item.name!.trim() })))

const { links } = useSearchLinks<string>(() => Object.fromEntries(items.value.map(item => [
  item.id,
  props.level
    ? { type: props.service, section: props.board, base: props.level, lesson: item.id }
    : { type: props.service, section: props.board, base: item.id },
])))
</script>

<style scoped>
/* px sizes: the app's 10px root font size makes Vuetify's rem-based type scale too small */
.curriculum-browse__heading {
  font-size: 16px;
  line-height: 24px;
}

.curriculum-browse__chip {
  font-size: 14px;
}
</style>
