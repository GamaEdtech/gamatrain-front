<template>
  <v-card
    v-if="questions?.length"
    class="w-100 mt-4 mb-8 pa-4"
    flat
    rounded="lg"
    border
  >
    <div class="w-100 d-flex align-center justify-space-between ga-2 flex-wrap">
      <div class="d-flex align-center ga-2">
        <v-icon
          color="primary"
          size="24"
        >
          md:quiz
        </v-icon>
        <span class="text-body-1 text-grey700 font-weight-bold">Answer Sheet</span>
      </div>

      <span class="text-grey500 text-caption font-weight-medium">
        {{ questions.length }} items
      </span>
    </div>

    <div class="w-100 d-flex align-center flex-wrap ga-4 mt-4">
      <div
        v-for="item in guideItems"
        :key="item.label"
        class="d-flex align-center ga-2"
      >
        <div
          :class="[
            'choice-div flex-shrink-0 font-weight-regular text-grey800 d-flex align-center justify-center rounded-lg border-md border-solid border-opacity-100',
            item.class,
            { 'choice-correct': item.icon === 'md:circle' },
          ]"
        >
          <v-icon
            v-if="item.icon && item.icon !== 'md:circle'"
            :color="item.iconColor"
            size="18"
          >
            {{ item.icon }}
          </v-icon>
        </div>
        <span class="text-grey600 text-caption font-weight-medium">{{ item.label }}</span>
      </div>
    </div>

    <v-alert
      v-if="resultOwner && toMarkCount"
      type="warning"
      variant="tonal"
      density="compact"
      icon="md:rate_review"
      class="w-100 mt-4"
    >
      {{ toMarkCount === 1 ? '1 written answer waits' : `${toMarkCount} written answers wait` }} for your marks.
      Open each one, compare it with the worked answer and mark it.
    </v-alert>

    <div class="w-100 d-flex flex-wrap ga-2 mt-4">
      <v-card
        v-for="(question, index) in questions"
        :key="question.id"
        class="question-card pa-3 d-flex align-center justify-space-between ga-3 flex-wrap cursor-pointer"
        color="grey100"
        flat
        rounded="lg"
        border
        @click="openQuestionModal(question)"
      >
        <div class="d-flex align-center ga-2">
          <v-avatar
            color="primary"
            rounded="lg"
            size="32"
            class="text-caption font-weight-bold"
          >
            {{ index + 1 }}
          </v-avatar>

          <v-chip
            :color="getQuestionChipColor(question)"
            variant="outlined"
            size="small"
            class="font-weight-bold text-caption"
          >
            {{ getQuestionStatusText(question) }}
          </v-chip>
        </div>

        <span
          v-if="isWrittenQuestionType(question.type)"
          class="text-caption font-weight-bold text-grey700"
        >
          {{ writtenMarksText(question) }}
        </span>

        <div
          v-else
          class="d-flex align-center ga-2"
        >
          <div
            v-for="choice in choices"
            :key="choice"
            :class="[
              'choice-div flex-shrink-0 font-weight-regular text-grey800 d-flex align-center justify-center rounded-lg border-md border-solid border-opacity-100',
              getChoiceClass(question, choice),
              { 'choice-correct': getChoiceStatus(question, choice) === 'correct' },
            ]"
          >
            <span v-if="getChoiceStatus(question, choice) === 'default'">
              {{ choice }}
            </span>

            <v-icon
              v-else-if="getChoiceStatus(question, choice) === 'success'"
              color="success"
              size="18"
            >
              md:check
            </v-icon>

            <v-icon
              v-else-if="getChoiceStatus(question, choice) === 'error'"
              color="lightError"
              size="18"
            >
              md:close
            </v-icon>
          </div>
        </div>
      </v-card>
    </div>

    <common-modal-base
      v-model:show-dialog="showQuestionModal"
      title="Question detail"
      :max-width="760"
    >
      <div class="w-100 d-flex flex-column">
        <test-details
          v-if="selectedQuestion"
          :content-data="selectedQuestion"
          review-mode
        />

        <user-exam-result-written-mark
          v-if="selectedQuestion && isWrittenQuestionType(selectedQuestion.type)"
          :question="selectedQuestion"
          :can-mark="canMark(selectedQuestion)"
          :saving="loadingSelfMark"
          @save="saveMark"
        />

        <div class="w-100 d-flex justify-end mt-4">
          <v-btn
            color="primary"
            rounded="pill"
            flat
            @click="openCrashReportModal"
          >
            <v-icon
              color="on-primary"
              size="20"
            >
              md:bug_report
            </v-icon>
            <span class="text-caption font-weight-bold">
              Crash report
            </span>
          </v-btn>
        </div>
      </div>
    </common-modal-base>

    <common-modal-base
      v-model:show-dialog="showCrashReportModal"
      title="Crash report"
      :max-width="760"
    >
      <common-modal-crash-report
        v-if="selectedQuestion"
        :id="selectedQuestion.id"
        :report-type-list="reportTypeList"
        type-crash-report="examQuestion"
        @close="showCrashReportModal = false"
      />
    </common-modal-base>
  </v-card>
</template>

<script setup lang="ts">
import type { ExamResultDetailDTO, ExamResultQuestionDTO, ExamSelfMarkQuestionDTO } from '@/types'

