<template>
  <div class="lb-page">
    <!-- Hero: the week, the tabs and the podium of the board on show -->
    <section class="lb-hero">
      <v-container class="lb-container pb-0">
        <div class="d-flex align-center justify-space-between flex-wrap ga-3">
          <div>
            <h1 class="text-h4 font-weight-black text-white">
              Leaderboard
            </h1>
            <div class="text-body-2 lb-hero-sub mt-1">
              Week {{ weekNumber }}<span v-if="resetsIn"> · resets in {{ resetsIn }}</span> · fresh groups every Monday
            </div>
          </div>
          <img
            src="/game/practice/mascot.gif"
            alt=""
            width="72"
            height="72"
            class="lb-mascot d-none d-sm-block"
          >
        </div>

        <v-tabs
          v-model="tab"
          color="primary"
          class="lb-tabs mt-4"
          show-arrows
        >
          <v-tab
            v-for="t in tabs"
            :key="t.value"
            :value="t.value"
            class="text-none font-weight-bold"
          >
            {{ t.title }}
          </v-tab>
        </v-tabs>

        <div
          v-if="tab !== 'schools' && podium.length"
          class="pt-6"
        >
          <leaderboard-podium :people="podium" />
        </div>
        <div
          v-else
          class="pt-4"
        />
      </v-container>
    </section>

    <v-container class="lb-container py-6">
      <v-row>
        <v-col
          cols="12"
          md="8"
        >
          <!-- My group -->
          <template v-if="tab === 'group'">
            <v-card
              v-if="!isAuthenticatedUi"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-6 text-center"
            >
              <div class="text-h6 font-weight-bold text-grey900">
                Race 29 learners like you this week
              </div>
              <div class="text-body-2 text-grey600 mt-1 mb-4">
                Earn XP and you join a group of 30 with similar activity. The top 5 earn a badge, and nobody drops down.
              </div>
              <v-btn
                color="primary"
                rounded="lg"
                class="text-none font-weight-bold"
                @click="signIn"
              >
                Sign in to join
              </v-btn>
            </v-card>

            <v-skeleton-loader
              v-else-if="(loadingGroup && !group) || loadingMe"
              type="list-item-avatar@6"
            />

            <!-- Teachers, parents and staff earn XP but aren't ranked, so there is no group to join. -->
            <v-card
              v-else-if="notRanked"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-6 text-center"
            >
              <div class="lb-big-emoji">
                🎓
              </div>
              <div class="text-h6 font-weight-bold text-grey900 mt-2">
                The leaderboard is for students
              </div>
              <div class="text-body-2 text-grey600 mt-1 mb-4">
                You still earn XP, levels and badges for what you contribute. See how students are doing this week.
              </div>
              <v-btn
                color="primary"
                rounded="lg"
                class="text-none font-weight-bold"
                @click="tab = 'everyone'"
              >
                See the student board
              </v-btn>
            </v-card>

            <v-card
              v-else-if="group && !group.joined"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-6 text-center"
            >
              <div class="lb-big-emoji">
                🏁
              </div>
              <div class="text-h6 font-weight-bold text-grey900 mt-2">
                Your first XP this week puts you in a group
              </div>
              <div class="text-body-2 text-grey600 mt-1">
                Answer an exam question right or get a contribution approved to join this week's race.
              </div>
              <div
                v-if="group.lastWeek?.rank"
                class="text-body-2 text-grey700 mt-4"
              >
                Last week: #{{ group.lastWeek.rank }} of {{ group.lastWeek.members }} in {{ group.lastWeek.groupName }}
                <span v-if="group.lastWeek.topZone"> · 🏅 badge zone</span>
              </div>
            </v-card>

            <v-card
              v-else-if="group"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-2 pa-sm-3"
            >
              <div class="d-flex align-center ga-3 px-2 py-2">
                <span class="lb-big-emoji">{{ display.group(group.name) }}</span>
                <div class="flex-grow-1">
                  <div class="text-subtitle-1 font-weight-bold text-grey900">
                    {{ group.name }} group
                  </div>
                  <div class="text-caption text-grey500">
                    {{ group.members }} of {{ group.capacity }} learners · {{ display.zone(group.zoneSize) }}
                  </div>
                </div>
              </div>
              <template
                v-for="person in group.entries"
                :key="person.rank"
              >
                <leaderboard-person-row
                  :person="person"
                  :in-zone="person.rank <= group.zoneSize"
                />
                <div
                  v-if="person.rank === group.zoneSize && group.entries.length > group.zoneSize"
                  class="d-flex align-center ga-2 my-2 px-3"
                >
                  <v-divider color="primary" />
                  <span class="text-caption font-weight-bold text-primaryStrong text-no-wrap">🏅 Badge zone</span>
                  <v-divider color="primary" />
                </div>
              </template>
            </v-card>
          </template>

          <!-- Everyone / All-time -->
          <template v-else-if="tab === 'everyone' || tab === 'alltime'">
            <div class="d-flex align-center flex-wrap ga-2 mb-3">
              <v-chip-group
                v-model="scope"
                mandatory
                column
                selected-class="lb-chip-on"
                class="py-0"
              >
                <v-chip
                  v-for="s in scopes"
                  :key="s.value"
                  :value="s.value"
                  variant="outlined"
                  class="font-weight-bold"
                  :disabled="s.value !== 'Global' && !isAuthenticatedUi"
                >
                  {{ s.title }}
                </v-chip>
              </v-chip-group>
              <v-spacer />
              <v-btn-toggle
                v-model="source"
                mandatory
                density="compact"
                rounded="lg"
                variant="outlined"
                divided
              >
                <v-btn
                  value="All"
                  class="text-none"
                >
                  All XP
                </v-btn>
                <v-btn
                  value="Practice"
                  class="text-none"
                >
                  Practice
                </v-btn>
              </v-btn-toggle>
            </div>

            <v-skeleton-loader
              v-if="loadingBoard && !board"
              type="list-item-avatar@8"
            />
            <v-card
              v-else-if="board && !board.scopeAvailable"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-6 text-center"
            >
              <div class="text-body-1 font-weight-bold text-grey900">
                Add your {{ scopeNoun }} to your profile to see this board
              </div>
              <v-btn
                to="/user/profile"
                color="primary"
                rounded="lg"
                class="text-none font-weight-bold mt-4"
              >
                Edit profile
              </v-btn>
            </v-card>
            <v-card
              v-else-if="board && !board.entries.length"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-6 text-center text-body-2 text-grey600"
            >
              Nobody has earned XP here yet. Be the first!
            </v-card>
            <v-card
              v-else-if="board"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-2 pa-sm-3"
            >
              <div class="text-caption text-grey500 px-3 pb-1">
                {{ board.total.toLocaleString('en-US') }} learners ranked
              </div>
              <leaderboard-person-row
                v-for="person in board.entries"
                :key="person.rank"
                :person="person"
              />
              <template v-if="board.me && !board.entries.some(e => e.isMe) && board.me.neighbours.length">
                <div class="text-center text-grey400 my-1">
                  ⋮
                </div>
                <div class="text-caption font-weight-bold text-grey600 px-3 pb-1">
                  You're in the top {{ board.me.percentile }}%
                </div>
                <leaderboard-person-row
                  v-for="person in board.me.neighbours"
                  :key="`n${person.rank}`"
                  :person="person"
                />
              </template>
            </v-card>
          </template>

          <!-- Schools -->
          <template v-else-if="tab === 'schools'">
            <v-skeleton-loader
              v-if="loadingSchools && !schools"
              type="list-item-avatar@8"
            />
            <v-card
              v-else-if="schools"
              rounded="xl"
              variant="outlined"
              class="lb-card pa-2 pa-sm-3"
            >
              <div class="text-caption text-grey500 px-3 pb-2">
                Ranked by the average XP of members active this week (at least {{ schools.minActiveMembers }} active), so a small school can beat a big one.
              </div>
              <div
                v-if="!schools.entries.length"
                class="text-body-2 text-grey600 pa-4 text-center"
              >
                No school has {{ schools.minActiveMembers }} active members yet this week.
              </div>
              <div
                v-for="school in schools.entries"
                :key="school.id"
                class="d-flex align-center ga-3 px-3 py-2 rounded-lg"
                :class="{ 'lb-row-me': school.isMine }"
              >
                <span class="lb-rank text-body-2 font-weight-bold text-grey500 text-center">{{ school.rank }}</span>
                <v-avatar
                  size="36"
                  color="grey100"
                >
                  <span aria-hidden="true">🏫</span>
                </v-avatar>
                <div class="flex-grow-1 min-w-0">
                  <nuxt-link
                    :to="`/school/${school.id}`"
                    class="text-body-2 font-weight-bold text-grey900 text-truncate d-block text-decoration-none"
                  >
                    {{ school.name }}
                  </nuxt-link>
                  <div class="text-caption text-grey500">
                    {{ school.cityName ? `${school.cityName} · ` : '' }}{{ school.activeMembers }} active
                  </div>
                </div>
                <span class="text-body-2 font-weight-bold text-grey900 text-no-wrap">{{ display.xp(school.averageXp) }}</span>
              </div>
              <div
                v-if="schools.mine && !schools.mine.rank"
                class="text-body-2 text-grey600 px-3 py-3"
              >
                🏫 {{ schools.mine.name }} has {{ schools.mine.activeMembers }} active this week.
                It needs {{ schools.minActiveMembers }} to be ranked: invite your classmates.
              </div>
            </v-card>
          </template>
        </v-col>

        <v-col
          cols="12"
          md="4"
          class="d-flex flex-column ga-4"
        >
          <v-card
            v-if="isAuthenticatedUi && me"
            rounded="xl"
            variant="outlined"
            class="lb-card pa-4"
          >
            <div class="d-flex align-center ga-2">
              <v-chip
                color="primary"
                variant="flat"
                size="small"
                class="font-weight-bold"
              >
                Level {{ me.level }}
              </v-chip>
              <span class="text-body-2 font-weight-bold text-grey700">{{ me.levelTitle }}</span>
              <v-spacer />
              <span class="text-caption text-grey500">{{ display.xp(me.xp) }}</span>
            </div>
            <v-progress-linear
              :model-value="levelProgress"
              color="primary"
              bg-color="grey200"
              rounded
              height="8"
              class="mt-3"
            />
            <div class="text-caption text-grey500 mt-1">
              {{ display.xp(me.nextLevelXp - me.xp) }} to level {{ me.level + 1 }}
            </div>

            <v-divider class="my-4" />

            <div class="text-subtitle-2 font-weight-bold text-grey900">
              Your week
            </div>
            <div class="d-flex ga-6 mt-2">
              <div>
                <div class="text-h6 font-weight-black text-grey900">
                  {{ me.weekXp.toLocaleString('en-US') }}
                </div>
                <div class="text-caption text-grey500">
                  XP this week
                </div>
              </div>
              <div>
                <div class="text-h6 font-weight-black text-grey900">
                  {{ me.bestWeekXp.toLocaleString('en-US') }}
                </div>
                <div class="text-caption text-grey500">
                  best week
                </div>
              </div>
            </div>
            <div
              class="lb-history d-flex align-end ga-1 mt-3"
              role="img"
              aria-label="Your XP in the last 8 weeks"
            >
              <div
                v-for="(week, i) in me.history"
                :key="week.weekStart"
                class="lb-history-bar flex-grow-1 rounded-t"
                :class="i === me.history.length - 1 ? 'bg-primary' : 'bg-grey300'"
                :style="{ height: `${historyHeight(week.xp)}%` }"
                :title="`${week.weekStart}: ${week.xp} XP`"
              />
            </div>
            <div class="text-caption text-grey500 mt-1">
              You vs you, last 8 weeks
            </div>

            <template v-if="me.ranked">
              <v-divider class="my-4" />

              <v-switch
                :model-value="me.hidden"
                color="primary"
                density="compact"
                hide-details
                inset
                label="Hide me from boards"
                :loading="savingHidden"
                @update:model-value="toggleHidden"
              />
              <div class="text-caption text-grey500">
                You keep earning XP and see your own place. Others don't see you.
              </div>
            </template>
          </v-card>

          <leaderboard-earn-xp />
        </v-col>
      </v-row>
    </v-container>

    <!-- Mobile: your place stays in reach -->
    <div
      v-if="isAuthenticatedUi && myPlaceLine"
      class="lb-sticky d-md-none"
    >
      <div class="d-flex align-center ga-3 px-4 py-3">
        <span class="lb-big-emoji">🏆</span>
        <div class="text-body-2 font-weight-bold text-white flex-grow-1">
          {{ myPlaceLine }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  ApiResult,
  LeaderboardBoardDTO,
  LeaderboardGroupDTO,
  LeaderboardMeDTO,
  LeaderboardPeriod,
  LeaderboardPersonDTO,
  LeaderboardSchoolsDTO,
  LeaderboardScope,
  LeaderboardSource,
} from '@/types'

