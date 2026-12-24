<template>
  <!-- AI marking of the result's written answers: the offer with its price, "marking…" while the AI works, then what it cost. -->
  <v-card
    v-if="visible"
    class="w-100 mt-4 pa-4"
    flat
    rounded="lg"
    border
    color="deep-purple-lighten-5"
  >
    <!-- The AI is marking: the page reloads the result until it is done. -->
    <div v-if="marking.requested && marking.pending > 0">
      <div class="d-flex align-center ga-2 text-body-1 font-weight-bold text-deep-purple-darken-2">
        <v-icon size="20">
          md:auto_awesome
        </v-icon>
        Marking your written answers…
      </div>
      <v-progress-linear
        indeterminate
        color="deep-purple"
        rounded
        class="my-2"
      />
      <span class="text-caption text-grey700">
        {{ marking.pending === 1 ? '1 answer' : `${marking.pending} answers` }} still marking. This usually takes under a minute.
      </span>
    </div>

    <!-- Done: what it cost. -->
    <div
      v-else-if="marking.requested && (marking.used || marking.free)"
      class="d-flex align-center flex-wrap ga-1 text-body-2 text-grey800"
    >
      <v-icon
        size="20"
        color="deep-purple"
      >
        md:auto_awesome
      </v-icon>
      <b>Marked by AI</b>
      <template v-if="marking.gems">
        <span>·</span>
        <common-price-with-gem
          :price="marking.gems"
          color="#6d28d9"
          class="font-weight-bold"
        />
        <span>spent</span>
      </template>
      <span v-if="marking.free">
        · {{ marking.free === 1 ? '1 answer' : `${marking.free} answers` }} free (marked the same way before)
      </span>
      <template v-if="status?.left != null">
        <span>·</span>
        <common-price-with-gem
          :price="status.left"
          color="#6d28d9"
          class="font-weight-bold"
        />
        <span>left</span>
      </template>
    </div>

    <!-- Not asked yet: the offer, with its price on the button. -->
    <div v-else-if="!marking.requested && marking.markable > 0">
      <div class="d-flex align-center ga-2 text-body-1 font-weight-bold text-deep-purple-darken-2">
        <v-icon size="20">
          md:auto_awesome
        </v-icon>
        Get your written answers marked by AI
      </div>
      <p class="text-body-2 text-grey800 mt-1 mb-3">
        Point-by-point marks and feedback for {{ marking.markable === 1 ? '1 answer' : `${marking.markable} answers` }}.
      </p>
      <v-btn
        color="deep-purple"
        rounded="pill"
        flat
        :loading="loadingAiMark"
        @click="ask"
      >
        <v-icon
          start
          size="18"
        >
          md:auto_awesome
        </v-icon>
        Mark with AI
        <template v-if="price">
          <span class="mx-1">·</span>
          <common-price-with-gem
            :price="price"
            color="white"
          />
        </template>
      </v-btn>
      <div
        v-if="status?.available && status.left != null"
        class="d-flex align-center ga-1 text-caption text-grey700 mt-2"
      >
        You have
        <common-price-with-gem
          :price="status.left"
          color="#6d28d9"
        />
      </div>
      <v-alert
        v-else-if="status && !status.available"
        type="warning"
        variant="tonal"
        density="compact"
        class="mt-3"
        :text="status.left != null
          ? `You have ${status.left} gems left. Get more with a plan to use AI marking.`
          : 'AI marking comes with a plan. Choose one and come back here: marking starts by itself.'"
      />
    </div>

    <!-- The plans that have AI marking (a refused request carries them, as a refused download does). -->
    <lazy-common-modal-base
      v-model:show-dialog="showPlans"
      :max-width="900"
      title="Get gems with a plan"
      subtitle="Gems work for downloads, exports and AI marking"
    >
      <common-modal-payment
        :plans="plans"
        :billing-interval="billingIntervals"
        :current-plan-id="currentPlanId"
        :current-plan-title="currentPlanTitle"
        @dismiss="showPlans = false"
        @switch-successfully="afterPlanSwitch"
      />
    </lazy-common-modal-base>
  </v-card>
</template>

<script setup lang="ts">
import type { BillingInterval, ExamAiMarkingStatusDTO, ExamResultAiMarkingDTO, UpgradeSuggestionsDTO } from '@/types'

const props = defineProps<{
  aiMarking?: ExamResultAiMarkingDTO | false
  resultId: string
  resultOwner?: boolean
}>()

const emit = defineEmits<{
  /** Reload the result quietly (no skeleton): after asking, and while the AI is marking. */
  refresh: []
}>()

// Set before the checkout, so coming back to this result starts the marking by itself.
const AFTER_CHECKOUT_KEY = 'aiMarkAfterCheckout'
const POLL_MS = 4000
const POLL_LIMIT = 45

const { getAiMarkingStatus, requestAiMarking, loadingAiMark } = useExamResult()
const status = ref<ExamAiMarkingStatusDTO | null>(null)
const showPlans = ref(false)
const plans = ref<UpgradeSuggestionsDTO[]>([])
const billingIntervals = ref<BillingInterval[]>([])
const currentPlanId = ref<number | null>(null)
const currentPlanTitle = ref<string | null>(null)

const marking = computed<ExamResultAiMarkingDTO>(() => props.aiMarking || { requested: false, pending: 0, used: 0, gems: 0, free: 0, markable: 0 })
// Marking and done show from the result alone; the offer also needs AI marking switched on.
const visible = computed(() => !!props.resultOwner && !!props.aiMarking
  && (marking.value.requested || (!!status.value?.enabled && marking.value.markable > 0)))
const price = computed(() => marking.value.markable * (status.value?.gemsPerAnswer ?? 0))

const ask = async () => {
  const response = await requestAiMarking(props.resultId)
  if (response.succeeded) {
    emit('refresh')
    return
  }

  if (response.data?.upgradeSuggestions?.length) {
    plans.value = response.data.upgradeSuggestions
    billingIntervals.value = response.data.availableBillingIntervals ?? []
    currentPlanId.value = response.data.currentPlanId
    currentPlanTitle.value = response.data.currentPlanTitle
    if (import.meta.client) localStorage.setItem(AFTER_CHECKOUT_KEY, props.resultId)
    showPlans.value = true
  }
}

// A plan switch is done without leaving the page: mark at once.
const afterPlanSwitch = async () => {
  showPlans.value = false
  if (import.meta.client) localStorage.removeItem(AFTER_CHECKOUT_KEY)
  status.value = (await getAiMarkingStatus()).data ?? status.value
  await ask()
}

// While answers are marking, reload the result every few seconds (for a few minutes at most).
let timer: ReturnType<typeof setTimeout> | null = null
let polls = 0
const schedulePoll = () => {
  if (timer || !marking.value.requested || marking.value.pending === 0 || polls >= POLL_LIMIT) return
  timer = setTimeout(() => {
    timer = null
    polls++
    emit('refresh')
  }, POLL_MS)
}

watch(marking, async (now, before) => {
  schedulePoll()
  // Marking just finished: the gems left changed.
  if (before?.pending && now.pending === 0) status.value = (await getAiMarkingStatus()).data ?? status.value
})

onMounted(async () => {
  status.value = (await getAiMarkingStatus()).data ?? null
  schedulePoll()

  // Back from the checkout for this result: start the marking by itself.
  if (import.meta.client && localStorage.getItem(AFTER_CHECKOUT_KEY) === props.resultId) {
    localStorage.removeItem(AFTER_CHECKOUT_KEY)
    if (status.value?.available && !marking.value.requested && marking.value.markable > 0) await ask()
  }
})

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>
