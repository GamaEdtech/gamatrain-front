<template>
  <v-container class="edit-pass py-6">
    <h1 class="text-h6 font-weight-bold text-grey900 mb-1">
      Password and account
    </h1>
    <p class="text-body-2 text-grey600 mb-6">
      Change your password, or delete your account. These are separate actions.
    </p>

    <v-card
      variant="flat"
      rounded="lg"
      class="border border-grey200 border-opacity-100 pa-5"
      aria-labelledby="change-password-title"
    >
      <div class="d-flex align-center ga-2">
        <v-icon
          size="24"
          color="primary"
          icon="md:key_vertical_outlined"
          aria-hidden="true"
        />
        <h2
          id="change-password-title"
          class="text-subtitle-1 font-weight-bold text-grey900"
        >
          Change password
        </h2>
      </div>
      <p class="text-body-2 text-grey700 mt-2">
        For your security, we'll email you a 6-digit code to confirm the change. You don't need your current password.
      </p>

      <v-btn
        v-if="!sentTo"
        flat
        rounded="lg"
        color="primary"
        class="send-code mt-5 text-body-1 font-weight-bold"
        :loading="loadingSendChangePasswordCode"
        @click="sendCode"
      >
        Send code
      </v-btn>

      <template v-else>
        <p class="text-body-2 text-grey700 font-weight-medium mt-5">
          Enter the code we sent to {{ sentTo }}. It expires in 10 minutes.
        </p>

        <v-otp-input
          v-model="code"
          length="6"
          type="number"
          max-width="360"
          class="code-input mt-2"
        />

        <div class="d-flex flex-wrap align-center ga-1">
          <span class="text-caption font-weight-medium text-grey600">
            {{ counter > 0 ? `You can request a new code in ${counter}s` : 'Did not receive the code? Check your spam folder.' }}
          </span>
          <v-btn
            variant="text"
            color="primaryStrong"
            class="text-caption font-weight-bold"
            :disabled="counter > 0"
            :loading="loadingSendChangePasswordCode"
            @click="sendCode"
          >
            Resend code
          </v-btn>
        </div>

        <v-row class="mt-2">
          <v-col
            cols="12"
            md="6"
          >
            <v-text-field
              v-model="newPassword"
              density="compact"
              variant="outlined"
              label="New password"
              rounded="lg"
              color="primary"
              autocomplete="new-password"
              :append-inner-icon="showNewPassword ? 'md:visibility' : 'md:visibility_off'"
              :type="showNewPassword ? 'text' : 'password'"
              :rules="passwordRules"
              @click:append-inner="showNewPassword = !showNewPassword"
            />
          </v-col>
          <v-col
            cols="12"
            md="6"
          >
            <v-text-field
              v-model="repeatNewPassword"
              density="compact"
              variant="outlined"
              label="Repeat new password"
              rounded="lg"
              color="primary"
              autocomplete="new-password"
              :append-inner-icon="showRepeatNewPassword ? 'md:visibility' : 'md:visibility_off'"
              :type="showRepeatNewPassword ? 'text' : 'password'"
              :rules="repeatPasswordRules"
              @click:append-inner="showRepeatNewPassword = !showRepeatNewPassword"
            />
          </v-col>
        </v-row>

        <v-btn
          flat
          rounded="lg"
          color="success"
          class="send-code text-body-1 font-weight-bold"
          :disabled="!isFormValid"
          :loading="loadingChangePassword"
          @click="updatePassword"
        >
          Update password
        </v-btn>
      </template>
    </v-card>

    <p class="text-overline text-lightError font-weight-bold mt-10 mb-2">
      Danger zone
    </p>
    <v-card
      variant="flat"
      rounded="lg"
      class="border border-lightError border-opacity-50 pa-5"
      aria-labelledby="delete-account-title"
    >
      <div class="d-flex align-center ga-2">
        <v-icon
          size="24"
          color="lightError"
          icon="md:delete_outline"
          aria-hidden="true"
        />
        <h2
          id="delete-account-title"
          class="text-subtitle-1 font-weight-bold text-grey900"
        >
          Delete account
        </h2>
      </div>

      <template v-if="!user?.orphanDate">
        <p class="text-body-2 text-grey700 mt-2">
          Permanently delete your account and related data. You'll have 7 days to cancel this request before your account is permanently deleted.
        </p>
        <v-btn
          variant="outlined"
          rounded="lg"
          color="lightError"
          to="/user/profile/delete"
          class="send-code mt-5 text-body-1 font-weight-bold"
        >
          Delete account
        </v-btn>
      </template>

      <template v-else>
        <p class="text-body-2 text-grey700 mt-2">
          Only <span class="font-weight-bold text-lightError">{{ deletionTimeLeft }}</span> left before your account is permanently deleted. You can still cancel this request and keep your account.
        </p>
        <v-btn
          flat
          rounded="lg"
          color="grey200"
          class="send-code mt-5 text-body-1 text-grey700 font-weight-medium"
          @click="showCancelDeleteModal = true"
        >
          Cancel deletion request
        </v-btn>
      </template>
    </v-card>

    <common-modal-base
      v-model:show-dialog="showCancelDeleteModal"
      title=""
    >
      <user-profile-delete-modal-cancel @close="showCancelDeleteModal = false" />
    </common-modal-base>
  </v-container>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'dashboard-layout',
})

