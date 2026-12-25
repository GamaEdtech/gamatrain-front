<template>
  <v-dialog
    :model-value="modelValue"
    max-width="460"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card
      rounded="xl"
      class="pa-2"
    >
      <v-card-title class="text-h6 font-weight-bold">
        Reminder & daily goal
      </v-card-title>
      <v-card-text>
        <div class="text-subtitle-2 font-weight-bold mb-2">
          Daily goal
        </div>
        <v-btn-toggle
          v-model="goal"
          mandatory
          divided
          variant="outlined"
          color="primary"
          class="mb-6"
        >
          <v-btn
            v-for="minutes in [5, 10, 15]"
            :key="minutes"
            :value="minutes"
          >
            {{ minutes }} min
          </v-btn>
        </v-btn-toggle>

        <v-switch
          v-model="reminders"
          color="primary"
          inset
          hide-details
          :disabled="!profile.hasEmail"
          label="Remind me by email"
        />
        <div class="text-caption text-medium-emphasis">
          <template v-if="profile.hasEmail">
            One short email in the evening, only on days you haven't reached your goal yet. Stop it any time from the
            email itself.
          </template>
          <template v-else>
            Add an email address to your account to get reminders.
          </template>
        </div>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          @click="emit('update:modelValue', false)"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          :loading="saving"
          @click="save"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { PracticeProfileDTO } from '@/types'

const props = defineProps<{ modelValue: boolean, profile: PracticeProfileDTO }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean], 'saved': [profile: PracticeProfileDTO] }>()
const api = usePractice()
const goal = ref(props.profile.goalMinutes)
const reminders = ref(props.profile.reminders)
const saving = ref(false)

watch(() => props.modelValue, (open) => {
  if (open) {
    goal.value = props.profile.goalMinutes
    reminders.value = props.profile.reminders
  }
})

async function save() {
  saving.value = true
  const response = await api.updateSettings({ goalMinutes: goal.value, reminders: reminders.value })
  saving.value = false
  if (response.succeeded && response.data) {
    emit('saved', response.data)
    emit('update:modelValue', false)
  }
}
</script>
