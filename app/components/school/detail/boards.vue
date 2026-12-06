<template>
  <!-- Hidden while empty; it's asked for in the "Fill in the gaps" card, which opens the editor here. -->
  <section
    :class="['detail-section', { 'd-none': !schoolBoards.length }]"
    aria-labelledby="boards-title"
  >
    <div class="section-head">
      <h2
        id="boards-title"
        class="section-title"
      >
        Education board
      </h2>
      <v-btn
        variant="text"
        color="info"
        size="small"
        class="text-none gtext-t5 px-2 section-action"
        @click="openModalContribute"
      >
        Edit
      </v-btn>
    </div>
    <div
      class="d-flex flex-wrap ga-2"
    >
      <!-- An enabled board links to its past papers search (the page search engines index); a hidden board has no content yet. -->
      <v-chip
        v-for="board in schoolBoards"
        :key="board.code"
        :to="board.isEnabled ? boardSearchLink(board) : undefined"
        color="secondary"
        variant="flat"
        label
        size="large"
        class="bg-grey50 font-weight-bold gtext-t5"
      >
        <!-- Board logos are content images, not interface icons. -->
        <template
          v-if="boardLogoSrc(board)"
          #prepend
        >
          <img
            :src="boardLogoSrc(board)"
            alt=""
            width="22"
            height="22"
            loading="lazy"
            class="mr-2"
          >
        </template>
        {{ board.title }}
      </v-chip>
    </div>

    <v-dialog
      v-model="dialogModel"
      max-width="500"
      :fullscreen="!mdAndUp"
    >
      <div class="w-100 d-flex flex-wrap flex-column bg-surface pa-6 rounded-xl mobile-style">
        <div class="d-flex align-center">
          <span class="text-h6 font-weight-bold">Which boards does this school follow?</span>
          <v-spacer />
          <v-btn
            variant="text"
            icon
            aria-label="Close"
            @click="closeModal"
          >
            <v-icon
              size="x-large"
              color="grey400"
            >
              md:close
            </v-icon>
          </v-btn>
        </div>
        <div
          v-if="isLoadingBoard"
          class="w-100 d-flex flex-wrap align-center my-6 ga-2"
        >
          <v-skeleton-loader
            v-for="size in sizeSkeletonBoard"
            :key="size"
            :width="size"
            height="48"
            class="bg-transparent rounded-lg"
          />
        </div>
        <div
          v-else
          class="w-100 d-flex flex-wrap align-center justify-center my-6 ga-2"
        >
          <v-btn
            v-for="board in boards"
            :key="board.code"
            flat
            :color="selectedBoards.includes(Number(board.code)) ? `grey700` : `grey200`"
            height="48"
            rounded="lg"
            :aria-pressed="selectedBoards.includes(Number(board.code))"
            @click="chooseBoard(board)"
          >
            <img
              v-if="boardLogoSrc(board)"
              :src="boardLogoSrc(board)"
              alt=""
              width="26"
              height="26"
              class="mr-1"
            >
            <span :class="`font-weight-bold text-body-1 ${selectedBoards.includes(Number(board.code)) ? `text-white` : `text-grey900`}`">{{ board.title }}</span>
          </v-btn>
        </div>
        <v-btn
          class="w-100 text-black font-weight-bold text-body-1 ma-auto"
          rounded="pill"
          color="primary"
          max-width="300"
          flat
          :loading="loadingContribute"
          @click="saveBoards"
        >
          Save
        </v-btn>
      </div>
    </v-dialog>
  </section>
</template>

<script setup>
import { useDisplay } from 'vuetify'

const props = defineProps({
  schoolBoards: {
    type: Array,
    default: () => [],
  },
})

// Each board's past paper list at its own URL (/search/past-papers/cambridge), worked out in the server's render.
const { links: boardLinks } = useSearchLinks(() => Object.fromEntries(props.schoolBoards.filter(board => board.code).map(board => [String(board.code), { type: 'paper', section: board.code }])))
const boardSearchLink = board => boardLinks.value[String(board.code)]

const { loadingGetData: isLoadingBoard, data: boards, getData: getBoards } = useBoard()
const { $toast } = useNuxtApp()
const { mdAndUp } = useDisplay()
const route = useRoute()
const { requireSignIn } = useContributeGate()

const selectedBoards = ref([])
const loadingContribute = ref(false)
const sizeSkeletonBoard = [100, 110, 90, 120, 90, 84]
const dialogModel = ref(false)

function closeModal() {
  dialogModel.value = false
}

// The board list is only needed once the editor opens.
async function openModalContribute() {
  if (!requireSignIn()) return
  // Boards are picked by their code (the lookup id the curriculum model and the rest of the site use).
  selectedBoards.value = props.schoolBoards.map(item => Number(item.code))
  dialogModel.value = true
  if (!boards.value?.length) await getBoards()
}

function chooseBoard(board) {
  const code = Number(board.code)
  selectedBoards.value = selectedBoards.value.includes(code)
    ? selectedBoards.value.filter(item => item !== code)
    : [...selectedBoards.value, code]
}

async function saveBoards() {
  loadingContribute.value = true
  try {
    const response = await useApiService.post(
      `/api/v2/schools/${route.params.id}/contributions`,
      { boardCodes: selectedBoards.value },
    )
    if (response.succeeded) {
      $toast?.success('Thank you! Your contribution has been submitted and is pending review.')
      dialogModel.value = false
    }
    else {
      $toast?.error(response?.errors?.[0]?.message || 'Failed to update Boards')
    }
  }
  catch (err) {
    if (err.response && (err.response.status === 401 || err.response.status === 403)) {
      $toast?.error('Please login to update the education board')
    }
    else {
      $toast?.error('Failed to update Boards')
    }
  }
  finally {
    loadingContribute.value = false
  }
}

defineExpose({ openModal: openModalContribute })
</script>

<style scoped>
@media only screen and (max-width: 960px) {
  .mobile-style {
    position: absolute;
    bottom: 0;
    border-radius: 24px 24px 0 0 !important;
  }
}
</style>
