<template>
  <div class="w-100 h-100 d-flex flex-column align-start justify-start">
    <div class="w-100 d-flex flex-wrap align-center ga-2">
      <v-select
        v-model="status"
        :items="STATUSES"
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
      <!-- Three choices, all visible: one click, nothing hidden behind a clear icon. -->
      <v-btn-toggle
        v-model="commentFilter"
        mandatory
        density="compact"
        variant="outlined"
        divided
        rounded="pill"
        color="primary"
        aria-label="Comment"
        @update:model-value="search"
      >
        <v-btn
          v-for="option in COMMENT_FILTERS"
          :key="option.value"
          :value="option.value"
          class="text-none"
        >
          {{ option.title }}
        </v-btn>
      </v-btn-toggle>
      <v-text-field
        v-model="examId"
        label="Exam id"
        type="number"
        density="compact"
        hide-details
        clearable
        rounded="pill"
        variant="outlined"
        class="filter-field"
        @keyup.enter="search"
        @click:clear="examId = ''; search()"
      />
    </div>

    <common-data-table
      v-model:page="page"
      v-model:page-size="pageSize"
      :headers="headers"
      :items="items"
      :page-count="Math.ceil(total / pageSize)"
      :total-count="total"
      :page-size-options="pageSizes"
      :loading="loading"
      item-label="Reviews"
      class="mt-4"
      @update:page="fetch"
      @update:page-size="search"
    />

    <!-- Hiding asks for an optional note the author sees. -->
    <v-dialog
      v-model="showHide"
      max-width="480"
    >
      <v-card
        rounded="xl"
        class="pa-4"
      >
        <v-card-title class="text-h6">
          Hide this review
        </v-card-title>
        <v-card-text>
          <v-textarea
            v-model="note"
            label="Note for its author (optional)"
            variant="outlined"
            rows="2"
            counter="300"
            maxlength="300"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="showHide = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="error"
            variant="flat"
            :loading="saving"
            @click="confirmHide"
          >
            Hide
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Changing a comment (e.g. removing junk) needs the caller's authenticator code; the rating and status stay. -->
    <v-dialog
      v-model="showEdit"
      max-width="520"
    >
      <v-card
        rounded="xl"
        class="pa-4"
      >
        <v-card-title class="text-h6">
          Edit comment
        </v-card-title>
        <v-card-text>
          <p class="text-body-2 text-grey600 mb-3">
            {{ editing?.examTitle || `#${editing?.examId}` }} · {{ '★'.repeat(editing?.rating ?? 0) }}
          </p>
          <v-textarea
            v-model="editText"
            label="Comment"
            variant="outlined"
            rows="3"
            auto-grow
            counter="1000"
            maxlength="1000"
            hint="Leave empty to remove the comment (its points are taken back)."
            persistent-hint
          />
          <admin-common-two-factor-code-field v-model="editCode" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="showEdit = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            :loading="saving"
            :disabled="!/^\d{6}$/.test(editCode)"
            @click="saveEdit"
          >
            {{ editText.trim() ? 'Save' : 'Remove comment' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import type { ApiResult, DataTableHeader } from '@/types'

// Exam reviews are public at once; staff hide a bad one here (and can show it again), or edit its comment with their
// authenticator code.
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'Exam reviews' })

interface ReviewRow {
  id: number
  examId: number
  examTitle: string | null
  userName: string | null
  rating: number
  comment: string | null
  status: string | { name: string }
  rejectionComment: string | null
  creationDate: string
  lastModifyDate: string | null
}

const STATUSES = [{ title: 'Shown', value: 'Confirmed' }, { title: 'Hidden', value: 'Rejected' }, { title: 'All', value: null }]
// All by default, so the list shows every review and an edited one doesn't seem to vanish.
const COMMENT_FILTERS = [{ title: 'All', value: 'all' }, { title: 'With comment', value: 'with' }, { title: 'Rating only', value: 'without' }] as const
type CommentFilter = typeof COMMENT_FILTERS[number]['value']
const statusName = (value: ReviewRow['status']) => (typeof value === 'string' ? value : value?.name ?? '')

const { handleApiResponseError, handleApiCatchError } = useApiErrorHandler()
const { $toast } = useNuxtApp()

