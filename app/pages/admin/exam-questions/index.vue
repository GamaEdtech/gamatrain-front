<template>
  <div class="w-100 h-100 d-flex flex-column align-start justify-start ga-4">
    <div class="w-100 d-flex flex-wrap align-center ga-3">
      <h1 class="text-h5 font-weight-bold text-grey800">
        Question bank
      </h1>
      <v-chip
        size="small"
        variant="tonal"
        color="grey700"
      >
        {{ total.toLocaleString() }} questions
      </v-chip>
      <v-spacer />
      <v-btn
        v-if="can(ADMIN_PERMISSIONS.examQuestions.create)"
        rounded="pill"
        color="primary"
        flat
        height="40"
        prepend-icon="md:add"
        to="/admin/exam-questions/edit/new"
      >
        Add question
      </v-btn>
    </div>

    <div class="w-100 d-flex flex-wrap align-center ga-2">
      <v-text-field
        v-model="text"
        placeholder="Search by id, code or text"
        prepend-inner-icon="md:search"
        density="compact"
        hide-details
        clearable
        rounded="pill"
        variant="outlined"
        class="search-field"
        @keyup.enter="search"
        @click:clear="text = ''; search()"
      />
      <v-select
        v-model="status"
        :items="statusFilters"
        item-title="title"
        item-value="value"
        label="Status"
        density="compact"
        hide-details
        rounded="pill"
        variant="outlined"
        class="filter-field"
        @update:model-value="search"
      />
      <v-select
        v-model="type"
        :items="[{ title: 'All types', value: null }, ...QUESTION_TYPES]"
        item-title="title"
        item-value="value"
        label="Type"
        density="compact"
        hide-details
        rounded="pill"
        variant="outlined"
        class="filter-field"
        @update:model-value="search"
      />
      <v-select
        v-model="level"
        :items="levelFilters"
        item-title="title"
        item-value="value"
        label="Difficulty"
        density="compact"
        hide-details
        rounded="pill"
        variant="outlined"
        class="filter-field"
        @update:model-value="search"
      />
      <admin-common-type-filters
        v-model:board-id="boardId"
        v-model:grade-id="gradeId"
        v-model:subject-id="subjectId"
        v-model:topic-id="topicId"
        with-topic
        @change="search"
      />
      <v-btn
        rounded="pill"
        color="primary"
        flat
        height="40"
        @click="search"
      >
        Search
      </v-btn>
      <v-spacer />
      <!-- Compact rows, or every question on the page opened for reading through. -->
      <v-btn-toggle
        v-model="view"
        mandatory
        density="compact"
        rounded="lg"
        variant="outlined"
        divided
        color="primary"
        @update:model-value="changeView"
      >
        <v-btn
          v-tooltip="'Compact list'"
          value="list"
          icon="md:view_list"
          aria-label="Compact list"
        />
        <v-btn
          v-tooltip="'Open every question'"
          value="open"
          icon="md:view_agenda"
          aria-label="Open every question"
        />
      </v-btn-toggle>
    </div>

    <div
      ref="list"
      class="w-100 d-flex flex-column ga-3 position-relative"
    >
      <v-progress-linear
        v-if="loading"
        indeterminate
        color="primary"
        class="position-absolute"
      />
      <admin-exam-question-review-row
        v-for="item in items"
        :key="item.id"
        :item="item"
        :open="opened.has(item.id)"
        :detail="details[item.id] ?? null"
        :saving="saving"
        :can-edit="can(ADMIN_PERMISSIONS.examQuestions.detail)"
        :can-set-status="can(ADMIN_PERMISSIONS.examQuestions.status)"
        :can-delete="can(ADMIN_PERMISSIONS.examQuestions.remove)"
        @toggle="toggle(item.id)"
        @status="changeStatus(item, $event)"
        @delete="openDelete(item)"
      />
      <div
        v-if="!loading && !items.length"
        class="py-10 text-center text-grey600"
      >
        No questions match these filters.
      </div>
    </div>

    <div class="w-100 d-flex flex-wrap align-center ga-3 pb-4">
      <span class="text-body-2 text-grey600">
        {{ total ? `Showing ${from.toLocaleString()} – ${to.toLocaleString()} of ${total.toLocaleString()} questions` : '' }}
      </span>
      <v-select
        v-model="pageSize"
        :items="pageSizes"
        density="compact"
        hide-details
        variant="outlined"
        rounded="pill"
        class="page-size-field"
        @update:model-value="search"
      />
      <v-spacer />
      <v-pagination
        v-model="page"
        :length="pageCount"
        :total-visible="6"
        density="comfortable"
        rounded="lg"
        @update:model-value="fetch"
      />
    </div>

    <admin-common-delete-modal
      v-model="showDelete"
      :loading="saving"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { AdminExamQuestionDetailDTO, AdminExamQuestionItemDTO } from '@/types'
