<template>
  <v-container class="d-flex flex-column ga-4">
    <div>
      <h1 class="text-h5 font-weight-bold text-grey900">
        Practice scenarios
      </h1>
      <p class="ma-0 mt-1 text-body-2 text-grey600">
        A scenario tells a question as a mission in the practice game: the options become items the robot carries to a
        target. The writer's scenarios play at once. Take a bad one off the game, or leave a comment with a priority: it
        keeps playing and joins the rewrite queue, highest priority first, to be rewritten from your comment.
      </p>
    </div>

    <div class="d-flex flex-wrap align-center ga-3">
      <v-tabs
        v-model="tab"
        color="primary"
        density="comfortable"
        @update:model-value="reload(1)"
      >
        <v-tab
          v-for="item in TABS"
          :key="item.value"
          :value="item.value"
          class="text-none"
        >
          {{ item.title }}
        </v-tab>
      </v-tabs>
      <v-spacer />
      <v-select
        v-model="levelId"
        :items="levels"
        item-title="title"
        item-value="id"
        label="Level"
        density="compact"
        hide-details
        clearable
        variant="outlined"
        class="scenarios__filter"
        @update:model-value="changeLevel"
      />
      <v-select
        v-model="subjectId"
        :items="subjects"
        item-title="title"
        item-value="id"
        label="Subject"
        density="compact"
        hide-details
        clearable
        variant="outlined"
        class="scenarios__filter"
        :disabled="!levelId"
        @update:model-value="reload(1)"
      />
    </div>

    <v-skeleton-loader
      v-if="loading"
      type="card, card"
    />

    <!-- Questions that could get a scenario -->
    <template v-else-if="tab === 'candidates'">
      <v-alert
        v-if="!candidates.length"
        type="info"
        variant="tonal"
      >
        Every playable question here has a scenario (boss questions never need one).
      </v-alert>
      <v-card
        v-for="candidate in candidates"
        :key="candidate.questionId"
        border
        flat
        rounded="lg"
        class="pa-4"
      >
        <div class="d-flex align-start ga-4">
          <div class="flex-grow-1 min-w-0">
            <div class="text-caption text-grey600">
              #{{ candidate.questionId }} · {{ candidate.syllabusTitle }}
            </div>
            <div class="text-body-1 font-weight-medium">
              {{ candidate.text }}
            </div>
            <div class="scenarios__options">
              <span
                v-for="(option, index) in candidate.options"
                :key="index"
              ><b>{{ LETTERS[index] }}</b> {{ option }}</span>
            </div>
          </div>
          <v-btn
            color="primary"
            variant="flat"
            class="text-none"
            prepend-icon="md:edit"
            @click="openEditor(candidate.questionId, candidate.text, candidate.options, null)"
          >
            Write scenario
          </v-btn>
        </div>
      </v-card>
    </template>

    <!-- Scenarios -->
    <template v-else>
      <v-alert
        v-if="!list.items.length"
        type="info"
        variant="tonal"
      >
        {{ EMPTY[tab] ?? 'No scenarios here.' }}
      </v-alert>
      <v-card
        v-for="scenario in list.items"
        :key="scenario.questionId"
        border
        flat
        rounded="lg"
        class="pa-4"
      >
        <div class="scenarios__row">
          <practice-scenario-preview
            :target="scenario.target"
            :item="scenario.item"
            :options="scenario.options"
            playable
          />
          <div class="min-w-0 d-flex flex-column ga-2">
            <div class="d-flex flex-wrap align-center ga-2">
              <v-chip
                size="small"
                :color="STATUS_COLORS[scenario.status] ?? 'grey'"
                variant="tonal"
              >
                {{ scenario.status }}
              </v-chip>
              <v-chip
                size="small"
                variant="outlined"
              >
                {{ scenario.target }} · {{ scenario.item }}
              </v-chip>
              <span class="text-caption text-grey600">#{{ scenario.questionId }} · {{ scenario.syllabusTitle }}</span>
            </div>
            <div class="text-subtitle-1 font-weight-bold">
              {{ scenario.mission }}
            </div>
            <div
              v-if="scenario.success"
              class="text-body-2 text-success"
            >
              On a right answer: {{ scenario.success }}
            </div>
            <v-alert
              v-if="scenario.feedback"
              :color="priorityColor(scenario.feedbackPriority)"
              variant="tonal"
              density="compact"
              icon="md:rate_review"
            >
              <div class="d-flex flex-wrap align-center ga-2">
                <b>{{ scenario.feedbackPriority }} priority</b>
                <span>{{ scenario.feedback }}</span>
              </div>
            </v-alert>
            <v-divider />
            <div class="text-caption text-grey600">
              The question
            </div>
            <div
              :ref="el => mathRoots.push(el as HTMLElement)"
              class="text-body-2 scenarios__question"
              v-html="scenario.questionText"
            />
            <div class="scenarios__options">
              <span
                v-for="(option, index) in scenario.options"
                :key="index"
              ><b>{{ LETTERS[index] }}</b> <span v-html="option" /></span>
            </div>
            <div class="d-flex flex-wrap ga-2 mt-1">
              <v-btn
                v-if="scenario.status !== 'Confirmed'"
                color="success"
                variant="flat"
                class="text-none"
                prepend-icon="md:check"
                :loading="busy === scenario.questionId"
                @click="review(scenario.questionId, true)"
              >
                {{ scenario.status === 'Rejected' ? 'Put back live' : 'Approve' }}
              </v-btn>
              <v-btn
                v-if="scenario.status !== 'Rejected'"
                color="error"
                variant="tonal"
                class="text-none"
                prepend-icon="md:block"
                :loading="busy === scenario.questionId"
                @click="review(scenario.questionId, false)"
              >
                {{ scenario.status === 'Confirmed' ? 'Take off the game' : 'Reject' }}
              </v-btn>
              <v-btn
                variant="tonal"
                color="warning"
                class="text-none"
                prepend-icon="md:rate_review"
                @click="openComment(scenario)"
              >
                {{ scenario.feedback ? 'Change comment' : 'Comment' }}
              </v-btn>
              <v-btn
                variant="tonal"
                class="text-none"
                prepend-icon="md:edit"
                @click="openEditor(scenario.questionId, scenario.questionText, scenario.options, scenario)"
              >
                Edit
              </v-btn>
              <v-btn
                variant="text"
                color="error"
                class="text-none"
                prepend-icon="md:delete"
                @click="removing = scenario.questionId"
              >
                Delete
              </v-btn>
            </div>
          </div>
        </div>
      </v-card>
      <v-pagination
        v-if="pages > 1"
        v-model="page"
        :length="pages"
        density="comfortable"
        @update:model-value="reload(page)"
      />
    </template>

    <!-- Write or edit a scenario -->
    <v-dialog
      v-model="editorOpen"
      max-width="980"
    >
      <v-card
        v-if="editor"
        rounded="lg"
      >
        <v-card-title class="text-h6">
          {{ editor.isNew ? 'Write a scenario' : 'Edit the scenario' }}
        </v-card-title>
        <v-card-text>
          <div class="scenarios__row">
            <div class="d-flex flex-column ga-3">
              <practice-scenario-preview
                :target="editor.target"
                :item="editor.item"
                :options="editor.options"
                playable
              />
              <div class="text-caption text-grey600">
                #{{ editor.questionId }}
              </div>
              <div
                class="text-body-2"
                v-html="editor.questionText"
              />
            </div>
            <div class="d-flex flex-column ga-3">
              <v-alert
                v-if="editor.feedback"
                type="warning"
                variant="tonal"
                density="compact"
              >
                Rewriting for: {{ editor.feedback }} (saving clears the comment)
              </v-alert>
              <v-textarea
                v-model="editor.mission"
                label="Mission"
                hint="One or two sentences that end in the question. Plain text; keep the facts right."
                persistent-hint
                counter="400"
                rows="3"
                auto-grow
                variant="outlined"
              />
              <div class="d-flex ga-3">
                <v-select
                  v-model="editor.target"
                  :items="TARGETS"
                  label="Target"
                  variant="outlined"
                  hide-details
                />
                <v-select
                  v-model="editor.item"
                  :items="ITEMS"
                  label="Item"
                  variant="outlined"
                  hide-details
                />
              </div>
              <v-text-field
                v-model="editor.success"
                label="On a right answer (optional)"
                counter="200"
                variant="outlined"
              />
              <v-checkbox
                v-model="editor.confirm"
                label="Live now (played from the next round); off leaves it waiting for review"
                hide-details
                density="compact"
              />
              <v-alert
                v-if="editorError"
                type="error"
                variant="tonal"
                density="compact"
              >
                {{ editorError }}
              </v-alert>
            </div>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            class="text-none"
            @click="editorOpen = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            class="text-none"
            :loading="saving"
            :disabled="!editor.mission.trim()"
            @click="save"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- A rewrite comment: keeps the scenario live -->
    <v-dialog
      v-model="commentOpen"
      max-width="560"
    >
      <v-card
        v-if="commenting"
        rounded="lg"
      >
        <v-card-title class="text-h6">
          Comment for a rewrite
        </v-card-title>
        <v-card-text class="d-flex flex-column ga-3">
          <div class="text-body-2 text-grey600">
            #{{ commenting.questionId }} · {{ commenting.mission }}
          </div>
          <v-textarea
            v-model="commentText"
            label="What should change?"
            hint="The scenario keeps playing; the writer rewrites it from this. Leave empty to clear the comment."
            persistent-hint
            counter="500"
            rows="3"
            auto-grow
            variant="outlined"
          />
          <div>
            <div class="text-caption text-grey600 mb-1">
              Priority
            </div>
            <v-btn-toggle
              v-model="commentPriority"
              mandatory
              divided
              variant="outlined"
              density="comfortable"
            >
              <v-btn
                v-for="priority in PRIORITIES"
                :key="priority.value"
                :value="priority.value"
                :color="priority.color"
                class="text-none"
              >
                {{ priority.value }}
              </v-btn>
            </v-btn-toggle>
            <div class="text-caption text-grey600 mt-1">
              {{ PRIORITIES.find(t => t.value === commentPriority)?.title }}
            </div>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            class="text-none"
            @click="commentOpen = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            class="text-none"
            :loading="saving"
            :disabled="(commentText.length > 500) || (!commentText.trim() && !commenting.feedback)"
            @click="sendComment"
          >
            {{ commentText.trim() ? 'Send to the rewrite queue' : 'Clear the comment' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      :model-value="removing !== null"
      max-width="420"
      @update:model-value="removing = null"
    >
      <v-card rounded="lg">
        <v-card-title>Delete this scenario?</v-card-title>
        <v-card-text>The question goes back to answer blocks and to the list of questions without a scenario.</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            class="text-none"
            @click="removing = null"
          >
            Cancel
          </v-btn>
          <v-btn
            color="error"
            variant="flat"
            class="text-none"
            @click="remove"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="toast.show"
      :color="toast.color"
      timeout="2500"
    >
      {{ toast.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import type { PracticeCatalogItemDTO, PracticeScenarioAdminDTO, PracticeScenarioPriority, PracticeScenarioCandidateDTO, PracticeScenarioListDTO } from '@/types'

// The review of the practice game's scenarios: approve or reject what the AI writer (or a person) wrote, edit it, or
// write one for a question without. Delegable content work. Not linked from the menu yet.
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})
useHead({ title: 'Practice scenarios' })

const TABS = [
  { title: 'Live', value: 'Confirmed' },
  { title: 'Rewrite queue', value: 'feedback' },
  { title: 'Waiting for review', value: 'Review' },
  { title: 'Taken off', value: 'Rejected' },
  { title: 'Needs a scenario', value: 'candidates' },
]
const PRIORITIES: { value: PracticeScenarioPriority, title: string, color: string }[] = [
  { value: 'High', title: 'High: wrong or gives the answer away', color: 'error' },
  { value: 'Normal', title: 'Normal', color: 'warning' },
  { value: 'Low', title: 'Low: a polish', color: 'info' },
]
const priorityColor = (priority: string | null) => PRIORITIES.find(t => t.value === priority)?.color ?? 'grey'
// Must match the backend's PracticeRules.ScenarioTargets / ScenarioItems.
const TARGETS = ['reactor', 'door', 'rocket', 'portal', 'bridge', 'cauldron']
const ITEMS = ['canister', 'key', 'crystal', 'gear', 'potion', 'battery']
const LETTERS = ['A', 'B', 'C', 'D']
const STATUS_COLORS: Record<string, string> = { Review: 'warning', Confirmed: 'success', Rejected: 'error' }
const PAGE_SIZE = 10
const EMPTY: Record<string, string> = { Review: 'Nothing waits for review.', feedback: 'No comments wait for a rewrite.' }

const api = usePractice()
const renderMath = useMathJaxRender()

const tab = ref('Confirmed')
const page = ref(1)
const loading = ref(false)
const list = ref<PracticeScenarioListDTO>({ items: [], total: 0 })
const candidates = ref<PracticeScenarioCandidateDTO[]>([])
const pages = computed(() => Math.ceil(list.value.total / PAGE_SIZE))
const busy = ref<number | null>(null)
const removing = ref<number | null>(null)
const toast = reactive({ show: false, text: '', color: 'success' })
const mathRoots: HTMLElement[] = []

const levels = ref<PracticeCatalogItemDTO[]>([])
const subjects = ref<PracticeCatalogItemDTO[]>([])
const levelId = ref<number | null>(null)
const subjectId = ref<number | null>(null)

function notify(text: string, color = 'success') {
  Object.assign(toast, { show: true, text, color })
}

async function reload(to = page.value) {
  page.value = to
  loading.value = true
  mathRoots.length = 0
  if (tab.value === 'candidates') {
    const response = await api.getScenarioCandidates({ syllabusId: subjectId.value, take: 30 })
    candidates.value = response.data ?? []
  }
  else {
    const feedback = tab.value === 'feedback'
    const response = await api.getScenarios({ status: feedback ? null : tab.value, syllabusId: subjectId.value, feedback: feedback || undefined, page: page.value, size: PAGE_SIZE })
    list.value = response.data ?? { items: [], total: 0 }
  }
  loading.value = false
  nextTick(() => mathRoots.forEach(el => el && renderMath(el)))
}

async function changeLevel() {
  subjectId.value = null
  subjects.value = levelId.value ? ((await api.getCatalog(levelId.value)).data ?? []) : []
  reload(1)
}

async function review(questionId: number, approve: boolean) {
  busy.value = questionId
  const response = await api.reviewScenario(questionId, approve)
  busy.value = null
  if (response.succeeded) {
    notify(approve ? 'Live: it plays from the next round.' : 'Taken off the game: the question plays as answer blocks.')
    reload()
  }
}

async function remove() {
  const id = removing.value
  removing.value = null
  if (id !== null && (await api.deleteScenario(id)).succeeded) {
    notify('Deleted.')
    reload()
  }
}

// ---- rewrite comment ----

const commentOpen = ref(false)
const commenting = ref<PracticeScenarioAdminDTO | null>(null)
const commentText = ref('')
const commentPriority = ref<PracticeScenarioPriority>('Normal')

function openComment(scenario: PracticeScenarioAdminDTO) {
  commenting.value = scenario
  commentText.value = scenario.feedback ?? ''
  commentPriority.value = scenario.feedbackPriority ?? 'Normal'
  commentOpen.value = true
}

async function sendComment() {
  const scenario = commenting.value
  if (!scenario)
    return
  saving.value = true
  const comment = commentText.value.trim() || null
  const response = await api.commentScenario(scenario.questionId, { comment, priority: commentPriority.value })
  saving.value = false
  if (response.succeeded) {
    commentOpen.value = false
    notify(comment ? `In the rewrite queue (${commentPriority.value}); it keeps playing.` : 'Comment cleared.')
    reload()
  }
}

// ---- editor ----

interface Editor {
  isNew: boolean
  questionId: number
  questionText: string | null
  options: (string | null)[]
  mission: string
  target: string
  item: string
  success: string
  confirm: boolean
  feedback: string | null
}

const editorOpen = ref(false)
const editor = ref<Editor | null>(null)
const editorError = ref('')
const saving = ref(false)

function openEditor(questionId: number, questionText: string | null, options: (string | null)[], scenario: PracticeScenarioAdminDTO | null) {
  editorError.value = ''
  editor.value = {
    isNew: !scenario,
    questionId,
    questionText,
    options,
    mission: scenario?.mission ?? '',
    target: scenario?.target ?? 'reactor',
    item: scenario?.item ?? 'canister',
    success: scenario?.success ?? '',
    confirm: !scenario || scenario.status !== 'Review',
    feedback: scenario?.feedback ?? null,
  }
  editorOpen.value = true
}

async function save() {
  const e = editor.value
  if (!e)
    return
  saving.value = true
  editorError.value = ''
  const response = await api.saveScenario(e.questionId, {
    mission: e.mission.trim(),
    target: e.target,
    item: e.item,
    success: e.success.trim() || null,
    confirm: e.confirm,
  })
  saving.value = false
  if (!response.succeeded) {
    editorError.value = response.errors?.[0]?.message ?? 'Couldn\'t save it.'
    return
  }
  editorOpen.value = false
  notify(e.confirm ? 'Saved: live from the next round.' : 'Saved: it waits for review.')
  reload()
}

onMounted(async () => {
  levels.value = (await api.getCatalog()).data ?? []
  reload(1)
})
</script>

<style scoped>
.scenarios__filter { max-width: 220px; min-width: 160px; }
.scenarios__row {
  display: grid;
  grid-template-columns: minmax(260px, 380px) 1fr;
  gap: 20px;
  align-items: start;
}
.scenarios__options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin-top: 6px;
  font-size: 0.85rem;
}
.scenarios__options b { color: rgb(var(--v-theme-primary)); }
.scenarios__options :deep(p), .scenarios__question :deep(p) { display: inline; margin: 0; }
@media (max-width: 760px) {
  .scenarios__row { grid-template-columns: 1fr; }
}
</style>
