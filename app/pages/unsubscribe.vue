<template>
  <v-container class="w-100 d-flex justify-center py-16">
    <div class="w-100 d-flex flex-column align-center justify-start ga-6 rounded-lg pa-6 pa-sm-10">
      <v-progress-circular
        v-if="status === 'loading'"
        indeterminate
        color="primary"
        size="48"
        width="5"
        class="mb-6"
      />

      <v-icon
        v-else
        :color="statusContent[status].iconColor"
        size="56"
      >
        {{ statusContent[status].icon }}
      </v-icon>

      <h1 class="text-h6 text-grey800 font-weight-bold text-center">
        {{ statusContent[status].title }}
      </h1>

      <p class="text-caption text-grey700 font-weight-regular text-center mb-2">
        {{ errorMessage || statusContent[status].description }}
      </p>

      <div class="d-flex flex-column flex-sm-row ga-3 justify-center">
        <v-btn
          rounded="pill"
          color="primary"
          class="text-body-1 font-weight-bold"
          height="36"
          min-width="160"
          flat
          to="/"
        >
          Go to home
        </v-btn>

        <v-btn
          v-if="status === 'error'"
          rounded="pill"
          variant="outlined"
          color="primary"
          height="36"
          min-width="160"
          class="text-body-1 font-weight-bold"
          :loading="loadingUnsubscribe || weeklyReport.loadingUnsubscribe.value"
          :disabled="!hasRequiredParams()"
          @click="submitUnsubscribe"
        >
          Try again
        </v-btn>
      </div>
    </div>
  </v-container>
</template>

<script setup lang="ts">
type UnsubscribeStatus = 'loading' | 'success' | 'error' | 'missingParams'

definePageMeta({
  auth: false,
})

useSeoMeta({
  title: 'Unsubscribe from Email Notifications',
  description: 'Manage your GamaTrain email notification preferences.',
  ogTitle: 'Unsubscribe from Email Notifications',
  ogDescription: 'Manage your GamaTrain email notification preferences.',
})

const route = useRoute()
const { unsubscribe, loadingUnsubscribe } = useNudge()
const weeklyReport = useWeeklyReport()
const practice = usePractice()

// The weekly report's link carries type=weekly-report and stops only that email; without a type it's a nudge email's link.
const isWeeklyReport = computed(() => getSingleQueryValue(route.query.type) === 'weekly-report')
// The practice game's reminder carries type=practice-reminder and stops only that reminder.
const isPracticeReminder = computed(() => getSingleQueryValue(route.query.type) === 'practice-reminder')

const status = ref<UnsubscribeStatus>('loading')
const errorMessage = ref('')

const statusContent = computed(() => ({
  loading: {
    title: 'Unsubscribing you',
    description: 'Please wait while we update your notification preferences.',
    icon: '',
    iconColor: 'primary',
  },
  success: {
    title: 'You\'ve unsubscribed from these emails',
    description: isPracticeReminder.value
      ? 'You will no longer get practice reminders. You can turn them back on from the game.'
      : isWeeklyReport.value
        ? 'You will no longer get the weekly report. You can turn it back on in your settings.'
        : 'You will no longer receive these nudge email notifications from GamaTrain.',
    icon: 'md:check_circle',
    iconColor: 'success',
  },
  error: {
    title: 'Invalid unsubscribe email link',
    description: 'This unsubscribe link is invalid or has expired.',
    icon: 'md:error',
    iconColor: 'error',
  },
  missingParams: {
    title: 'Invalid unsubscribe email link',
    description: 'This link is missing required information. Please use the unsubscribe link from your email.',
    icon: 'md:link_off',
    iconColor: 'error',
  },
}))

const getSingleQueryValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : ''
  }

  return typeof value === 'string' ? value : ''
}

const getQueryParams = () => ({
  userId: getSingleQueryValue(route.query.userId).trim(),
  token: getSingleQueryValue(route.query.token).trim(),
})

const hasRequiredParams = () => {
  const params = getQueryParams()
  return Boolean(params.userId && params.token)
}

const submitUnsubscribe = async () => {
  const params = getQueryParams()

  if (!params.userId || !params.token) {
    status.value = 'missingParams'
    return
  }

  status.value = 'loading'
  errorMessage.value = ''

  const result = isPracticeReminder.value
    ? await practice.unsubscribe(params)
    : isWeeklyReport.value ? await weeklyReport.unsubscribe(params) : await unsubscribe(params)

  if (result.succeeded && result.data) {
    status.value = 'success'
    return
  }

  status.value = 'error'
}

onMounted(() => {
  submitUnsubscribe()
})
</script>