useHead({
  title: 'Leaderboard | Weekly groups, schools and badges',
  meta: [
    {
      name: 'description',
      content: 'Earn XP from exams, practice and contributions. Race a weekly group of 30, rank your school and collect badges on Gamatrain.',
    },
  ],
})

type Tab = 'group' | 'everyone' | 'schools' | 'alltime'

const router = useRouter()
const route = useRoute()
const { isAuthenticated, isAuthenticatedUi } = useAuth()
const api = useLeaderboard()
const display = useLeaderboardDisplay()

const tabs: { title: string, value: Tab }[] = [
  { title: 'My group', value: 'group' },
  { title: 'Everyone', value: 'everyone' },
  { title: 'Schools', value: 'schools' },
  { title: 'All-time', value: 'alltime' },
]
const scopes: { title: string, value: LeaderboardScope }[] = [
  { title: 'Global', value: 'Global' },
  { title: 'My school', value: 'School' },
  { title: 'My country', value: 'Country' },
  { title: 'My grade', value: 'Grade' },
]

const tab = ref<Tab>('everyone')
const scope = ref<LeaderboardScope>('Global')
const source = ref<LeaderboardSource>('All')

const board = ref<LeaderboardBoardDTO | null>(null)
const group = ref<LeaderboardGroupDTO | null>(null)
const schools = ref<LeaderboardSchoolsDTO | null>(null)
const me = ref<LeaderboardMeDTO | null>(null)
const loadingBoard = ref(false)
const loadingGroup = ref(false)
const loadingSchools = ref(false)
/** Until it's known whether the caller is ranked, the group tab waits, so a teacher never sees "join a group" flash by. */
const loadingMe = ref(false)
const savingHidden = ref(false)
const now = ref(Date.now())