import { QUESTION_LEVELS, QUESTION_STATUSES, QUESTION_TYPES } from '@/types'
import { ADMIN_PERMISSIONS } from '~/constants'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'Question bank' })

const { can } = useAdminAccess()
const { loading, saving, getQuestions, getQuestion, setQuestionStatus, deleteQuestion } = useExamAdmin()
const renderMath = useMathJaxRender()
const list = useTemplateRef<HTMLElement>('list')

const statusFilters = [{ title: 'All', value: null }, ...Object.entries(QUESTION_STATUSES).map(([value, title]) => ({ title, value: Number(value) }))]
const levelFilters = [{ title: 'All', value: null }, ...Object.entries(QUESTION_LEVELS).map(([value, title]) => ({ title, value: Number(value) }))]

const items = ref<AdminExamQuestionItemDTO[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const pageSizes = [{ title: '20 rows', value: 20 }, { title: '50 rows', value: 50 }, { title: '100 rows', value: 100 }]
const status = ref<number | null>(null)
const type = ref<number | null>(null)
const level = ref<number | null>(null)
const boardId = ref<string | null>(null)
const gradeId = ref<string | null>(null)
const subjectId = ref<string | null>(null)
const topicId = ref<string | null>(null)
const text = ref('')

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
const from = computed(() => (page.value - 1) * pageSize.value + 1)
const to = computed(() => Math.min(page.value * pageSize.value, total.value))

// The opened rows and the full questions loaded for them (dropped when the page changes).
const view = ref<'list' | 'open'>('list')
const opened = ref(new Set<number>())
const details = ref<Record<number, AdminExamQuestionDetailDTO>>({})

const loadDetail = async (id: number) => {
  if (details.value[id]) return
  const question = await getQuestion(id)
  if (question) details.value[id] = question
}

// A few at a time, so opening a page of 100 doesn't send 100 requests at once.
const loadDetails = async (ids: number[]) => {
  const queue = ids.filter(id => !details.value[id])
  const worker = async () => {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) await loadDetail(id)
  }
  await Promise.all(Array.from({ length: 4 }, worker))
}

const toggle = (id: number) => {
  const next = new Set(opened.value)
  if (!next.delete(id)) {
    next.add(id)
    loadDetail(id)
  }
  opened.value = next
}

const changeView = () => {
  const ids = view.value === 'open' ? items.value.map(t => t.id) : []
  opened.value = new Set(ids)
  loadDetails(ids)
}

const fetch = async () => {
  const data = await getQuestions({
    page: page.value,
    pageSize: pageSize.value,
    status: status.value,
    type: type.value,
    level: level.value,
    boardId: boardId.value,
    subjectId: subjectId.value,
    topicId: topicId.value,
    text: text.value,
  })
  items.value = data.items
  total.value = data.total
  details.value = {}
  changeView()
  await nextTick()
  await renderMath(list.value)
}

const search = async () => {
  page.value = 1
  await fetch()
}

// The row stays where it is with its new status, so a reviewer keeps their place on the page.
const changeStatus = async (item: AdminExamQuestionItemDTO, value: number) => {
  if (await setQuestionStatus(item.id, value)) {
    item.status = value
    item.lastModifyDate = new Date().toISOString()
  }
}

const selected = ref<AdminExamQuestionItemDTO | null>(null)
const showDelete = ref(false)
const openDelete = (item: AdminExamQuestionItemDTO) => {
  selected.value = item
  showDelete.value = true
}

const confirmDelete = async () => {
  if (selected.value && await deleteQuestion(selected.value.id)) {
    showDelete.value = false
    await fetch()
  }
}

onMounted(fetch)
</script>

<style scoped>
.search-field {
  min-width: 240px;
  max-width: 320px;
}

.filter-field {
  min-width: 140px;
  max-width: 200px;
}

.page-size-field {
  max-width: 130px;
}
</style>
