<template>
  <v-card
    ref="root"
    variant="flat"
    rounded="lg"
    class="question-row w-100 border-sm"
    :class="{ 'question-row--open': open }"
  >
    <div class="question-row__head d-flex align-center ga-3 pa-3 text-grey800">
      <v-btn
        :icon="open ? 'md:expand_less' : 'md:expand_more'"
        :aria-label="open ? 'Hide the question' : 'Show the question'"
        :aria-expanded="open"
        size="small"
        variant="text"
        color="grey700"
        @click="emit('toggle')"
      />

      <div class="question-row__id d-flex flex-column align-start ga-1">
        <span class="text-subtitle-1 font-weight-bold">#{{ item.id }}</span>
        <v-chip
          v-if="item.subjectTitle"
          size="x-small"
          color="info"
          variant="tonal"
          label
          class="question-row__subject"
        >
          {{ item.subjectTitle }}
        </v-chip>
      </div>

      <!-- Collapsed: the excerpt, TeX kept for MathJax. Keyed by its text so MathJax gets a fresh element on change. -->
      <div
        v-if="!open"
        :key="`${item.id}:${item.excerpt}`"
        class="question-row__excerpt text-body-2 cursor-pointer"
        @click="emit('toggle')"
      >
        {{ item.excerpt || '-' }}
      </div>
      <v-spacer v-else />

      <div class="question-row__meta d-none d-md-flex flex-column">
        <span class="text-caption text-grey500">Topic</span>
        <span class="text-body-2 text-truncate">{{ item.topicTitle || '-' }}</span>
      </div>

      <div class="question-row__type d-none d-sm-flex flex-column">
        <span class="text-caption text-grey500">Type</span>
        <span class="text-body-2">{{ item.type || '-' }}</span>
      </div>

      <div class="question-row__chips d-flex flex-column align-start ga-1">
        <v-chip
          :color="statusColor"
          size="small"
          variant="flat"
          :prepend-icon="item.status === 0 ? 'md:schedule' : undefined"
        >
          {{ QUESTION_STATUSES[item.status] ?? item.status }}
        </v-chip>
        <v-chip
          v-if="levelTitle"
          :color="levelColor"
          size="x-small"
          variant="tonal"
          label
        >
          {{ levelTitle }}
        </v-chip>
      </div>

      <div class="question-row__updated d-none d-lg-flex flex-column">
        <span class="text-caption text-grey500">Updated</span>
        <span class="text-body-2">{{ formatLocal(item.lastModifyDate ?? item.creationDate, 'DD MMM YYYY, HH:mm') }}</span>
        <span
          v-if="item.ownerName"
          class="text-caption text-truncate"
        >by <span class="text-info">{{ item.ownerName }}</span></span>
      </div>

      <div class="question-row__actions d-flex align-center">
        <v-btn
          v-if="canEdit"
          v-tooltip="'Edit'"
          icon="md:edit"
          size="small"
          variant="text"
          :href="`/admin/exam-questions/edit/${item.id}`"
          target="_blank"
          aria-label="Edit"
        />
        <v-btn
          v-if="canSetStatus && item.status !== 1"
          v-tooltip="'Confirm'"
          icon="md:check_circle"
          size="small"
          variant="text"
          color="success"
          :disabled="saving"
          aria-label="Confirm"
          @click="emit('status', 1)"
        />
        <v-btn
          v-if="canSetStatus && item.status !== 2"
          v-tooltip="'Reject'"
          icon="md:cancel"
          size="small"
          variant="text"
          color="error"
          :disabled="saving"
          aria-label="Reject"
          @click="emit('status', 2)"
        />
        <v-btn
          v-if="item.status === 1 && item.code"
          v-tooltip="'View on the site'"
          icon="md:open_in_new"
          size="small"
          variant="text"
          :href="`/test/${item.code}`"
          target="_blank"
          aria-label="View on the site"
        />
        <v-btn
          v-if="canDelete"
          v-tooltip="'Delete'"
          icon="md:delete"
          size="small"
          variant="text"
          color="grey600"
          aria-label="Delete"
          @click="emit('delete')"
        />
      </div>
    </div>

    <v-expand-transition>
      <div
        v-if="open"
        class="question-row__body px-4 pb-4"
      >
        <div
          v-if="!detail"
          class="d-flex justify-center py-6"
        >
          <v-progress-circular
            indeterminate
            color="primary"
          />
        </div>

        <template v-else>
          <v-row dense>
            <v-col
              cols="12"
              :md="options.length ? 7 : 12"
            >
              <div
                class="question-html text-body-1 text-grey800"
                v-html="detail.question || '-'"
              />
              <a
                v-if="file(detail.questionImage)"
                :href="file(detail.questionImage)!"
                target="_blank"
                class="question-row__image-link d-block mt-3"
              >
                <v-img
                  :src="file(detail.questionImage)!"
                  alt="Question image"
                  max-height="220"
                  max-width="420"
                  class="question-row__image rounded border-sm"
                />
              </a>
            </v-col>

            <v-col
              v-if="options.length"
              cols="12"
              md="5"
              class="question-row__options"
            >
              <div class="d-flex align-center ga-2 mb-2 text-subtitle-2 font-weight-bold">
                <v-icon
                  size="small"
                  icon="md:list"
                />
                Answer options
              </div>
              <v-row dense>
                <v-col
                  v-for="option in options"
                  :key="option.key"
                  cols="12"
                  sm="6"
                >
                  <v-sheet
                    rounded="lg"
                    :class="['d-flex align-start ga-2 pa-3 h-100 border-sm', option.correct ? 'question-row__option--correct' : '']"
                  >
                    <v-icon
                      v-if="option.correct"
                      icon="md:check_circle"
                      color="success"
                      size="small"
                    />
                    <span class="font-weight-bold">{{ option.letter }}.</span>
                    <div class="d-flex flex-column flex-grow-1 ga-1 question-row__option-text">
                      <div
                        v-if="option.text"
                        class="question-html"
                        v-html="option.text"
                      />
                      <v-img
                        v-if="option.image"
                        :src="option.image"
                        :alt="`Option ${option.letter} image`"
                        max-height="120"
                        max-width="200"
                      />
                    </div>
                  </v-sheet>
                </v-col>
              </v-row>
              <v-chip
                :color="correct ? 'success' : 'error'"
                variant="tonal"
                size="small"
                class="mt-3"
                :prepend-icon="correct ? 'md:check' : 'md:warning'"
              >
                {{ correct ? `Correct answer: ${correct.letter}` : 'No correct answer set' }}
              </v-chip>
            </v-col>
          </v-row>

          <v-sheet
            v-if="detail.answerFull || file(detail.answerFullImage)"
            rounded="lg"
            color="grey50"
            class="mt-3 pa-3 d-flex align-start ga-3"
          >
            <div class="d-flex align-center ga-2 text-subtitle-2 font-weight-bold flex-shrink-0">
              <v-icon
                size="small"
                icon="md:menu_book"
              />
              Worked answer
            </div>
            <div class="d-flex flex-column flex-grow-1 ga-2 question-row__worked">
              <div
                v-if="detail.answerFull"
                class="question-html text-body-2"
                v-html="detail.answerFull"
              />
              <v-img
                v-if="file(detail.answerFullImage)"
                :src="file(detail.answerFullImage)!"
                alt="Worked answer image"
                max-height="220"
                max-width="420"
              />
            </div>
          </v-sheet>
          <div
            v-else-if="!options.length"
            class="mt-3 text-body-2 text-error"
          >
            No answer written for this question.
          </div>

          <div
            v-if="detail.resource"
            class="mt-2 text-caption text-grey600"
          >
            Source: {{ detail.resource }}
          </div>
        </template>
      </div>
    </v-expand-transition>
  </v-card>
