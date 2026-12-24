<template>
  <div
    ref="rootRef"
    class="w-100 d-flex flex-column ga-4 mt-2"
  >
    <div class="w-100 d-flex align-center justify-space-between ga-2 flex-wrap">
      <span class="text-body-1 font-weight-bold text-grey700">Written answer</span>
      <v-chip
        :color="statusColor"
        variant="tonal"
        size="small"
        class="font-weight-bold"
      >
        {{ statusText }}
      </v-chip>
    </div>

    <div v-if="question.marked_by !== 'none'">
      <div class="text-caption font-weight-bold text-grey600 mb-1">
        Your answer
      </div>
      <v-sheet
        color="grey100"
        rounded="lg"
        class="pa-3 text-body-2 text-grey800 user-text"
        dir="auto"
      >
        <template v-if="question.user_text">
          {{ question.user_text }}
        </template>
        <span
          v-else
          class="text-grey500 font-italic"
        >No answer</span>
      </v-sheet>
    </div>

    <v-alert
      v-else
      type="info"
      variant="tonal"
      density="compact"
      icon="md:edit_note"
      text="This question is done on paper and isn't marked online. Compare your work with the worked answer below."
    />

    <div
      v-if="question.answer_full || fullAnswerFile"
      :dir="questionDir(question.direction)"
    >
      <div class="text-caption font-weight-bold text-grey600 mb-1">
        Worked answer
      </div>
      <div
        v-if="question.answer_full"
        class="test-text text-grey800"
        v-html="sanitizeUserHtml(question.answer_full)"
      />
      <img
        v-if="fullAnswerFile"
        class="answer-img mt-2"
        :src="fullAnswerFile"
        alt="Worked answer image"
      >
    </div>

    <!-- Marked by the AI: the mark points it found met, and its feedback. -->
    <template v-if="question.marked_by === 'ai'">
      <v-alert
        v-if="question.outcome === 'marking'"
        type="info"
        variant="tonal"
        density="compact"
        icon="md:auto_awesome"
        text="The AI is marking this answer. It usually takes under a minute."
      />
      <v-locale-provider
        v-else
        :rtl="questionDir(question.direction) === 'rtl'"
        :dir="questionDir(question.direction)"
      >
        <div
          v-if="points.length"
          class="text-caption font-weight-bold text-grey600 mb-1"
        >
          Mark scheme, as the AI marked it
        </div>
        <div
          v-for="point in points"
          :key="point.id"
          class="d-flex align-start ga-2 text-body-2 text-grey800 mb-1"
        >
          <v-icon
            :color="metPoints.includes(point.id) ? 'success' : 'error'"
            size="18"
            class="mt-1"
            :aria-label="metPoints.includes(point.id) ? 'Met' : 'Not met'"
          >
            {{ metPoints.includes(point.id) ? 'md:check' : 'md:close' }}
          </v-icon>
          <span
            class="test-text"
            v-html="sanitizeUserHtml(point.text)"
          />
          <span
            class="text-grey600 font-weight-bold text-no-wrap"
            dir="ltr"
          >[{{ marksText(point.marks) }}]</span>
        </div>
        <v-sheet
          v-if="question.feedback"
          rounded="lg"
          color="deep-purple-lighten-5"
          class="pa-3 mt-2 text-body-2 text-grey800 feedback"
          dir="auto"
        >
          <div class="text-caption font-weight-bold text-deep-purple-darken-2 mb-1">
            AI feedback
          </div>
          {{ question.feedback }}
        </v-sheet>
      </v-locale-provider>
    </template>

    <template v-if="question.marked_by === 'self'">
      <v-locale-provider
        v-if="points.length"
        :rtl="questionDir(question.direction) === 'rtl'"
        :dir="questionDir(question.direction)"
      >
        <div class="text-caption font-weight-bold text-grey600 mb-1">
          Mark scheme{{ canMark ? ': tick each point your answer makes' : '' }}
        </div>
        <v-checkbox
          v-for="point in points"
          :key="point.id"
          v-model="ticked"
          :value="point.id"
          :readonly="!canMark"
          color="primary"
          density="compact"
          hide-details
        >
          <template #label>
            <span class="d-flex align-start ga-2 text-body-2 text-grey800">
              <span
                class="test-text"
                v-html="sanitizeUserHtml(point.text)"
              />
              <span
                class="text-grey600 font-weight-bold text-no-wrap"
                dir="ltr"
              >[{{ marksText(point.marks) }}]</span>
            </span>
          </template>
        </v-checkbox>
      </v-locale-provider>

      <div v-else-if="canMark">
        <div class="text-caption font-weight-bold text-grey600 mb-1">
          How many marks does your answer earn?
        </div>
        <v-chip-group
          v-model="chosen"
          mandatory
          selected-class="text-primary"
          aria-label="Marks for this answer"
        >
          <v-chip
            v-for="value in markChoices"
            :key="value"
            :value="value"
            variant="outlined"
            filter
          >
            {{ value }}
          </v-chip>
        </v-chip-group>
      </div>

      <div
        v-if="canMark"
        class="w-100 d-flex align-center justify-space-between ga-3 flex-wrap"
      >
        <span class="text-body-2 text-grey700">
          Your marks: <b>{{ draftMarks }} / {{ maxMarks }}</b>
        </span>
        <v-btn
          color="primary"
          rounded="pill"
          flat
          :loading="saving"
          :disabled="!canSave"
          @click="save"
        >
          Save my marks
        </v-btn>
      </div>

      <p
        v-if="canMark"
        class="text-caption text-grey500"
      >
        Your own marks count in your marks total, not in the exam's score, rank or points.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { ExamResultQuestionDTO, ExamSelfMarkQuestionDTO } from '@/types'

