<template>
  <div class="practice-home">
    <!-- Hero: today's goal, streak, level, and the big play button. -->
    <v-card
      class="practice-home__hero pa-5 pa-sm-6"
      :style="{ '--card': world.card, '--accent': world.accent }"
      rounded="xl"
      elevation="6"
    >
      <practice-theme-preview
        :theme="profile.theme"
        class="practice-home__backdrop"
        animated
      />
      <!-- Gamatrain's mascot greets the player from the world's ground. -->
      <div
        class="practice-home__mascot d-none d-sm-block"
        aria-hidden="true"
      >
        <div class="practice-home__bubble">
          {{ profile.today.goalMet ? 'Bonus round?' : 'Let\'s go!' }}
        </div>
        <img
          src="/game/practice/mascot.gif"
          alt=""
          width="120"
          height="120"
        >
      </div>
      <div class="practice-home__hero-body">
        <div class="d-flex flex-column flex-sm-row align-center ga-6">
          <v-progress-circular
            :model-value="goalPercent"
            :color="profile.today.goalMet ? 'green-accent-3' : 'amber'"
            bg-color="rgba(255,255,255,.25)"
            size="148"
            width="14"
            class="practice-home__ring"
          >
            <div class="text-center">
              <template v-if="profile.today.goalMet">
                <v-icon
                  size="40"
                  color="green-accent-3"
                >
                  md:check_circle
                </v-icon>
                <div class="text-caption font-weight-bold">
                  Goal done
                </div>
              </template>
              <template v-else>
                <div class="text-h4 font-weight-black">
                  {{ minutesLeft }}
                </div>
                <div class="text-caption">
                  min to go
                </div>
              </template>
            </div>
          </v-progress-circular>

          <div class="flex-grow-1 text-center text-sm-left">
            <div class="text-overline practice-home__muted">
              {{ greeting }}
            </div>
            <div class="text-h5 text-sm-h4 font-weight-black mb-1">
              {{ headline }}
            </div>
            <div class="text-body-2 practice-home__muted mb-4">
              {{ subline }}
            </div>
            <div class="d-flex flex-wrap justify-center justify-sm-start ga-2">
              <v-btn
                color="amber"
                size="x-large"
                variant="flat"
                rounded="lg"
                class="font-weight-black text-none practice-home__play"
                prepend-icon="md:play_arrow"
                @click="emit('play')"
              >
                {{ profile.today.goalMet ? 'Keep practising' : 'Play 5 minutes' }}
              </v-btn>
              <v-btn
                variant="tonal"
                color="white"
                size="x-large"
                rounded="lg"
                prepend-icon="md:tune"
                class="text-none"
                @click="emit('pick')"
              >
                {{ selectionLabel }}
              </v-btn>
            </div>
          </div>
        </div>
      </div>
    </v-card>

    <v-row class="mt-2">
      <!-- Streak -->
      <v-col
        cols="12"
        sm="4"
      >
        <v-card
          rounded="xl"
          border
          flat
          class="pa-4 h-100"
        >
          <div class="d-flex align-center ga-3">
            <div
              class="practice-home__flame"
              :class="{ 'practice-home__flame--off': !profile.streak }"
            >
              <v-icon size="36">
                md:local_fire_department
              </v-icon>
            </div>
            <div>
              <div class="text-h5 font-weight-black">
                {{ profile.streak }} day{{ profile.streak === 1 ? '' : 's' }}
              </div>
              <div class="text-caption text-medium-emphasis">
                Streak · best {{ profile.longestStreak }}
              </div>
            </div>
          </div>
          <div class="d-flex justify-space-between mt-4">
            <div
              v-for="day in profile.week"
              :key="day.day"
              class="text-center"
            >
              <div
                class="practice-home__day"
                :class="{ 'practice-home__day--met': day.goalMet, 'practice-home__day--today': day.day === todayKey }"
              >
                <v-icon
                  v-if="day.goalMet"
                  size="16"
                >
                  md:check
                </v-icon>
              </div>
              <div class="text-caption text-medium-emphasis mt-1">
                {{ weekday(day.day) }}
              </div>
            </div>
          </div>
          <div class="text-caption text-medium-emphasis mt-3 d-flex align-center ga-1">
            <v-icon
              size="16"
              color="light-blue"
            >
              md:ac_unit
            </v-icon>
            {{ profile.freezes }} streak freeze{{ profile.freezes === 1 ? '' : 's' }}: a missed day is covered. Earn one every 7 days.
          </div>
        </v-card>
      </v-col>

      <!-- Level -->
      <v-col
        cols="12"
        sm="4"
      >
        <v-card
          rounded="xl"
          border
          flat
          class="pa-4 h-100"
        >
          <div class="d-flex align-center ga-3">
            <div class="practice-home__level">
              {{ profile.level }}
            </div>
            <div>
              <div class="text-h5 font-weight-black">
                Level {{ profile.level }}
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ profile.xp.toLocaleString() }} XP in total
              </div>
            </div>
          </div>
          <v-progress-linear
            :model-value="levelPercent"
            color="amber-darken-1"
            bg-color="grey-lighten-2"
            height="12"
            rounded
            class="mt-5"
          />
          <div class="text-caption text-medium-emphasis mt-2">
            {{ (profile.nextLevelXp - profile.xp).toLocaleString() }} XP to level {{ profile.level + 1 }}
          </div>
          <div class="d-flex ga-4 mt-3 text-caption">
            <div><b>{{ profile.answered.toLocaleString() }}</b> answered</div>
            <div><b>{{ accuracy }}%</b> right</div>
            <div><b>{{ profile.rounds }}</b> rounds</div>
          </div>
        </v-card>
      </v-col>

      <!-- Quick actions -->
      <v-col
        cols="12"
        sm="4"
      >
        <v-card
          rounded="xl"
          border
          flat
          class="pa-2 h-100 d-flex flex-column"
        >
          <v-list
            density="comfortable"
            class="bg-transparent"
          >
            <v-list-item
              prepend-icon="md:palette"
              title="Worlds"
              subtitle="Change how your game looks"
              @click="emit('themes')"
            />
            <v-list-item
              prepend-icon="md:leaderboard"
              title="This week's top players"
              :subtitle="leaderboardHint"
              @click="emit('leaderboard')"
            />
            <v-list-item
              prepend-icon="md:notifications_active"
              title="Reminder & goal"
              :subtitle="`${profile.goalMinutes} min a day · reminder ${profile.reminders ? 'on' : 'off'}`"
              @click="emit('settings')"
            />
          </v-list>
        </v-card>
      </v-col>
    </v-row>

    <!-- Badges -->
    <v-card
      rounded="xl"
      border
      flat
      class="pa-4 mt-4"
    >
      <div class="d-flex align-center justify-space-between mb-3">
        <div class="text-subtitle-1 font-weight-bold">
          Badges
        </div>
        <div class="text-caption text-medium-emphasis">
          {{ earnedCount }} of {{ profile.badges.length }}
        </div>
      </div>
      <div class="practice-home__badges">
        <v-tooltip
          v-for="badge in profile.badges"
          :key="badge.code"
          :text="badge.description"
          location="top"
        >
          <template #activator="{ props: tip }">
            <div
              v-bind="tip"
              class="practice-home__badge"
              :class="{ 'practice-home__badge--earned': badge.earned }"
              tabindex="0"
            >
              <v-icon size="28">
                {{ badgeIcon(badge.code) }}
              </v-icon>
              <div class="text-caption font-weight-bold mt-1">
                {{ badge.name }}
              </div>
            </div>
          </template>
        </v-tooltip>
      </div>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import type { PracticeProfileDTO } from '@/types'

