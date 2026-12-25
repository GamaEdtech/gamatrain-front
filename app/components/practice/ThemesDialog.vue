<template>
  <v-dialog
    :model-value="modelValue"
    max-width="880"
    scrollable
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl">
      <v-card-title class="d-flex align-center pt-4 px-5">
        <div>
          <div class="text-h6 font-weight-bold">
            Worlds
          </div>
          <div class="text-caption text-medium-emphasis">
            Earn worlds by levelling up and keeping your streak, or unlock the premium ones.
          </div>
        </div>
        <v-spacer />
        <v-btn
          icon="md:close"
          variant="text"
          aria-label="Close"
          @click="emit('update:modelValue', false)"
        />
      </v-card-title>
      <v-card-text class="px-5 pb-5">
        <v-alert
          v-if="message"
          :type="message.type"
          variant="tonal"
          density="compact"
          class="mb-3"
          closable
          @click:close="message = null"
        >
          {{ message.text }}
          <template
            v-if="message.type === 'warning'"
            #append
          >
            <v-btn
              size="small"
              variant="flat"
              color="primary"
              to="/user/subscription"
            >
              See plans
            </v-btn>
          </template>
        </v-alert>
        <div
          v-if="!themes.length"
          class="practice-themes__grid"
        >
          <v-skeleton-loader
            v-for="n in 6"
            :key="n"
            type="image, list-item"
          />
        </div>
        <div
          v-else
          class="practice-themes__grid"
        >
          <v-card
            v-for="theme in themes"
            :key="theme.code"
            rounded="lg"
            border
            flat
            class="practice-themes__card"
            :class="{ 'practice-themes__card--on': theme.equipped }"
          >
            <div class="practice-themes__preview">
              <practice-theme-preview :theme="theme.code" />
              <div
                v-if="!theme.unlocked"
                class="practice-themes__lock"
              >
                <v-icon
                  size="32"
                  color="white"
                >
                  md:lock
                </v-icon>
              </div>
              <v-chip
                v-if="theme.kind === 'premium'"
                size="x-small"
                color="purple"
                variant="flat"
                class="practice-themes__tag font-weight-bold"
              >
                Premium
              </v-chip>
            </div>
            <div class="pa-3">
              <div class="text-body-1 font-weight-bold">
                {{ theme.name }}
              </div>
              <div class="text-caption text-medium-emphasis mb-2">
                {{ hint(theme) }}
              </div>
              <v-btn
                v-if="theme.equipped"
                block
                class="text-none"
                variant="tonal"
                color="success"
                prepend-icon="md:check"
                disabled
              >
                In use
              </v-btn>
              <v-btn
                v-else-if="theme.unlocked"
                block
                class="text-none"
                variant="flat"
                color="primary"
                :loading="busy === theme.code"
                @click="equip(theme)"
              >
                Use this world
              </v-btn>
              <v-btn
                v-else-if="theme.kind === 'premium'"
                block
                class="text-none font-weight-bold"
                variant="flat"
                color="purple"
                :loading="busy === theme.code"
                @click="buy(theme)"
              >
                Unlock for {{ theme.price }}
                <v-icon
                  end
                  size="18"
                >
                  md:diamond_outlined
                </v-icon>
              </v-btn>
              <v-btn
                v-else
                block
                class="text-none"
                variant="outlined"
                disabled
              >
                Locked
              </v-btn>
            </div>
          </v-card>
        </div>
        <div class="text-caption text-medium-emphasis mt-4">
          Premium worlds are yours for good once unlocked, and every premium world is included with any Gamatrain plan.
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { PracticeThemeDTO } from '@/types'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean], 'equipped': [code: string] }>()
const api = usePractice()
const themes = ref<PracticeThemeDTO[]>([])
const busy = ref('')
const message = ref<{ type: 'success' | 'warning' | 'error', text: string } | null>(null)

async function load() {
  const response = await api.getThemes()
  themes.value = response.data ?? []
}

function hint(theme: PracticeThemeDTO) {
  if (theme.kind === 'free')
    return 'Free'
  if (theme.kind === 'level')
    return theme.unlocked ? `Earned at level ${theme.requiredLevel}` : `Reach level ${theme.requiredLevel}`
  if (theme.kind === 'streak')
    return theme.unlocked ? `Earned with a ${theme.requiredStreak}-day streak` : `Reach a ${theme.requiredStreak}-day streak`
  if (theme.includedInPlan)
    return 'Included in your plan'
  return theme.owned ? 'Yours' : 'Premium world'
}

async function equip(theme: PracticeThemeDTO) {
  busy.value = theme.code
  const response = await api.equipTheme(theme.code)
  busy.value = ''
  if (response.succeeded) {
    themes.value = themes.value.map(t => ({ ...t, equipped: t.code === theme.code }))
    emit('equipped', theme.code)
  }
}

async function buy(theme: PracticeThemeDTO) {
  busy.value = theme.code
  message.value = null
  const response = await api.purchaseTheme(theme.code)
  busy.value = ''
  if (response.succeeded && response.data) {
    themes.value = themes.value.map(t => (t.code === theme.code ? response.data! : t))
    message.value = { type: 'success', text: `${theme.name} is yours. Enjoy the new world!` }
    await equip(response.data)
    return
  }
  message.value = {
    type: 'warning',
    text: response.errors?.[0]?.message || 'Not enough gems for this world. Any plan unlocks every premium world.',
  }
}

watch(() => props.modelValue, (open) => {
  if (open) {
    message.value = null
    load()
  }
}, { immediate: true })
</script>

<style scoped>
.practice-themes__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
}
.practice-themes__card--on { border-color: rgb(var(--v-theme-success)) !important; border-width: 2px !important; }
.practice-themes__preview { position: relative; }
.practice-themes__lock {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
}
.practice-themes__tag { position: absolute; top: 8px; left: 8px; }
</style>
