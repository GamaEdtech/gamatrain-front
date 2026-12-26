<template>
  <div class="contact-us-page">
    <v-container class="mt-16 main">
      <h1 class="text-h5 text-sm-h4 font-weight-bold text-grey900 mb-2">
        Contact us
      </h1>
      <v-row>
        <v-col
          cols="12"
          sm="6"
          md="4"
        >
          <div class="pt-4 mb-6 mb-md-0 mr-0 mr-md-12 d-flex flex-column">
            <v-form
              ref="form"
              v-model="isFormValid"
              class="form"
              @focusin="initCaptcha"
            >
              <!-- Name Input -->
              <div>
                <label class="label">Name*</label>

                <v-text-field
                  v-model="formsData.name"
                  rounded
                  placeholder="Enter your full name"
                  variant="outlined"
                  height="48"
                  :rules="[rules.required]"
                />
              </div>

              <!-- Email Input -->
              <div v-if="!hasAccountEmail">
                <label class="label">Email*</label>

                <v-text-field
                  v-model="formsData.email"
                  rounded
                  variant="outlined"
                  placeholder="Enter your email address"
                  outlined
                  height="48"
                  :rules="[rules.required, rules.emailStrict]"
                />
              </div>

              <!-- Subject Input -->
              <div>
                <label class="label">Subject*</label>

                <v-text-field
                  v-model="formsData.subject"
                  rounded
                  variant="outlined"
                  placeholder="Enter your Subject"
                  outlined
                  class="rounded-pill mb-5"
                  height="48"
                  :rules="[rules.required]"
                />
              </div>

              <!-- Message textarea -->
              <div>
                <label class="label">Description*</label>

                <v-textarea
                  v-model="formsData.message"
                  rounded
                  variant="outlined"
                  outlined
                  name="input-7-4"
                  hint="Enter at least 25 characters."
                  placeholder="Write something..."
                  no-resize
                  height="155"
                  :rules="[rules.required, customRules.min25]"
                />
              </div>

              <v-btn
                variant="flat"
                color="primary"
                size="x-large"
                type="submit"
                rounded
                height="42"
                block
                :disabled="!isFormValid"
                :loading="formLoading"
                @click.prevent="submitForm"
              >
                Send
              </v-btn>
            </v-form>
          </div>
        </v-col>
        <v-col
          class="map-container"
          cols="12"
          sm="6"
          md="8"
        >
          <div class="address">
            <div>
              <v-icon
                size="x-large"
                color="grey400"
                class="icon"
                icon="md:corporate_fare"
              />
              <span> GAMA EDTECH LTD</span>
            </div>

            <div>
              <v-icon
                size="x-large"
                color="grey400"
                class="icon"
                icon="md:location_on"
              />
              <span> Office 19394, 182-184 High Street North, London, England, E6 2JA</span>
            </div>
          </div>

          <Map
            :initial-center="[51.53874094268407, 0.05177676822036673]"
            :highlight-location="[51.53874094268407, 0.05177676822036673]"
            :show-highlight-location="true"
            :initial-zoom="zoom"
            :border-radius="20"
            :zoom-enabled="false"
          />
        </v-col>
      </v-row>
      <div />
    </v-container>
  </div>
</template>

<script setup lang="ts">
import { useRecaptcha } from '~/composables/useRecapcha'
import Map from '@/components/common/Map.client.vue'
import { useValidationRules } from '~/composables/useValidationRules'

useSeoMeta({
  title: `Contact us`,
  ogTitle: `Contact us`,
})
useHead({
  script: [{
    key: 'json-ld-schema',
    type: 'application/ld+json',
    innerHTML: JSON.stringify(getOrganizationPageSchema('ContactPage', '/contact-us', 'Contact GamaTrain')),
  }],
})

const { $toast } = useNuxtApp()
const { user } = useUser()

// The backend uses the account email for signed-in users, so only ask for one when there is none.
const hasAccountEmail = computed(() => !!user.value?.email)

const zoom = ref(16)
const rules = useValidationRules()
const customRules = {
  min25: rules.minLength(25),
}
const formsData = reactive({
  name: '',
  email: '',
  message: '',
  subject: '',
})
const isFormValid = ref<boolean>(false)
const formLoading = ref<boolean>(false)

const form = ref<HTMLFormElement | null>(null)
const { getToken, initCaptcha } = useRecaptcha()

const submitForm = async () => {
  formLoading.value = true

  if (isFormValid.value) {
    try {
      const token = await getToken('submit')

      const formData = new FormData()
      formData.append('Captcha', token)
      formData.append('FullName', formsData.name)
      if (!hasAccountEmail.value) formData.append('Email', formsData.email)
      formData.append('Subject', formsData.subject)
      formData.append('Body', formsData.message)

      const res: { succeeded: boolean, errors?: Array<{ message: string }> }
        = await useApiService.post('/api/v2/tickets', formData)

      if (res.succeeded) {
        $toast.success('Your message has been sent successfully.')
      }
      else {
        res.errors?.forEach((error: { message: string }) => {
          $toast.error(error.message)
        })
      }

      // Reset form
      if (form.value) {
        form.value.reset()
      }
    }
    catch (error: unknown) {
      console.log(error)
      formLoading.value = false
      $toast.error('An error occurred. Please try again.')
    }
    finally {
      formLoading.value = false
    }
  }
  else {
    formLoading.value = false
  }
}
</script>

<style scoped>
.form {
  display: flex;
  justify-content: space-between;
  flex-direction: column;
  gap: 0.9375rem;
}

.label {
  display: block;
  margin-bottom: 0.625rem;
  font-weight: 600;
}

.map-container {
  position: relative;
  min-height: 400px;
}

.address {
  width: calc(100% - 24px);
  background-color: rgb(var(--v-theme-grey100));
  margin: 0 24px;
  padding: 0.625rem 1.25rem;
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  transform: translate(-0.75rem, -0.75rem);
  z-index: 1000;
  border-radius: 0 0 1.25rem 1.25rem;
}

.address span {
  font-size: 1.25rem;
  font-weight: 600;
  color: rgb(var(--v-theme-grey700));
}
</style>