</template>

<script setup lang="ts">
import type { AdminExamQuestionDetailDTO, AdminExamQuestionItemDTO } from '@/types'
import { QUESTION_LEVELS, QUESTION_STATUSES } from '@/types'

const props = defineProps<{
  item: AdminExamQuestionItemDTO
  open: boolean
  /** The full question, once loaded; null while it loads. */
  detail: AdminExamQuestionDetailDTO | null
  saving?: boolean
  canEdit?: boolean
  canSetStatus?: boolean
  canDelete?: boolean
}>()

const emit = defineEmits<{
  toggle: []
  status: [number]
  delete: []
}>()

const { formatLocal } = useDateTime()
const renderMath = useMathJaxRender()
const root = useTemplateRef<{ $el: HTMLElement }>('root')

const statusColor = computed(() => (props.item.status === 1 ? 'success' : props.item.status === 2 ? 'error' : 'warning'))
const levelTitle = computed(() => (props.item.level ? QUESTION_LEVELS[props.item.level] : null))
const levelColor = computed(() => (props.item.level === 3 ? 'error' : props.item.level === 2 ? 'warning' : 'success'))

// The API sends '0' (or nothing) for "no image".
const file = (url: string | null | undefined) => getQuestionFile(url)

const LETTERS = ['A', 'B', 'C', 'D'] as const

// The non-empty options; trueAnswer is 1-4 for A-D.
const options = computed(() => {
  const d = props.detail
  if (!d) return []
  const texts = [d.answerA, d.answerB, d.answerC, d.answerD]
  const images = [d.answerAImage, d.answerBImage, d.answerCImage, d.answerDImage]
  return LETTERS
    .map((letter, index) => ({
      letter,
      text: texts[index] || '',
      image: file(images[index]),
      correct: props.item.trueAnswer === index + 1,
    }))
    .filter(option => option.text || option.image)
})

const correct = computed(() => options.value.find(option => option.correct) ?? null)

// Typesets the question once it is shown (or the excerpt again when it is folded back).
watch(() => [props.open, props.detail], async () => {
  await nextTick()
  await renderMath(root.value?.$el)
})
</script>

<style scoped>
.question-row {
  border-color: rgb(var(--v-theme-grey200)) !important;
  transition: border-color 0.15s;
}

.question-row--open {
  border-color: rgb(var(--v-theme-warning400)) !important;
  box-shadow: 0 2px 10px rgba(var(--v-theme-shadowNeutral), 0.12);
}

.question-row__id {
  min-width: 140px;
  max-width: 160px;
}

.question-row__subject {
  max-width: 100%;
}

.question-row__excerpt {
  flex: 1 1 0;
  min-width: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.question-row__meta {
  width: 150px;
  min-width: 0;
}

.question-row__type {
  width: 100px;
}

.question-row__chips {
  width: 110px;
}

.question-row__updated {
  width: 150px;
  min-width: 0;
}

.question-row__options {
  border-inline-start: 1px solid rgb(var(--v-theme-grey200));
}

.question-row__option--correct {
  background: rgb(var(--v-theme-greenLight25)) !important;
  border-color: rgb(var(--v-theme-success)) !important;
}

/* A v-img takes its width from its box, so these boxes must not shrink to their content: an image with no text beside it drew 0px wide. */
.question-row__option-text,
.question-row__worked {
  min-width: 0;
  overflow-x: auto;
}

.question-html {
  overflow-x: auto;
}

/* Images typed into the HTML itself. */
.question-html :deep(img) {
  max-width: 100%;
  height: auto;
}

.question-row__image-link {
  max-width: 420px;
}

.question-row__image {
  cursor: zoom-in;
}
</style>
