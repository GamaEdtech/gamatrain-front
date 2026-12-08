<template>
  <v-container class="w-100 d-flex flex-column">
    <v-row>
      <v-col
        cols="12"
        class="pl-5 text-h6 font-weight-regular text-grey700"
      >
        <v-icon
          large
          color="primary"
        >
          md:key_vertical_outlined
        </v-icon>
        <span class="font-weight-bold"> Change Password </span>
      </v-col>

      <v-col cols="12">
        <span class="text-caption text-grey700 font-weight-regular">
          For your security, we'll email you a 6-digit code to confirm the change. You don't need your current password.
        </span>
      </v-col>

      <v-col
        v-if="!sentTo"
        cols="12"
        class="d-flex justify-center"
      >
        <v-btn
          flat
          rounded="lg"
          width="250"
          class="text-body-1 font-weight-bold"
          color="primary"
          :loading="loadingSendChangePasswordCode"
          @click="sendCode"
        >
          Send code
        </v-btn>
      </v-col>

      <v-col
        v-else
        cols="12"
        class="d-flex flex-column"
      >
        <span class="text-body-2 text-grey700 font-weight-medium">
          Enter the code we sent to {{ sentTo }}. It expires in 10 minutes.
        </span>

        <v-otp-input
          v-model="code"
          length="6"
          type="number"
          max-width="360"
          class="mt-2"
        />

        <div class="d-flex flex-column align-center ga-1">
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
      </v-col>

      <v-col
        v-if="sentTo"
        cols="12"
        md="6"
      >
        <v-text-field
          v-model="newPassword"
          density="compact"
          variant="outlined"
          label="New password"
          outlined
          rounded="lg"
          color="primary"
          :append-inner-icon="
            showNewPassword ? 'md:visibility' : 'md:visibility_off'
          "
          :type="showNewPassword ? 'text' : 'password'"
          :rules="passwordRules"
          @click:append-inner="showNewPassword = !showNewPassword"
        />
      </v-col>

      <v-col
        v-if="sentTo"
        cols="12"
        md="6"
      >
        <v-text-field
          v-model="repeatNewPassword"
          density="compact"
          variant="outlined"
          label="Repeat new password"
          outlined
          rounded="lg"
          color="primary"
          :append-inner-icon="
            showRepeatNewPassword ? 'md:visibility' : 'md:visibility_off'
          "
          :type="showRepeatNewPassword ? 'text' : 'password'"
          :rules="repeatPasswordRules"
          @click:append-inner="showRepeatNewPassword = !showRepeatNewPassword"
        />
      </v-col>
    </v-row>

    <v-row v-if="sentTo">
      <v-divider class="my-3" />
      <v-col
        cols="12"
        class="pb-0 d-flex justify-center"
      >
        <v-btn
          flat
          rounded="lg"
          width="250"
          class="text-body-1 font-weight-bold"
          color="success"
          :disabled="!isFormValid"
          :loading="loadingChangePassword"
          @click="updatePassword"
        >
          Submit
        </v-btn>
      </v-col>
    </v-row>

    <v-row class="d-flex justify-center mt-12">
      <div class="box-delete d-flex flex-column align-start justify-start pa-4 bg-grey50 rounded-lg">
        <span class="text-body-1 text-md-h6 text-grey500 font-weight-bold">Request Account Deletion</span>
        <v-divider class="w-100 my-1" />
        <template v-if="!user?.orphanDate">
          <span
            class="text-caption text-grey700 font-weight-regular mt-4"
          >
            Permanently delete your account and related data. You’ll have 7 days to cancel this request before your account is permanently deleted.
          </span>
          <NuxtLink
            to="/user/profile/delete"
            class="text-caption text-md-body-1 text-lightError font-weight-medium mt-6 text-decoration-none"
          >
            Delete Account
          </NuxtLink>
        </template>

        <template v-else>
          <span
            class="text-caption text-grey700 font-weight-regular mt-4"
          >
            Only <span class="text-body-1 font-weight-bold text-lightError">{{ deletionTimeLeft }}</span> left before your account is permanently deleted. You can still cancel this request and keep your account.
          </span>
          <v-btn
            flat
            rounded="lg"
            color="grey200"
            height="36"
            class="text-caption text-md-body-1 text-grey700 font-weight-medium mt-6"
            @click="showCancelDeleteModal = true"
          >
            Cancel deletion request
          </v-btn>
        </template>
      </div>
    </v-row>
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
  title: 'Change Password',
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

  if (response?.succeeded) {
    router.push('/user')
  }
}
</script>

<style scoped>
.box-delete{
  width : 560px;
  min-height : 180px;
  border : 1px solid rgb(var(--v-theme-grey200))
}

@media (max-width: 960px) {
  .box-delete {
    width : 320px;
  }
}
</style>