useSeoMeta({
  title: 'Password and account',
})

const { $dayjs } = useNuxtApp()
const router = useRouter()
const { user } = useUser()
const {
  changePassword,
  loadingChangePassword,
  sendChangePasswordCode,
  loadingSendChangePasswordCode,
} = useProfile()
const {
  required,
  minLength,
  pattern,
  matches,
} = useValidationRules()

const RESEND_SECONDS = 60

const sentTo = ref('')
const code = ref('')
const counter = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

const startCounter = () => {
  clearInterval(timer)
  counter.value = RESEND_SECONDS
  timer = setInterval(() => {
    counter.value--
    if (counter.value <= 0) {
      clearInterval(timer)
    }
  }, 1000)
}

const sendCode = async () => {
  const response = await sendChangePasswordCode()
  if (response.succeeded) {
    sentTo.value = response.data || 'your email'
    code.value = ''
    startCounter()
  }
}

onBeforeUnmount(() => clearInterval(timer))

const showNewPassword = ref(false)
const newPassword = ref('')

const showRepeatNewPassword = ref(false)
const repeatNewPassword = ref('')

const passwordRules = [
  required,
  minLength(8),
  pattern(/[A-Z]/, 'Must include at least one uppercase letter'),
  pattern(/[a-z]/, 'Must include at least one lowercase letter'),
  pattern(/\d/, 'Must include at least one number'),
]

const repeatPasswordRules = [
  required,
  matches(newPassword, 'passwords', 'Passwords do not match'),
]

const currentTime = ref($dayjs())
const showCancelDeleteModal = ref(false)
const deletionTimeLeft = computed(() => {
  if (!user.value?.orphanDate) return ''

  const deletionDate = $dayjs(user.value.orphanDate).add(7, 'day')
  const remainingMinutes = deletionDate.diff(currentTime.value, 'minute')

  if (remainingMinutes <= 0) return '0 minutes'

  const remainingDays = Math.ceil(remainingMinutes / (24 * 60))

  if (remainingDays >= 1 && remainingMinutes >= 24 * 60) {
    return `${remainingDays} ${remainingDays === 1 ? 'day' : 'days'}`
  }

  const hours = Math.floor(remainingMinutes / 60)
  const minutes = remainingMinutes % 60
  const parts = []

  if (hours) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`)
  if (minutes || !parts.length) {
    parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`)
  }

  return parts.join(' and ')
})

const isFormValid = computed(() => {
  return (
    code.value.length === 6
    && passwordRules.every(rule => rule(newPassword.value) === true)
    && repeatPasswordRules.every(rule => rule(repeatNewPassword.value) === true)
  )
})

const updatePassword = async () => {
  if (!isFormValid.value) return

  const response = await changePassword({
    code: code.value,
    newPassword: newPassword.value,
    confirmNewPassword: repeatNewPassword.value,
  })

  if (!response?.succeeded) return

  // Signed in with the new token, or (no token answered) asked to sign in with the new password.
  if (response.data?.token) {
    router.push('/user')
  }
  else {
    router.push({ query: { auth_form: 'login' } })
  }
}
</script>

<style scoped>
.edit-pass {
  max-width: 720px;
}

.send-code {
  min-width: 200px;
}

/* The code boxes line up with the rest of the card instead of centering. */
.code-input {
  justify-content: flex-start;
}

@media (max-width: 600px) {
  .send-code {
    width: 100%;
  }
}
</style>
