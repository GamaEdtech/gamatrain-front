<template>
  <v-container class="practice-page">
    <practice-landing
      v-if="!isAuthenticatedUi"
      @play="signIn"
    />

    <!-- The player couldn't be loaded: say so, never an endless skeleton. -->
    <v-empty-state
      v-else-if="!profile && loadError"
      icon="md:cloud_off"
      title="The game couldn't load"
      :text="loadError"
    >
      <template #actions>
        <v-btn
          color="primary"
          class="text-none"
          prepend-icon="md:refresh"
          @click="loadProfile"
        >
          Try again
        </v-btn>
      </template>
    </v-empty-state>

    <!-- Loading the player -->
    <div v-else-if="!profile">
      <v-skeleton-loader
        type="image"
        class="rounded-xl mb-4"
        height="260"
      />
      <v-skeleton-loader type="card@2" />
    </div>

    <practice-home
      v-else-if="screen === 'home'"
      :profile="profile"
      :first-name="user?.firstName"
      :leaderboard-hint="leaderboardHint"
      @play="play"
      @pick="screen = 'pick'"
      @themes="themesOpen = true"
      @leaderboard="leaderboardOpen = true"
      @settings="settingsOpen = true"
    />

    <practice-picker
      v-else-if="screen === 'pick'"
      @picked="onPicked"
      @cancel="screen = 'home'"
    />

    <div v-else-if="screen === 'play'">
      <div
        v-if="!round"
        class="practice-page__starting"
      >
        <v-progress-circular
          indeterminate
          color="amber"
          size="56"
        />
        <div class="text-body-1 mt-3">
          Building your round…
        </div>
      </div>
      <practice-stage
        v-else
        :key="round.roundId"
        :round="round"
        :theme="profile.theme"
        :today="profile.today"
        :sound-on="soundOn"
        :audio="audioRef"
        @answered="onAnswered"
        @finished="finish"
        @quit="quit"
        @toggle-sound="toggleSound"
      />
      <div
        v-if="round && !smAndDown"
        class="text-caption text-medium-emphasis mt-2 text-center"
      >
        Keys 1–4 to answer · Enter to continue · F for full screen
      </div>
    </div>

    <practice-results
      v-else-if="screen === 'results' && summary"
      :summary="summary"
      :profile="profile"
      :theme="profile.theme"
      @again="play"
      @home="goHome"
    />

    <!-- Dialogs load on first open, so the page's first paint doesn't wait for them. -->
    <lazy-practice-themes-dialog
      v-if="seen.themes"
      v-model="themesOpen"
      @equipped="onEquipped"
    />
    <lazy-practice-leaderboard-dialog
      v-if="seen.leaderboard"
      v-model="leaderboardOpen"
    />
    <lazy-practice-settings-dialog
      v-if="profile && seen.settings"
      v-model="settingsOpen"
      :profile="profile"
      @saved="profile = $event"
    />

    <!-- After the first finished round: the one moment to offer the evening reminder. -->
    <v-dialog
      v-model="reminderOffer"
      max-width="420"
    >
      <v-card
        rounded="xl"
        class="pa-5 text-center"
      >
        <v-icon
          size="48"
          color="deep-orange"
        >
          md:local_fire_department
        </v-icon>
        <div class="text-h6 font-weight-bold mt-2">
          Want a nudge to keep your streak?
        </div>
        <div class="text-body-2 text-medium-emphasis mt-1 mb-4">
          We'll send one short email in the evening, only on days you haven't played yet. Turn it off any time.
        </div>
        <div class="d-flex justify-center ga-2">
          <v-btn
            variant="text"
            @click="answerReminderOffer(false)"
          >
            No thanks
          </v-btn>
          <v-btn
            color="primary"
            variant="flat"
            @click="answerReminderOffer(true)"
          >
            Yes, remind me
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="noQuestions"
      color="warning"
    >
      No questions to play there yet. Pick another subject.
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import type { PracticeAnswerResultDTO, PracticeProfileDTO, PracticeRoundDTO, PracticeRoundSummaryDTO, PracticeSelectionDTO } from '@/types'
import { useDisplay } from 'vuetify'

// The daily practice game: home (goal, streak, level, badges) → pick a subject → a round of 10 real exam questions
// → results. Everything that counts (answers, XP, streak) is decided by the server.
// A signed-out visitor gets the introduction, which is also what the server renders.

type Screen = 'home' | 'pick' | 'play' | 'results'

const title = 'Daily Exam Question Quiz Game'
const description = 'Practise exam-style questions in a free five-minute daily quiz game. Build a streak, earn XP and climb the weekly leaderboard.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
useHead({ link: [{ rel: 'canonical', href: 'https://gamatrain.com/game/alpha' }] })

const SOUND_KEY = 'gama-practice-sound'
const OFFER_KEY = 'gama-practice-reminder-offered'

const api = usePractice()
const { user } = useUser()
const { isAuthenticatedUi } = useAuth()
const router = useRouter()
const { smAndDown } = useDisplay()

