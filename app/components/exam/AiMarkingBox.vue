<template>
  <!-- AI marking of written answers, above "Send answers": the price in gems before anything is spent. -->
  <v-sheet
    v-if="status?.enabled && markableIds.length"
    rounded="lg"
    border
    :color="canUse ? 'deep-purple-lighten-5' : 'grey100'"
    class="pa-3 mt-4 d-flex align-start ga-3"
  >
    <template v-if="canUse">
      <v-switch
        v-model="model"
        color="deep-purple"
        density="compact"
        hide-details
        inset
        class="flex-grow-0 mt-n1"
        aria-label="Mark my written answers with AI"
      />
      <div class="text-body-2 text-grey800">
        <div class="font-weight-bold">
          Mark my {{ answeredText }} with AI
        </div>
        <div
          v-if="model"
          class="d-flex align-center flex-wrap ga-1"
        >
          <span v-if="answered">Uses up to</span>
          <common-price-with-gem
            v-if="answered"
            :price="cost"
            color="#6d28d9"
            class="font-weight-bold"
          />
          <span v-if="!answered">Each written answer you give uses</span>
          <common-price-with-gem
            v-if="!answered"
            :price="status.gemsPerAnswer"
            color="#6d28d9"
            class="font-weight-bold"
          />
          <template v-if="status.left !== null">
            <span>· you have</span>
            <common-price-with-gem
              :price="status.left"
              color="#6d28d9"
              class="font-weight-bold"
            />
          </template>
        </div>
        <div
          v-else
          class="text-grey600"
        >
          Off: you keep your gems and mark them yourself. You can still mark them with AI from the result page for 30 days.
        </div>
      </div>
    </template>

    <template v-else>
      <v-icon
        color="grey600"
        size="20"
        class="mt-1"
      >
        md:edit_note
      </v-icon>
      <div class="text-body-2 text-grey800">
        You'll mark your written answers yourself against the mark scheme.
        <span
          v-if="status.left !== null"
          class="text-grey600"
        >You have {{ status.left }} gems left, and the AI needs</span>
        <span
          v-else
          class="text-grey600"
        >With a plan, the AI can mark them for</span>
        <common-price-with-gem
          :price="status.gemsPerAnswer"
          color="#6d28d9"
          class="font-weight-bold mx-1"
        />
        <span class="text-grey600">an answer.</span>
      </div>
    </template>
  </v-sheet>
</template>

<script setup lang="ts">
import type { ExamAiMarkingStatusDTO } from '@/types'

const props = defineProps<{
  status?: ExamAiMarkingStatusDTO | null
  /** The student's answers so far, by question id. */
  answers: Record<string, unknown>
}>()

/** The switch: true sends the written answers for AI marking on submit. */
const model = defineModel<boolean>({ default: true })

const markableIds = computed(() => props.status?.questions ?? [])
const canUse = computed(() => !!props.status?.available && props.status.gemsPerAnswer >= 0)

// Only answers with text count: a blank answer is never sent or charged.
const answered = computed(() => markableIds.value.filter((id) => {
  const value = props.answers[String(id)]
  return value != null && String(value).trim() !== ''
}).length)

const cost = computed(() => answered.value * (props.status?.gemsPerAnswer ?? 0))
const answeredText = computed(() => {
  if (!answered.value) return 'written answers'
  return answered.value === 1 ? 'written answer' : `${answered.value} written answers`
})
</script>