const props = withDefaults(defineProps<{
  question: ExamResultQuestionDTO
  /** Only the student who took the exam marks it. */
  canMark?: boolean
  saving?: boolean
}>(), {
  canMark: false,
  saving: false,
})

const emit = defineEmits<{
  save: [mark: ExamSelfMarkQuestionDTO]
}>()

const rootRef = ref<HTMLElement>()
const renderMath = useMathJaxRender()

const maxMarks = computed(() => props.question.marks ?? 1)
const points = computed(() => props.question.mark_points ?? [])
const fullAnswerFile = computed(() => getQuestionFile(props.question.answer_full_file))
const markChoices = computed(() => Array.from({ length: maxMarks.value + 1 }, (_, i) => i))

const metPoints = computed(() => props.question.points_met ?? [])
const ticked = ref<number[]>([])
const chosen = ref<number>(0)

// Start from what is saved, and again after a save answers with the new result.
watch(() => props.question, (question) => {
  ticked.value = [...(question.points_met ?? [])]
  chosen.value = question.awarded ?? 0
}, { immediate: true })

const draftMarks = computed(() => {
  if (!points.value.length) return chosen.value
  const sum = points.value.filter(t => ticked.value.includes(t.id)).reduce((total, t) => total + t.marks, 0)
  return Math.min(sum, maxMarks.value)
})

const savedMarks = computed(() => props.question.awarded)
const canSave = computed(() => {
  if (props.question.outcome === 'toMark') return true
  if (points.value.length) {
    const saved = [...(props.question.points_met ?? [])].sort().join(',')
    return [...ticked.value].sort().join(',') !== saved
  }
  return chosen.value !== savedMarks.value
})

const statusText = computed(() => {
  switch (props.question.outcome) {
    case 'right': return `Correct: ${maxMarks.value} / ${maxMarks.value}`
    case 'toMark': return 'Waiting for your marks'
    case 'selfMarked': return `Your marks: ${savedMarks.value ?? 0} / ${maxMarks.value}`
    case 'notMarked': return 'Done on paper'
    case 'marking': return 'Marking by AI…'
    case 'aiMarked': return `AI marks: ${savedMarks.value ?? 0} / ${maxMarks.value}`
    case 'noAnswer': return 'No answer'
    default: return `${savedMarks.value ?? 0} / ${maxMarks.value}`
  }
})

const statusColor = computed(() => {
  switch (props.question.outcome) {
    case 'right': return 'success'
    case 'toMark': return 'warning'
    case 'selfMarked': return 'info'
    case 'marking': return 'warning'
    case 'aiMarked': return 'deep-purple'
    default: return 'grey600'
  }
})

const save = () => {
  const questionId = Number(props.question.id)
  emit('save', points.value.length
    ? { questionId, points: [...ticked.value] }
    : { questionId, awarded: chosen.value })
}

onMounted(() => renderMath(rootRef.value))
</script>

<style scoped>
/* A typed answer keeps the student's own line breaks. */
.user-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.feedback {
  white-space: pre-wrap;
}

.answer-img {
  max-width: 100%;
}
</style>
