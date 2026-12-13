<template>
  <!-- Shown between "Send answers" and the result: one optional question, then the result whatever the answer. -->
  <v-card
    rounded="xl"
    border
    elevation="0"
    class="review-step pa-6 pa-sm-8 mx-auto d-flex flex-column align-center ga-4 text-center"
  >
    <v-icon
      size="44"
      color="success"
    >
      md:check_circle
    </v-icon>
    <div class="d-flex flex-column ga-1">
      <h1 class="text-h6 font-weight-bold text-grey800 mb-0">
        Answers sent! How was this exam?
      </h1>
      <p class="text-body-2 text-grey600 mb-0">
        Rate it before you see your result: it helps other students choose.
      </p>
    </div>

    <v-rating
      v-model="rating"
      hover
      size="x-large"
      color="warning"
      active-color="warning"
      aria-label="Rate this exam"
    />

    <!-- The comment box opens once a star is picked, so the first view stays one tap. -->
    <v-expand-transition>
      <v-textarea
        v-if="rating"
        v-model="comment"
        class="w-100"
        label="Tip for other students (optional)"
        placeholder="What would you tell a student about to take this exam?"
        persistent-placeholder
        variant="outlined"
        rounded="lg"
        rows="2"
        auto-grow
        counter="1000"
        maxlength="1000"
        hide-details="auto"
      />
    </v-expand-transition>

    <v-btn
      color="primary"
      size="large"
      rounded="pill"
      class="text-body-1 font-weight-bold px-8"
      flat
      block
      :loading="busy"
      @click="next"
    >
      See my result
    </v-btn>
    <span class="text-caption text-grey500">
      {{ rating ? 'Your rating is posted with your first name and last initial.' : 'Rating is optional: you can go straight to your result.' }}
    </span>
  </v-card>
</template>

<script setup lang="ts">
const props = defineProps<{ examId: string | number }>()
const emit = defineEmits<{ done: [] }>()

const { skipPrompt, saveReviewQuietly } = useExamReviews()
const gtm = useNuxtApp().$gtm as { push: (event: string, data?: Record<string, unknown>) => void } | undefined

const rating = ref(0)
const comment = ref('')
const busy = ref(false)

onMounted(() => gtm?.push('exam_review_step', { action: 'shown', exam_id: props.examId }))

// Rated: post it; not rated: record the skip. Either way the result opens, even if the call fails.
const next = async () => {
  if (busy.value) return
  busy.value = true
  try {
    if (rating.value) {
      await saveReviewQuietly(props.examId, rating.value, comment.value.trim())
      gtm?.push('exam_review_step', { action: comment.value.trim() ? 'commented' : 'rated', exam_id: props.examId, rating: rating.value })
    }
    else {
      await skipPrompt(props.examId)
      gtm?.push('exam_review_step', { action: 'skipped', exam_id: props.examId })
    }
  }
  finally {
    emit('done')
  }
}
</script>

<style scoped>
.review-step {
  max-width: 520px;
}
</style>
