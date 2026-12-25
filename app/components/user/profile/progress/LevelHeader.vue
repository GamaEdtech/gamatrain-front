<template>
  <!-- One compact row: who, the XP level and the streak. The photo and name are edited on the profile page. -->
  <v-card
    color="secondary"
    rounded="lg"
    flat
    tag="section"
    class="pa-3 pa-sm-4 level-header"
    aria-label="Your level"
  >
    <div class="d-flex flex-wrap align-center ga-3 ga-sm-4">
      <nuxt-link
        to="/user/profile"
        aria-label="Edit your profile"
      >
        <v-avatar
          :size="48"
          color="teal500"
          class="level-header__avatar"
        >
          <v-img
            v-if="avatarUri"
            :src="avatarUri"
            alt=""
            cover
          />
          <span
            v-else
            class="text-subtitle-1 font-weight-bold"
          >{{ initials }}</span>
        </v-avatar>
      </nuxt-link>

      <div class="level-header__who">
        <p class="ma-0 text-subtitle-1 font-weight-bold text-truncate">
          Hi {{ firstName?.trim() || 'there' }} 👋
        </p>
        <div class="d-flex align-center ga-1 text-body-2 text-onInverseSurfaceSubtle">
          <nuxt-link
            v-if="handle"
            :to="`/profile/${encodeURIComponent(handle)}`"
            class="level-header__link text-truncate"
          >@{{ handle }}</nuxt-link>
          <span v-else>No username yet</span>
          <v-btn
            icon
            variant="text"
            size="x-small"
            :aria-label="handle ? 'Change your username' : 'Choose a username'"
            @click="emit('editHandle')"
          >
            <v-icon size="16">
              md:edit
            </v-icon>
          </v-btn>
        </div>
      </div>

      <div class="level-header__level flex-grow-1">
        <div class="d-flex align-center ga-2">
          <v-chip
            color="primary"
            variant="flat"
            size="small"
            class="font-weight-black"
          >
            LV {{ me?.level ?? 1 }}
          </v-chip>
          <span class="text-body-2 font-weight-bold">{{ me?.levelTitle ?? 'Newcomer' }}</span>
          <v-spacer />
          <span class="text-caption text-onInverseSurfaceSubtle text-no-wrap">{{ formatNumber(me?.xp ?? progress.points) }} XP</span>
        </div>
        <v-progress-linear
          :model-value="levelPercent"
          color="primary"
          bg-color="onInverseSurfaceMuted"
          height="8"
          rounded
          class="mt-2"
          :aria-label="`Level progress ${levelPercent}%`"
        />
        <p
          v-if="me"
          class="ma-0 mt-1 text-caption text-onInverseSurfaceSubtle"
        >
          {{ formatNumber(me.nextLevelXp - me.xp) }} XP to level {{ me.level + 1 }}
        </p>
      </div>

      <div
        class="level-header__streak d-flex align-center ga-1"
        :title="`${progress.practice.current}-day practice streak`"
      >
        <span aria-hidden="true">🔥</span>
        <span class="text-subtitle-1 font-weight-bold">{{ progress.practice.current }}</span>
        <span class="text-caption text-onInverseSurfaceSubtle">day{{ progress.practice.current === 1 ? '' : 's' }}</span>
      </div>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { LeaderboardMeDTO, ProfileProgressDTO } from '@/types'

const props = defineProps<{
  progress: ProfileProgressDTO
  me?: LeaderboardMeDTO | null
  firstName?: string | null
  lastName?: string | null
  avatarUri?: string | null
  handle?: string | null
}>()
const emit = defineEmits<{ editHandle: [] }>()

const { formatNumber } = useFormatNumber()

const initials = computed(() =>
  `${props.firstName?.[0] ?? ''}${props.lastName?.[0] ?? ''}`.toUpperCase() || '?')

// The level comes from the backend (level n starts at 50·n·(n−1) XP).
const levelPercent = computed(() => {
  const me = props.me
  if (!me) return 0
  const span = me.nextLevelXp - me.levelXp
  return span > 0 ? Math.round(((me.xp - me.levelXp) / span) * 100) : 100
})
</script>

<style scoped>
.level-header {
  color: rgb(var(--v-theme-on-secondary));
}

.level-header__avatar {
  box-shadow: 0 0 0 2px rgb(var(--v-theme-primary));
}

.level-header__who {
  min-width: 0;
  flex: 0 1 220px;
}

.level-header__level {
  flex-basis: 220px;
  min-width: 0;
}

.level-header__streak {
  padding: 8px 12px;
  border-radius: 12px;
  background: rgba(var(--v-theme-on-secondary), 0.08);
}

.level-header__link {
  color: inherit;
}

.level-header__link:hover,
.level-header__link:focus-visible {
  text-decoration: underline;
}
</style>