const props = defineProps<{ profile: PracticeProfileDTO, firstName?: string, leaderboardHint?: string }>()
const emit = defineEmits<{ play: [], pick: [], themes: [], leaderboard: [], settings: [] }>()

const world = computed(() => worldFor(props.profile.theme))
const goalPercent = computed(() => Math.min(100, Math.round((props.profile.today.seconds / Math.max(1, props.profile.today.goalSeconds)) * 100)))
const minutesLeft = computed(() => Math.max(1, Math.ceil((props.profile.today.goalSeconds - props.profile.today.seconds) / 60)))
const levelPercent = computed(() => {
  const span = props.profile.nextLevelXp - props.profile.levelXp
  return span > 0 ? Math.round(((props.profile.xp - props.profile.levelXp) / span) * 100) : 0
})
const accuracy = computed(() => (props.profile.answered ? Math.round((props.profile.correct / props.profile.answered) * 100) : 0))
const earnedCount = computed(() => props.profile.badges.filter(b => b.earned).length)
const todayKey = computed(() => props.profile.week.at(-1)?.day)

const greeting = computed(() => {
  const hour = new Date().getHours()
  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return props.firstName ? `${part}, ${props.firstName}` : part
})

const headline = computed(() => {
  const p = props.profile
  if (!p.rounds)
    return 'Five minutes a day. That\'s all.'
  if (p.today.goalMet)
    return p.streak > 1 ? `${p.streak} days in a row. Brilliant.` : 'Today\'s goal: done!'
  if (p.streak > 0)
    return `Keep your ${p.streak}-day streak alive`
  return 'Ready for today\'s 5 minutes?'
})

