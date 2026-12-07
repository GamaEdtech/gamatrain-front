<template>
  <v-card
    rounded="xl"
    border
    flat
    class="pa-4 pa-sm-6"
  >
    <div class="d-flex align-center ga-2 mb-1">
      <v-btn
        icon="md:arrow_back"
        variant="text"
        size="small"
        aria-label="Back"
        @click="back"
      />
      <div class="text-h6 font-weight-bold">
        {{ stepTitle }}
      </div>
    </div>
    <v-breadcrumbs
      v-if="board"
      :items="crumbs"
      density="compact"
      class="px-0 pt-0"
    />

    <div
      v-if="loading"
      class="practice-picker__grid"
    >
      <v-skeleton-loader
        v-for="n in 6"
        :key="n"
        type="list-item-avatar"
      />
    </div>
    <div
      v-else-if="!items.length"
      class="text-body-2 text-medium-emphasis py-6 text-center"
    >
      No practice questions here yet.
    </div>
    <div
      v-else
      class="practice-picker__grid"
    >
      <v-card
        v-for="item in items"
        :key="item.id"
        rounded="lg"
        border
        flat
        class="practice-picker__item pa-3 d-flex align-center ga-3"
        @click="choose(item)"
      >
        <v-avatar
          rounded="lg"
          size="44"
          :color="item.picture ? undefined : colorFor(item.id)"
        >
          <v-img
            v-if="item.picture"
            :src="item.picture"
            :alt="item.title ?? ''"
          />
          <span
            v-else
            class="text-white font-weight-bold"
          >{{ initials(item.title) }}</span>
        </v-avatar>
        <div class="flex-grow-1 min-w-0">
          <div class="text-body-1 font-weight-bold text-truncate">
            {{ item.title }}
          </div>
          <div class="text-caption text-medium-emphasis">
            {{ item.questions.toLocaleString() }} questions
          </div>
        </div>
        <v-icon color="grey">
          md:chevron_right
        </v-icon>
      </v-card>
    </div>

    <div
      v-if="board && qualification"
      class="d-flex justify-end mt-4"
    >
      <v-btn
        variant="text"
        class="text-none"
        @click="emit('picked', { boardId: board.id, boardTitle: board.title, qualificationId: qualification.id, qualificationTitle: qualification.title, syllabusId: null, syllabusTitle: null })"
      >
        Mix every subject of {{ qualification.title }}
      </v-btn>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { PracticeCatalogItemDTO, PracticeSelectionDTO } from '@/types'

// Board → qualification → subject, each with how many questions can be played.
const emit = defineEmits<{ picked: [selection: PracticeSelectionDTO], cancel: [] }>()
const api = usePractice()
const loading = ref(false)
const items = ref<PracticeCatalogItemDTO[]>([])
const board = ref<PracticeCatalogItemDTO | null>(null)
const qualification = ref<PracticeCatalogItemDTO | null>(null)

const stepTitle = computed(() => (!board.value ? 'Choose your board' : !qualification.value ? 'Choose your level' : 'Choose a subject'))
const crumbs = computed(() => [board.value?.title, qualification.value?.title].filter(Boolean).map(title => ({ title: title! })))

async function load() {
  loading.value = true
  const response = await api.getCatalog(board.value?.id, qualification.value?.id)
  items.value = response.data ?? []
  loading.value = false
}

function choose(item: PracticeCatalogItemDTO) {
  if (!board.value) {
    board.value = item
  }
  else if (!qualification.value) {
    qualification.value = item
  }
  else {
    emit('picked', {
      boardId: board.value.id,
      boardTitle: board.value.title,
      qualificationId: qualification.value.id,
      qualificationTitle: qualification.value.title,
      syllabusId: item.id,
      syllabusTitle: item.title,
    })
    return
  }
  load()
}

function back() {
  if (qualification.value)
    qualification.value = null
  else if (board.value)
    board.value = null
  else {
    emit('cancel')
    return
  }
  load()
}

const PALETTE = ['#5c6bc0', '#26a69a', '#ef6c00', '#8e24aa', '#00897b', '#d81b60', '#3949ab', '#6d4c41']
const colorFor = (id: number) => PALETTE[id % PALETTE.length]
const initials = (title: string | null) => (title ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

onMounted(load)
</script>

<style scoped>
.practice-picker__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px;
}
.practice-picker__item { cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }
.practice-picker__item:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08); }
.min-w-0 { min-width: 0; }
</style>
