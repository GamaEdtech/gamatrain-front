<template>
  <v-avatar
    :size="size"
    :color="showPhoto ? undefined : 'grey100'"
    :class="{ 'lb-avatar-me': person.isMe }"
  >
    <v-img
      v-if="showPhoto"
      :src="person.photo!"
      :alt="person.name"
      cover
      @error="failed = true"
    />
    <span
      v-else
      class="lb-animal"
      :style="{ fontSize: `${Math.round(size * 0.55)}px` }"
      aria-hidden="true"
    >{{ animal(person.animal) }}</span>
  </v-avatar>
</template>

<script setup lang="ts">
import type { LeaderboardPersonDTO } from '@/types'

const props = withDefaults(defineProps<{ person: Pick<LeaderboardPersonDTO, 'photo' | 'animal' | 'name' | 'isMe'>, size?: number }>(), { size: 40 })

const { animal } = useLeaderboardDisplay()
// A photo that fails to load falls back to the animal (or a smile), never an empty circle.
const failed = ref(false)
watch(() => props.person.photo, () => (failed.value = false))
const showPhoto = computed(() => !!props.person.photo && !failed.value)
</script>

<style scoped>
.lb-avatar-me {
  box-shadow: 0 0 0 2px rgb(var(--v-theme-primary));
}
.lb-animal {
  line-height: 1;
}
</style>