// The guest board (global, this week) is rendered on the server and shared through the cache: it carries no caller.
const { data: initialBoard } = await useAsyncData('leaderboardGlobalWeek', () =>
  useApiService.get<ApiResult<LeaderboardBoardDTO>>('/api/v2/leaderboard', { period: 'Week', scope: 'Global', source: 'All' }, { public: true }),
)
if (initialBoard.value?.succeeded && initialBoard.value.data) board.value = initialBoard.value.data

const period = computed<LeaderboardPeriod>(() => (tab.value === 'alltime' ? 'All' : 'Week'))
const scopeNoun = computed(() => ({ Global: 'location', School: 'school', Country: 'country', Grade: 'grade' })[scope.value])

const loadBoard = async () => {
  loadingBoard.value = true
  const response = await api.getBoard(period.value, isAuthenticated.value ? scope.value : 'Global', source.value)
  if (response.succeeded && response.data) board.value = response.data
  loadingBoard.value = false
}

const loadGroup = async () => {
  if (!isAuthenticated.value) return
  loadingGroup.value = true
  const response = await api.getGroup()
  if (response.succeeded && response.data) group.value = response.data
  loadingGroup.value = false
}

const loadSchools = async () => {
  loadingSchools.value = true
  const response = await api.getSchools()
  if (response.succeeded && response.data) schools.value = response.data
  loadingSchools.value = false
}