const props = defineProps<{
  questions?: ExamResultQuestionDTO[]
  /** The attempt, for saving the student's own marks. */
  resultId?: string
  /** Whether the viewer took this exam: only they mark their written answers. */
  resultOwner?: boolean
}>()

const emit = defineEmits<{
  /** A save answered with the whole result again. */
  updated: [result: ExamResultDetailDTO]
}>()

const choices = ['1', '2', '3', '4']

const guideItems = [
  {
    label: 'Correct selected answer',
    class: 'border-success',
    icon: 'md:check',
    iconColor: 'success',
  },
  {
    label: 'Wrong selected answer',
    class: 'border-lightError',
    icon: 'md:close',
    iconColor: 'lightError',
  },
  {
    label: 'Correct option',
    class: 'border-success',
    icon: 'md:circle',
    iconColor: 'success',
  },
  {
    label: 'No answer',
    class: 'border-grey300',
    icon: '',
    iconColor: 'grey500',
  },
]

const questions = computed(() => props.questions || [])
const showQuestionModal = ref(false)
const showCrashReportModal = ref(false)
// By id, so the dialog shows the new marks once a save brings the result back.
const selectedQuestionId = ref<string | null>(null)
const selectedQuestion = computed(() => questions.value.find(t => t.id === selectedQuestionId.value) ?? null)
const { selfMark, loadingSelfMark } = useExamResult()
const {
  getChoiceStatus: getSharedChoiceStatus,
  getChoiceClass: getSharedChoiceClass,
  getQuestionStatusText: getSharedQuestionStatusText,
  getQuestionChipColor: getSharedQuestionChipColor,
} = useExamResultChoiceStatus()
const reportTypeList = [
  {
    value: 1,
    label: 'The selected option in the answer sheet is not correct.',
  },
  { value: 2, label: 'There is more than one correct option.' },
  { value: 3, label: 'None of the options are correct.' },
  { value: 4, label: 'There are typos in questions or options.' },
  { value: 5, label: 'This test is similar to another test in the same test.' },
  { value: 6, label: 'There are problems in the descriptive answer.' },
  { value: 7, label: 'This test is out of budget or topic.' },
  { value: 8, label: 'Other cases' },
]

const openQuestionModal = (question: ExamResultQuestionDTO) => {
  selectedQuestionId.value = question.id
  showQuestionModal.value = true
}

const openCrashReportModal = () => {
  showCrashReportModal.value = true
}

const getChoiceStatus = (question: ExamResultQuestionDTO, choice: string) => {
  return getSharedChoiceStatus(question.true_answer, question.user_answer, choice)
}

const getChoiceClass = (question: ExamResultQuestionDTO, choice: string) => {
  return getSharedChoiceClass(getChoiceStatus(question, choice))
}

const getQuestionStatusText = (question: ExamResultQuestionDTO) => {
  if (isWrittenQuestionType(question.type)) {
    switch (question.outcome) {
      case 'right': return 'Correct'
      case 'toMark': return 'To mark'
      case 'selfMarked': return 'Self-marked'
      case 'notMarked': return 'On paper'
      case 'marking': return 'Marking…'
      case 'aiMarked': return 'AI-marked'
      default: return 'No answer'
    }
  }
  return getSharedQuestionStatusText(question.true_answer, question.user_answer)
}

const getQuestionChipColor = (question: ExamResultQuestionDTO) => {
  if (isWrittenQuestionType(question.type)) {
    switch (question.outcome) {
      case 'right': return 'success'
      case 'toMark': return 'warning'
      case 'selfMarked': return 'info'
      case 'marking': return 'warning'
      case 'aiMarked': return 'deep-purple'
      default: return 'grey500'
    }
  }
  return getSharedQuestionChipColor(question.true_answer, question.user_answer)
}

const toMarkCount = computed(() => questions.value.filter(t => t.outcome === 'toMark').length)

// A written question's marks on its card: given / available, a dash while unmarked.
const writtenMarksText = (question: ExamResultQuestionDTO) => {
  const marks = question.marks ?? 1
  if (question.outcome === 'notMarked') return marksText(marks)
  return `${question.awarded ?? '–'} / ${marks}`
}

// Only answers the student typed and the code didn't mark: a blank answer has nothing to mark.
const canMark = (question: ExamResultQuestionDTO) => !!props.resultOwner && !!props.resultId
  && (question.outcome === 'toMark' || question.outcome === 'selfMarked')

const saveMark = async (mark: ExamSelfMarkQuestionDTO) => {
  if (!props.resultId) return
  const response = await selfMark(props.resultId, [mark])
  if (response.succeeded && response.data) emit('updated', response.data)
}
</script>

<style scoped>
.choice-div {
  min-width: 24px;
  min-height: 24px;
  max-width: 24px;
  max-height: 24px;
  font-size: 0.875rem;
}
/* The correct-option dot, painted from the box's own center: a separate dot element rounded half a pixel off it. */
.choice-correct {
  background: radial-gradient(circle, rgb(var(--v-theme-success)) 7px, transparent 7.5px);
}

.question-card {
  width: calc(33% - 4px);
}
@media screen and (max-width: 960px) {
  .question-card {
    width: calc(50% - 4px);
  }
}
@media screen and (max-width: 600px) {
  .question-card {
    width: 100%;
  }
}
</style>