const profile = ref<PracticeProfileDTO | null>(null)
const screen = ref<Screen>('home')
const round = ref<PracticeRoundDTO | null>(null)
const summary = ref<PracticeRoundSummaryDTO | null>(null)
const themesOpen = ref(false)
const leaderboardOpen = ref(false)
const settingsOpen = ref(false)
const reminderOffer = ref(false)
const noQuestions = ref(false)
const soundOn = ref(true)
const leaderboardHint = ref('See where you rank')
let audio: GameAudio | null = null
const audioRef = shallowRef<GameAudio | null>(null)

const loadError = ref('')

async function loadProfile() {
  loadError.value = ''
  const response = await api.getProfile()
  if (!isAuthenticatedUi.value) return
  if (response.succeeded && response.data)
    profile.value = response.data
  else {
    const message = response.errors?.[0]?.message ?? ''
    loadError.value = !message || /fetch|network|timeout/i.test(message)
      ? 'We couldn\'t reach the game server. Check your connection and try again.'
      : message
  }
}

async function loadLeaderboardHint() {
  const response = await api.getLeaderboard(true)
  const rank = response.data?.myRank
  leaderboardHint.value = rank ? `You're #${rank} this week` : 'See where you rank'
}

function selection() {
  const s = profile.value?.selection
  return { qualificationId: s?.qualificationId, syllabusId: s?.syllabusId }
}

async function play() {
  if (!profile.value?.selection?.qualificationId && !profile.value?.selection?.syllabusId) {
    screen.value = 'pick'
    return
  }
  // A click: browsers allow sound from here on.
  audio?.unlock()
  audio?.setMuted(!soundOn.value)
  summary.value = null
  round.value = null
  screen.value = 'play'
  const response = await api.startRound(selection())
  // Signed out meanwhile (here and below): the introduction is showing, so leave it alone.
  if (!isAuthenticatedUi.value) return
  if (!response.succeeded || !response.data?.questions.length) {
    noQuestions.value = true
    screen.value = 'pick'
    return
  }
  round.value = response.data
  audio?.startMusic(MUSIC_THEMES[worldFor(profile.value?.theme).music]!)
}

function onPicked(picked: PracticeSelectionDTO) {
  if (profile.value)
    profile.value = { ...profile.value, selection: picked }
  play()
}

function onAnswered(result: PracticeAnswerResultDTO) {
  if (!profile.value)
    return
  profile.value = {
    ...profile.value,
    today: result.today,
    streak: result.streak,
    xp: result.totalXp,
    level: result.level,
  }
}

async function finish() {
  audio?.stopMusic()
  if (!round.value)
    return
  const response = await api.finishRound(round.value.roundId)
  if (!isAuthenticatedUi.value) return
  summary.value = response.data ?? null
  await loadProfile()
  screen.value = summary.value ? 'results' : 'home'
  maybeOfferReminder()
}

async function quit() {
  audio?.stopMusic()
  if (round.value)
    await api.finishRound(round.value.roundId)
  if (!isAuthenticatedUi.value) return
  round.value = null
  await loadProfile()
  screen.value = 'home'
}

function goHome() {
  screen.value = 'home'
  loadLeaderboardHint()
}

function onEquipped(code: string) {
  if (profile.value)
    profile.value = { ...profile.value, theme: code }
}

function maybeOfferReminder() {
  if (!profile.value || profile.value.reminders || !profile.value.hasEmail)
    return
  try {
    if (localStorage.getItem(OFFER_KEY))
      return
    localStorage.setItem(OFFER_KEY, '1')
  }
  catch { /* private mode: offer anyway, once per visit */ }
  setTimeout(() => (reminderOffer.value = isAuthenticatedUi.value), 1200)
}

async function answerReminderOffer(yes: boolean) {
  reminderOffer.value = false
  if (!yes)
    return
  const response = await api.updateSettings({ reminders: true })
  if (response.data)
    profile.value = response.data
}

function toggleSound() {
  soundOn.value = !soundOn.value
  audio?.unlock()
  audio?.setMuted(!soundOn.value)
  try {
    localStorage.setItem(SOUND_KEY, soundOn.value ? 'on' : 'off')
  }
  catch { /* not saved in private mode */ }
}

onMounted(() => {
  audio = new GameAudio()
  audioRef.value = audio
  try {
    soundOn.value = localStorage.getItem(SOUND_KEY) !== 'off'
  }
  catch { /* default: on */ }
})

// The sign-in dialog opens over the introduction; the game takes its place once the visitor is signed in.
const signIn = () => router.push({ query: { auth_form: 'login', auth_noredirect: 'true' } })

watch(isAuthenticatedUi, (signedIn) => {
  if (signedIn) {
    loadProfile()
    loadLeaderboardHint()
    return
  }
  audio?.stopMusic()
  profile.value = null
  round.value = null
  summary.value = null
  screen.value = 'home'
  reminderOffer.value = false
}, { immediate: true })

const seen = reactive({ themes: false, leaderboard: false, settings: false })
watchEffect(() => {
  seen.themes ||= themesOpen.value
  seen.leaderboard ||= leaderboardOpen.value
  seen.settings ||= settingsOpen.value
})

onBeforeUnmount(() => {
  audio?.dispose()
  releaseWorlds()
})
</script>

<style scoped>
.practice-page {
  max-width: 1040px;
  padding-top: 88px !important; /* clear the fixed site header */
  padding-bottom: 48px !important;
}
.practice-page__starting {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 9;
  border-radius: 16px;
  background: #0f1b3d;
  color: #fff;
}
</style>