const subline = computed(() => {
  const p = props.profile
  if (!p.rounds)
    return 'Short rounds of real exam questions. Get them right, earn XP, build a streak.'
  if (p.today.goalMet)
    return 'Every extra round still earns XP and climbs the weekly board.'
  return `${Math.floor(p.today.seconds / 60)} of ${p.goalMinutes} minutes done today.`
})

const selectionLabel = computed(() => {
  const s = props.profile.selection
  return s?.syllabusTitle ?? s?.qualificationTitle ?? 'Choose a subject'
})

// Days come as the API's MM/dd/yyyy, which dayjs reads.
const weekday = (day: string) => dayjs(day).format('dd').charAt(0)

const BADGE_ICONS: Record<string, string> = {
  'first-round': 'md:flag',
  'streak-3': 'md:local_fire_department',
  'streak-7': 'md:whatshot',
  'streak-30': 'md:workspace_premium',
  'flawless': 'md:diamond',
  'combo-10': 'md:bolt',
  'correct-100': 'md:psychology',
  'correct-1000': 'md:school',
  'level-5': 'md:star',
  'level-10': 'md:military_tech',
}
const badgeIcon = (code: string) => BADGE_ICONS[code] ?? 'md:emoji_events'
</script>

<style scoped>
.practice-home__hero {
  position: relative;
  overflow: hidden;
  color: #fff;
  background: var(--card) !important;
}
.practice-home__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 85%;
  opacity: 0.55;
}
.practice-home__hero-body { position: relative; }
.practice-home__mascot {
  position: absolute;
  right: 3%;
  bottom: 4%;
  z-index: 1;
  pointer-events: none;
  animation: practice-mascot-float 3s ease-in-out infinite;
}
.practice-home__mascot img { display: block; filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.35)); }
.practice-home__bubble {
  position: absolute;
  right: 70%;
  top: -6px;
  white-space: nowrap;
  padding: 4px 10px;
  border-radius: 12px 12px 2px 12px;
  background: #fff;
  color: #222;
  font-weight: 800;
  font-size: 0.8rem;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);
}
@keyframes practice-mascot-float {
  0%, 100% { translate: 0 0; }
  50% { translate: 0 -6px; }
}
@media (prefers-reduced-motion: reduce) {
  .practice-home__mascot { animation: none; }
}
.practice-home__hero::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.15));
  pointer-events: none;
}
.practice-home__hero-body { z-index: 1; }
.practice-home__ring { background: rgba(0, 0, 0, 0.35); border-radius: 50%; }
.practice-home__muted { opacity: 0.85; }
.practice-home__play { animation: practice-breathe 2.4s ease-in-out infinite; }
.practice-home__flame {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(160deg, #ffb300, #f4511e);
}
.practice-home__flame--off { background: #bdbdbd; }
.practice-home__day {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eeeeee;
  color: #fff;
}
.practice-home__day--met { background: linear-gradient(160deg, #ffb300, #f4511e); }
.practice-home__day--today { outline: 2px solid #ffb300; outline-offset: 2px; }
.practice-home__level {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  font-weight: 900;
  color: #fff;
  background: linear-gradient(160deg, #7c4dff, #3949ab);
}
.practice-home__badges {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 10px;
}
.practice-home__badge {
  text-align: center;
  padding: 10px 6px;
  border-radius: 14px;
  background: #f5f5f5;
  color: #9e9e9e;
  filter: grayscale(1);
}
.practice-home__badge--earned {
  filter: none;
  color: #6d4c00;
  background: linear-gradient(160deg, #fff8e1, #ffe082);
}
@keyframes practice-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.04); }
}
</style>