const loadMe = async () => {
  if (!isAuthenticated.value) return
  loadingMe.value = true
  const response = await api.getMe()
  if (response.succeeded && response.data) me.value = response.data
  loadingMe.value = false
}

const loadTab = async () => {
  if (tab.value === 'group') await loadGroup()
  else if (tab.value === 'schools') await loadSchools()
  else await loadBoard()
}

watch(tab, (value) => {
  // Keep the tab in the address for sharing, without a route change: the page is keyed by its full path, so a router
  // navigation would remount it, and the remount would read the tab and navigate again, forever.
  const url = new URL(window.location.href)
  if (value === 'everyone') url.searchParams.delete('tab')
  else url.searchParams.set('tab', value)
  window.history.replaceState(window.history.state, '', url)
  loadTab()
})
watch([scope, source], loadBoard)

let timer: ReturnType<typeof setInterval> | undefined
onMounted(async () => {
  timer = setInterval(() => (now.value = Date.now()), 60000)
  const asked = route.query.tab as Tab | undefined
  const start: Tab = asked && tabs.some(t => t.value === asked) ? asked : (isAuthenticated.value ? 'group' : 'everyone')
  if (start !== tab.value) tab.value = start // the watcher loads it
  // A signed-in caller's Everyone board carries their own place; the server-rendered one doesn't.
  else if (isAuthenticated.value) loadBoard()
  if (isAuthenticated.value) loadMe()
})
onBeforeUnmount(() => clearInterval(timer))

