<template>
  <div
    ref="questionRootRef"
    class="w-100 d-flex flex-column align-start pt-6"
    :dir="questionDir(item.direction)"
  >
    <!-- Vuetify components keep left to right unless told: the provider turns them (options, fields) too. -->
    <v-locale-provider
      :rtl="isRtl"
      class="w-100 d-flex flex-column align-start"
    >
      <test-question-stem
        :number="index + 1"
        :question="item.question"
        :file="item.q_file"
      />

      <div
        v-if="isWritten"
        class="w-100 d-flex justify-end px-1 px-sm-3"
      >
        <span
          class="text-caption font-weight-bold text-grey600"
          dir="ltr"
        >
          {{ marksLabel }}
        </span>
      </div>

      <v-alert
        v-if="onPaper"
        type="info"
        variant="tonal"
        density="compact"
        icon="md:edit_note"
        class="w-100 mt-2"
        text="Answer this question on paper (it needs a drawing or a graph). It isn't marked online: compare your work with the worked answer on your result page."
      />

      <v-text-field
        v-else-if="isShort"
        :model-value="textAnswer"
        :aria-label="`Question ${index + 1} answer`"
        label="Your answer"
        dir="auto"
        variant="outlined"
        density="comfortable"
        :maxlength="MAX_ANSWER_LENGTH"
        hide-details
        class="w-100 px-1 px-sm-3 mt-2"
        @update:model-value="emit('update:modelValue', $event ?? '')"
      />

      <v-textarea
        v-else-if="isWritten"
        :model-value="textAnswer"
        :aria-label="`Question ${index + 1} answer`"
        label="Your answer"
        dir="auto"
        variant="outlined"
        rows="4"
        auto-grow
        :counter="MAX_ANSWER_LENGTH"
        :maxlength="MAX_ANSWER_LENGTH"
        persistent-counter
        class="w-100 px-1 px-sm-3 mt-2"
        @update:model-value="emit('update:modelValue', $event ?? '')"
      />

      <v-radio-group
        v-else
        :model-value="selectedAnswer"
        :aria-label="`Question ${index + 1} options`"
        hide-details
        class="w-100 px-1 px-sm-3 mt-2"
        @update:model-value="emit('update:modelValue', String($event))"
      >
        <test-question-choice
          v-for="option in options"
          :key="option.key"
          :option="option"
          :status="option.key === selectedAnswer ? 'selected' : 'default'"
        />
      </v-radio-group>

      <div class="d-flex align-center ga-1 mt-4">
        <v-btn
          icon
          size="small"
          variant="text"
          color="grey600"
          aria-label="Erase answer"
          @click="emit('erase', item.id)"
        >
          <v-icon
            icon="md:ink_eraser"
            size="20"
          />
        </v-btn>
        <v-btn
          icon
          size="small"
          variant="text"
          :color="isPinned ? 'primary' : 'grey600'"
          :aria-label="isPinned ? 'Unpin question' : 'Pin question'"
          :aria-pressed="isPinned"
          @click="emit('pin', item.id)"
        >
          <v-icon
            :icon="isPinned ? 'md:push_pin' : 'md:push_pin_outlined'"
            size="20"
          />
        </v-btn>
      </div>
    </v-locale-provider>

    <v-divider class="w-100 mt-4" />
  </div>
</template>

<script setup lang="ts">
import type { QuestionOptionSource } from '~/composables/useQuestionOptions'

interface ExamQuestion extends QuestionOptionSource {
  id: string | number
  question: string
  q_file?: string | null
  type?: string
  /** The question's marks (1 when unset). */
  marks?: number
  /** none: done on paper, not answered online. */
  marked_by?: 'auto' | 'self' | 'none'
  /** rtl for a question in Arabic, Persian or Urdu. */
  direction?: string
}

const props = withDefaults(defineProps<{
  item: ExamQuestion
  index: number
  modelValue?: string | number | null
  isPinned?: boolean
}>(), {
  modelValue: null,
  isPinned: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'pin': [id: ExamQuestion['id']]
  'erase': [id: ExamQuestion['id']]
}>()

const questionRootRef = ref<HTMLElement>()
const renderMath = useMathJaxRender()
const options = useQuestionOptions(() => props.item)

// The backend keeps at most this many characters of a written answer.
const MAX_ANSWER_LENGTH = 2000

const isWritten = computed(() => isWrittenQuestionType(props.item.type))
const isRtl = computed(() => questionDir(props.item.direction) === 'rtl')
const isShort = computed(() => props.item.type === 'shortanswer' || props.item.type === 'blank')
const onPaper = computed(() => props.item.marked_by === 'none')
const marksLabel = computed(() => {
  return `[${marksText(props.item.marks ?? 1)}]`
})

// Saved answers may come back from localStorage as numbers.
const selectedAnswer = computed(() => (props.modelValue == null ? null : String(props.modelValue)))
const textAnswer = computed(() => (props.modelValue == null ? '' : String(props.modelValue)))

onMounted(() => renderMath(questionRootRef.value))
</script>