const headers: DataTableHeader<ReviewRow>[] = [
  { title: 'Date', key: 'creationDate', sortable: false, width: '9vw', type: 'date', dateFormat: 'DD/MM/YYYY HH:mm' },
  {
    title: 'Exam',
    key: 'examTitle',
    sortable: false,
    width: '18vw',
    type: 'link',
    target: '_blank',
    getText: item => item.examTitle || `#${item.examId}`,
    getTo: item => `/exam/${item.examId}`,
  },
  { title: 'By', key: 'userName', sortable: false, width: '10vw', emptyText: '-' },
  { title: 'Stars', key: 'rating', sortable: false, width: '5vw', getText: item => '★'.repeat(item.rating) },
  { title: 'Comment', key: 'comment', sortable: false, width: '26vw', emptyText: '-' },
  {
    title: 'Status',
    key: 'status',
    sortable: false,
    width: '7vw',
    type: 'chip',
    getText: item => (statusName(item.status) === 'Rejected' ? 'Hidden' : 'Shown'),
    getChipColor: item => (statusName(item.status) === 'Rejected' ? 'error' : 'success'),
  },
  {
    title: 'Action',
    key: 'Action',
    sortable: false,
    width: '7vw',
    type: 'actions',
    actions: [
      { icon: 'md:edit', tooltip: 'Edit comment', onClick: item => openEdit(item) },
      { icon: 'md:visibility_off', tooltip: 'Hide', show: item => statusName(item.status) !== 'Rejected', onClick: item => openHide(item) },
      { icon: 'md:visibility', tooltip: 'Show again', show: item => statusName(item.status) === 'Rejected', onClick: item => moderate(item.id, true) },
    ],
  },
]

const items = ref<ReviewRow[]>([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const page = ref(1)
const pageSize = ref(20)
const pageSizes = [{ label: '20 Rows', value: 20 }, { label: '50 Rows', value: 50 }, { label: '100 Rows', value: 100 }]
const status = ref<string | null>('Confirmed')
const commentFilter = ref<CommentFilter>('all')
const examId = ref('')

const fetch = async () => {
  loading.value = true
  try {
    const query: Record<string, string | number | boolean> = { page: page.value, pageSize: pageSize.value }
    if (status.value) query.status = status.value
    if (commentFilter.value !== 'all') query.withComment = commentFilter.value === 'with'
    if (examId.value) query.examId = examId.value
    const response = await useApiService.get<ApiResult<{ total: number, items: ReviewRow[] }>>('/api/v2/admin/exams/reviews', query)
    if (response.succeeded && response.data) {
      items.value = response.data.items
      total.value = response.data.total
    }
    else {
      handleApiResponseError(response)
    }
  }
  catch (err: unknown) {
    handleApiCatchError(err)
  }
  finally {
    loading.value = false
  }
}

const search = async () => {
  page.value = 1
  await fetch()
}

const moderate = async (id: number, confirm: boolean, rejectionComment?: string) => {
  saving.value = true
  try {
    const response = await useApiService.put<ApiResult<boolean>>(`/api/v2/admin/exams/reviews/${id}/status`, { confirm, rejectionComment })
    if (response.succeeded) {
      $toast.success(confirm ? 'Review shown.' : 'Review hidden.')
      await fetch()
      return true
    }
    handleApiResponseError(response)
  }
  catch (err: unknown) {
    handleApiCatchError(err)
  }
  finally {
    saving.value = false
  }
  return false
}

const showHide = ref(false)
const note = ref('')
const hiding = ref<ReviewRow | null>(null)
const openHide = (item: ReviewRow) => {
  hiding.value = item
  note.value = ''
  showHide.value = true
}

const confirmHide = async () => {
  if (hiding.value && await moderate(hiding.value.id, false, note.value)) showHide.value = false
}

const showEdit = ref(false)
const editing = ref<ReviewRow | null>(null)
const editText = ref('')
const editCode = ref('')
const openEdit = (item: ReviewRow) => {
  editing.value = item
  editText.value = item.comment ?? ''
  editCode.value = ''
  showEdit.value = true
}

const saveEdit = async () => {
  if (!editing.value) return
  saving.value = true
  try {
    const response = await useApiService.put<ApiResult<boolean>>(`/api/v2/admin/exams/reviews/${editing.value.id}/comment`, {
      comment: editText.value,
      twoFactorCode: editCode.value,
    })
    if (response.succeeded) {
      // Updated in place: the row stays where it is (with its stars) until the filter or page changes.
      const text = editText.value.trim()
      const id = editing.value.id
      items.value = items.value.map(row => (row.id === id ? { ...row, comment: text || null, lastModifyDate: new Date().toISOString() } : row))
      $toast.success(text ? 'Comment saved.' : 'Comment removed, the rating stays.')
      showEdit.value = false
    }
    else {
      editCode.value = ''
      handleApiResponseError(response)
    }
  }
  catch (err: unknown) {
    handleApiCatchError(err)
  }
  finally {
    saving.value = false
  }
}

onMounted(fetch)
</script>

<style scoped>
.filter-field {
  min-width: 170px;
  max-width: 220px;
}
</style>