/** Signed in, but not on the boards: only students are ranked. */
const notRanked = computed(() => me.value?.ranked === false)

const podium = computed<LeaderboardPersonDTO[]>(() => {
  if (tab.value === 'group') return group.value?.joined && !notRanked.value ? group.value.entries.slice(0, 3) : []
  return board.value?.scopeAvailable ? board.value.entries.slice(0, 3) : []
})

const endsAt = computed(() => me.value?.endsAt ?? group.value?.endsAt ?? board.value?.endsAt)
const resetsIn = computed(() => display.timeLeft(endsAt.value, now.value))
const weekNumber = computed(() => {
  return isoWeek(parseApiDate(board.value?.weekStart ?? group.value?.weekStart) ?? new Date())
})

const levelProgress = computed(() => {
  if (!me.value) return 0
  const span = me.value.nextLevelXp - me.value.levelXp
  return span > 0 ? Math.round(((me.value.xp - me.value.levelXp) / span) * 100) : 100
})

const historyMax = computed(() => Math.max(1, ...(me.value?.history ?? []).map(h => h.xp)))
const historyHeight = (value: number) => Math.max(4, Math.round((value / historyMax.value) * 100))

const myPlaceLine = computed(() => {
  if (!me.value?.ranked) return ''
  const g = me.value.group
  if (!g) return `${display.xp(me.value.weekXp)} this week · earn XP to join a group`
  const next = g.xpToNext ? ` · ${g.xpToNext} XP to #${g.rank - 1}` : ''
  return `#${g.rank} in ${g.name}${g.inZone ? ' 🏅' : ''}${next}`
})

const toggleHidden = async (value: boolean | null) => {
  if (!me.value) return
  savingHidden.value = true
  const response = await api.setHidden(!!value)
  if (response.succeeded) me.value.hidden = !!value
  savingHidden.value = false
}

const signIn = () => router.push({ query: { ...route.query, auth_form: 'login' } })
</script>

<style scoped>
.lb-hero {
  /* The site header (64px) sits over the top of the page. */
  padding-top: 72px;
  /* Dark in both themes, like the other page headers. */
  background: linear-gradient(135deg, #1e2a44 0%, #2b3b5e 60%, #4a3b1e 100%);
}
.lb-container {
  max-width: 1120px;
}
.lb-hero-sub {
  color: rgba(255, 255, 255, 0.75);
}
.lb-tabs :deep(.v-tab) {
  color: rgba(255, 255, 255, 0.8);
}
.lb-mascot {
  image-rendering: pixelated;
}
.lb-card {
  border-color: rgb(var(--v-theme-grey200));
}
.lb-big-emoji {
  font-size: 28px;
  line-height: 1;
}
.lb-rank {
  width: 28px;
  flex: none;
}
.lb-row-me {
  background: rgb(var(--v-theme-primary100));
  outline: 1px solid rgb(var(--v-theme-primary));
}
.lb-chip-on {
  background: rgb(var(--v-theme-inverseSurfaceStrong)) !important;
  color: #fff !important;
}
.lb-history {
  height: 56px;
}
.lb-history-bar {
  min-width: 8px;
}
.lb-sticky {
  position: sticky;
  bottom: 0;
  z-index: 5;
  background: rgb(var(--v-theme-inverseSurfaceStrong));
  border-top: 2px solid rgb(var(--v-theme-primary));
}
.min-w-0 {
  min-width: 0;
}
</style>
