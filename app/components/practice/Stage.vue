<template>
  <div
    ref="rootEl"
    class="pstage"
    :class="{ 'pstage--compact': compact, 'pstage--full': fullscreen }"
    :style="cssVars"
  >
    <div
      ref="sceneEl"
      class="pstage__scene"
    >
      <canvas
        ref="canvas"
        :width="W"
        :height="H"
        class="pstage__canvas"
        aria-hidden="true"
      />

      <!-- HUD -->
      <div class="pstage__hud">
        <div class="pstage__track">
          <span
            v-for="(state, index) in progress"
            :key="index"
            class="pstage__dot"
            :class="[`pstage__dot--${state}`, `pstage__dot--${kindOf(index)}`, { 'pstage__dot--current': index === questionIndex && phase !== 'finale' }]"
            :title="kindOf(index) === 'mission' ? 'Mission' : kindOf(index) === 'boss' ? 'Boss question' : 'Question'"
          >
            <v-icon
              v-if="kindOf(index) !== 'plain'"
              size="10"
            >
              {{ kindOf(index) === 'mission' ? 'md:rocket_launch' : 'md:skull' }}
            </v-icon>
          </span>
        </div>
        <div class="d-flex align-center ga-2">
          <transition name="pstage-pop">
            <div
              v-if="combo >= 2"
              :key="combo"
              class="pstage__combo"
            >
              <v-icon size="16">
                md:local_fire_department
              </v-icon>
              x{{ combo }}
            </div>
          </transition>
          <div class="pstage__xp">
            <v-icon
              size="16"
              color="amber-darken-2"
            >
              md:bolt
            </v-icon>
            <span>{{ roundXp }}</span> XP
          </div>
          <v-tooltip
            location="bottom"
            :text="goalLabel"
          >
            <template #activator="{ props: tip }">
              <v-progress-circular
                v-bind="tip"
                :model-value="goalPercent"
                :color="today.goalMet ? 'green-accent-3' : 'amber'"
                bg-color="rgba(255,255,255,.3)"
                size="30"
                width="4"
                class="pstage__goal"
              >
                <v-icon
                  v-if="today.goalMet"
                  size="14"
                  color="green-accent-3"
                >
                  md:check
                </v-icon>
              </v-progress-circular>
            </template>
          </v-tooltip>
          <v-btn
            :icon="fullscreen ? 'md:fullscreen_exit' : 'md:fullscreen'"
            :aria-label="fullscreen ? 'Exit full screen' : 'Full screen'"
            size="x-small"
            class="pstage__hud-btn"
            variant="flat"
            @click="toggleFullscreen"
          />
          <v-btn
            :icon="soundOn ? 'md:volume_up' : 'md:volume_off'"
            :aria-label="soundOn ? 'Mute sound' : 'Turn sound on'"
            size="x-small"
            class="pstage__hud-btn"
            variant="flat"
            @click="emit('toggle-sound')"
          />
          <v-btn
            icon="md:close"
            aria-label="Leave the round"
            size="x-small"
            class="pstage__hud-btn"
            variant="flat"
            @click="emit('quit')"
          />
        </div>
      </div>

      <!-- Answer blocks: page elements laid over the scene, so text wraps, typesets and stays accessible. -->
      <transition-group
        name="pblock"
        tag="div"
        class="pstage__blocks"
      >
        <button
          v-for="(option, index) in blockOptions"
          :key="`${question!.id}-${option.number}`"
          type="button"
          class="pblock"
          :class="[`pblock--${blockState[index] ?? 'idle'}`, { 'pblock--hit': hitIndex === index, 'pblock--dim': dimmed(index), 'pblock--letter': compact }]"
          :style="blockStyle(index)"
          :disabled="phase !== 'question'"
          :aria-label="`Answer ${LETTERS[index]}`"
          @click="answer(index)"
        >
          <span class="pblock__key">{{ LETTERS[index] }}</span>
          <span
            v-if="!compact"
            class="pblock__text"
            v-html="option.text"
          />
          <img
            v-if="!compact && option.image && !option.text"
            :src="option.image"
            :alt="`Answer ${LETTERS[index]}`"
            class="pblock__img"
          >
        </button>
      </transition-group>

      <!-- A mission: the four options are items on the ground (drawn on the canvas); a tag over each names its option. -->
      <div
        v-if="missionOn && ['question', 'answering', 'explain'].includes(phase)"
        class="pstage__items"
      >
        <button
          v-for="(option, index) in question!.options"
          :key="`${question!.id}-i${option.number}`"
          type="button"
          class="pitem"
          :class="[`pitem--${blockState[index] ?? 'idle'}`, { 'pitem--taken': carried === index, 'pitem--dim': dimmed(index) }]"
          :style="itemStyle(index)"
          :disabled="phase !== 'question'"
          :aria-label="`Answer ${LETTERS[index]}`"
          @click="answer(index)"
        >
          <span class="pitem__tag">
            <b>{{ LETTERS[index] }}</b>
            <span
              v-if="!compact"
              v-html="option.text"
            />
          </span>
        </button>
      </div>

      <!-- Feedback over the scene -->
      <transition name="pstage-word">
        <div
          v-if="word"
          :key="word.id"
          class="pstage__word"
          :class="`pstage__word--${word.kind}`"
        >
          <div class="pstage__word-main">
            {{ word.text }}
          </div>
          <div
            v-if="word.sub"
            class="pstage__word-sub"
          >
            {{ word.sub }}
          </div>
        </div>
      </transition>

      <transition name="pstage-banner">
        <div
          v-if="comboBanner"
          :key="comboBanner"
          class="pstage__banner"
        >
          <v-icon size="22">
            md:local_fire_department
          </v-icon>
          COMBO ×{{ comboBanner }}
        </div>
      </transition>

      <transition name="pstage-fade">
        <div
          v-if="phase === 'intro'"
          class="pstage__intro"
        >
          <div class="pstage__intro-kicker">
            {{ worldName }}
          </div>
          <div class="pstage__intro-title">
            {{ round.questions[0]?.syllabusTitle ?? 'Practice' }}
          </div>
          <div class="pstage__intro-sub">
            {{ round.questions.length }} questions<template v-if="missionCount">
              · {{ missionCount }} mission{{ missionCount > 1 ? 's' : '' }}
            </template> · {{ bossCount ? `${bossCount} boss${bossCount > 1 ? 'es' : ''}` : 'no bosses' }}
          </div>
        </div>
      </transition>

      <transition name="pstage-pop">
        <div
          v-if="celebration"
          class="pstage__celebrate"
        >
          <v-icon
            :icon="celebration.icon"
            size="60"
            :color="celebration.color"
          />
          <div class="pstage__celebrate-title">
            {{ celebration.title }}
          </div>
          <div class="text-body-1">
            {{ celebration.text }}
          </div>
        </div>
      </transition>

      <!-- Wide screens: the question, a boss card and the explanation float over the scene. -->
      <template v-if="!compact && question">
        <transition name="pcard">
          <div
            v-if="phase === 'question' && !question.isBoss"
            :key="`q-${question.id}`"
            ref="questionCard"
            class="pcard pcard--top"
          >
            <div
              v-if="missionOn"
              class="pmission"
            >
              <div class="pmission__kicker">
                <v-icon size="15">
                  md:rocket_launch
                </v-icon>
                Mission
              </div>
              <div class="pmission__text">
                {{ question.scenario!.mission }}
              </div>
              <div class="pmission__hint">
                {{ missionHint(question.scenario!.item) }}
              </div>
            </div>
            <practice-question-text
              :class="{ pmission__question: missionOn }"
              :question="question"
              :index="questionIndex"
              :total="round.questions.length"
              @zoom="zoomSrc = $event"
            />
          </div>
        </transition>
        <transition name="pcard-boss">
          <div
            v-if="phase === 'question' && question.isBoss"
            :key="`b-${question.id}`"
            ref="bossCard"
            class="pcard pcard--boss"
          >
            <practice-question-text
              :question="question"
              :index="questionIndex"
              :total="round.questions.length"
              @zoom="zoomSrc = $event"
            />
            <practice-choice-grid
              :options="question.options"
              :states="blockState"
              :disabled="phase !== 'question'"
              @pick="answer"
            />
          </div>
        </transition>
        <transition name="pcard">
          <div
            v-if="phase === 'explain' && result"
            ref="explainCard"
            class="pcard pcard--explain"
          >
            <practice-explanation
              :result="result"
              :question="question"
              @next="next"
              @zoom="zoomSrc = $event"
            />
          </div>
        </transition>
      </template>
    </div>

    <!-- Narrow screens: question, answers and explanation sit under the scene. -->
    <div
      v-if="compact && question && phase !== 'intro' && phase !== 'finale'"
      ref="compactPanel"
      class="pstage__panel"
    >
      <practice-explanation
        v-if="phase === 'explain' && result"
        :result="result"
        :question="question"
        @next="next"
        @zoom="zoomSrc = $event"
      />
      <template v-else>
        <div
          v-if="missionOn"
          class="pmission"
        >
          <div class="pmission__kicker">
            <v-icon size="15">
              md:rocket_launch
            </v-icon>
            Mission
          </div>
          <div class="pmission__text">
            {{ question.scenario!.mission }}
          </div>
          <div class="pmission__hint">
            {{ missionHint(question.scenario!.item) }}
          </div>
        </div>
        <practice-question-text
          :key="question.id"
          :class="{ pmission__question: missionOn }"
          :question="question"
          :index="questionIndex"
          :total="round.questions.length"
          @zoom="zoomSrc = $event"
        />
        <practice-mission-choices
          v-if="missionOn"
          :options="question.options"
          :item="question.scenario!.item"
          :states="blockState"
          :disabled="phase !== 'question'"
          @pick="answer"
        />
        <practice-choice-grid
          v-else
          :options="question.options"
          :states="blockState"
          :disabled="phase !== 'question'"
          @pick="answer"
        />
      </template>
    </div>

    <v-dialog
      :model-value="!!zoomSrc"
      max-width="760"
      @update:model-value="zoomSrc = ''"
    >
      <v-card class="pa-2">
        <img
          :src="zoomSrc"
          alt="Image, zoomed"
          class="pstage__zoomed"
        >
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="offline"
      color="error"
      timeout="4000"
    >
      Couldn't send your answer. Check your connection and tap it again.
    </v-snackbar>
  </div>
</template>

<script setup lang="ts">
import type { PracticeAnswerResultDTO, PracticeRoundDTO, PracticeTodayDTO } from '@/types'
import type { TargetState } from '~/utils/practiceMission'
import { drawItem, drawTarget, MISSION_ITEM_COLORS, MISSION_ITEM_X, MISSION_TARGET_X, missionHint, targetCenterY } from '~/utils/practiceMission'
import { useDisplay } from 'vuetify'

// One round of the practice game. A robot travels through a themed world: on each question it jumps into an answer
// block (or zaps a boss for a hard question), then runs on to the next spot. Answers go to the server one by one;
// nothing here decides what is right or how much XP it is worth.
//
// Performance: the canvas loop never touches Vue state (the scene is a plain object), static scenery is cached by
// practiceWorld, the loop stops while the tab or the scene is hidden, particles are pooled and capped, and detail drops
// on its own when frames run slow or the player prefers reduced motion.

type BlockState = 'idle' | 'right' | 'wrong'
type Phase = 'intro' | 'question' | 'answering' | 'explain' | 'between' | 'finale' | 'done'

const props = defineProps<{
  round: PracticeRoundDTO
  theme: string
  soundOn: boolean
  today: PracticeTodayDTO
  audio: GameAudio | null
}>()

const emit = defineEmits<{
  'answered': [result: PracticeAnswerResultDTO]
  'finished': []
  'quit': []
  'toggle-sound': []
}>()

const LETTERS = ['A', 'B', 'C', 'D']
const BLOCK_W = 200
const BLOCK_H = 74
const BLOCK_Y = 232
const BLOCK_GAP = 16
const GAP = { from: 700, to: 800 }
const FLAG_X = 880
const START_X = 110
const STEP = 720 // camera travel between questions
const MAX_PARTICLES = 420
const RIGHT_WORDS = ['Brilliant!', 'Nailed it!', 'Spot on!', 'Superb!', 'Correct!', 'Sharp!', 'Great!']

// The hero is Gamatrain's mascot: a 24-frame wave, 80×80 a frame, in one strip (public/game/practice/mascot-wave.png).
const MASCOT_SRC = '/game/practice/mascot-wave.png'
const MASCOT_FRAME = 80
const MASCOT_FRAMES = 24
const MASCOT_WAVE_MS = 320 + (MASCOT_FRAMES - 1) * 50 // the GIF's timing: the first frame held, then 50 ms each
const MASCOT_SCALE = 1.2
const MASCOT_CENTER_X = 48 // the body's centre inside a frame
const MASCOT_FEET_Y = 66 // where its feet are inside a frame
const ROBOT_SIZE = 64 // its footprint, for walking and jumping

// An original boss: a one-eyed horned blob.
const BOSS = [
  '..H..........H..',
  '..HH........HH..',
  '...HPPPPPPPPH...',
  '..PPPPPPPPPPPP..',
  '.PPPPWWWWWWPPPP.',
  '.PPPWWWWWWWWPPP.',
  'PPPPWWWEEWWWPPPP',
  'PPPPWWWEEWWWPPPP',
  'PPPPPWWWWWWPPPPP',
  'PPLPPPPPPPPPPLPP',
  'PPLLPTPTPTPTLLPP',
  '.PPPPPPPPPPPPPP.',
  '..PPP..PP..PPP..',
  '..DD...DD...DD..',
]
const BOSS_PX = 6
const BOSS_W = BOSS[0]!.length * BOSS_PX
const BOSS_H = BOSS.length * BOSS_PX
const BOSS_X = 770

const { smAndDown } = useDisplay()
const compact = computed(() => smAndDown.value)
const renderMath = useMathJaxRender()
const api = usePractice()

const canvas = ref<HTMLCanvasElement | null>(null)
const sceneEl = ref<HTMLElement | null>(null)
const questionCard = ref<HTMLElement | null>(null)
const bossCard = ref<HTMLElement | null>(null)
const explainCard = ref<HTMLElement | null>(null)
const compactPanel = ref<HTMLElement | null>(null)
const zoomSrc = ref('')
const offline = ref(false)

const palette = computed(() => worldFor(props.theme))
const worldName = computed(() => palette.value.name)
const cssVars = computed(() => ({
  '--card': palette.value.card,
  '--accent': palette.value.accent,
  '--b-face': palette.value.block[0],
  '--b-top': palette.value.block[1],
  '--b-side': palette.value.block[2],
}))

const questionIndex = ref(0)
const question = computed(() => props.round.questions[questionIndex.value])
const phase = ref<Phase>('intro')
const result = ref<PracticeAnswerResultDTO | null>(null)
const blockState = ref<BlockState[]>([])
const hitIndex = ref(-1)
const progress = ref<('todo' | 'right' | 'wrong')[]>(props.round.questions.map(() => 'todo'))
const combo = ref(0)
const roundXp = ref(0)
const today = ref<PracticeTodayDTO>({ ...props.today })
const word = ref<{ id: number, text: string, sub?: string, kind: 'right' | 'wrong' | 'boss' } | null>(null)
const comboBanner = ref(0)
const celebration = ref<{ icon: string, color: string, title: string, text: string } | null>(null)
const bossCount = computed(() => props.round.questions.filter(q => q.isBoss).length)
// A question with a scenario plays as a mission; a boss never does (the server sends none for one either).
const missionOn = computed(() => !!question.value?.scenario && !question.value.isBoss)
/** What each question of the round is, for its dot in the HUD. */
function kindOf(index: number): 'mission' | 'boss' | 'plain' {
  const q = props.round.questions[index]
  return q?.isBoss ? 'boss' : q?.scenario ? 'mission' : 'plain'
}
const missionCount = computed(() => props.round.questions.filter(q => q.scenario && !q.isBoss).length)
const carried = ref(-1)
const blockOptions = computed(() => {
  const q = question.value
  return q && !q.isBoss && !missionOn.value && ['question', 'answering', 'explain'].includes(phase.value) ? q.options : []
})
const isLast = computed(() => questionIndex.value === props.round.questions.length - 1)
const goalPercent = computed(() => Math.min(100, Math.round((today.value.seconds / Math.max(1, today.value.goalSeconds)) * 100)))
const goalLabel = computed(() => today.value.goalMet
  ? 'Today\'s goal done!'
  : `Today: ${Math.floor(today.value.seconds / 60)} of ${Math.round(today.value.goalSeconds / 60)} minutes`)

let shownAt = 0
let wordId = 0

// ---- the scene: plain data, read only by the render loop ----

interface Particle { x: number, y: number, vx: number, vy: number, life: number, max: number, color: string, size: number, g: number }
interface Boss { x: number, y: number, hp: number, state: 'enter' | 'idle' | 'hurt' | 'laugh' | 'gone', since: number }
interface Beam { x0: number, y0: number, x1: number, y1: number, since: number, ok: boolean | null }

const scene = {
  cam: 0,
  robotX: -80,
  robotY: GROUND - ROBOT_SIZE,
  facing: 1,
  running: false,
  squash: 0,
  happy: 0,
  shake: 0,
  flash: 0,
  hasGap: false,
  bridge: 0,
  boss: null as Boss | null,
  beam: null as Beam | null,
  combo: 0,
  target: { state: 'waiting' as TargetState, since: 0 },
  spin: 0, // a victory flip, in turns
  wobble: 0, // a dizzy shake after a wrong answer
}
const particles: Particle[] = []

let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let running = false
let visible = true
let lastFrame = 0
let clock = 0
let density = 1
let slowFrames = 0
let reducedMotion = false
let observer: IntersectionObserver | null = null
let unmounted = false
let mascot: HTMLImageElement | null = null

const now = () => clock

function blockX(index: number, n = question.value?.options.length ?? 4) {
  return (W - (n * BLOCK_W + (n - 1) * BLOCK_GAP)) / 2 + index * (BLOCK_W + BLOCK_GAP)
}

function blockStyle(index: number) {
  return {
    'left': `${(blockX(index) / W) * 100}%`,
    'top': `${(BLOCK_Y / H) * 100}%`,
    'width': `${(BLOCK_W / W) * 100}%`,
    'height': `${(BLOCK_H / H) * 100}%`,
    '--d': `${index * 80}ms`,
  }
}

function itemStyle(index: number) {
  const x = MISSION_ITEM_X[index] ?? 0
  return {
    'left': `${((x - 60) / W) * 100}%`,
    'top': `${((GROUND - 132) / H) * 100}%`,
    'width': `${(120 / W) * 100}%`,
    'height': `${(134 / H) * 100}%`,
    '--c': MISSION_ITEM_COLORS[index],
    '--d': `${index * 90}ms`,
  }
}

const dimmed = (index: number) => phase.value !== 'question' && hitIndex.value !== index && blockState.value[index] === 'idle'

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, reducedMotion ? Math.min(ms, 300) : ms))

function tween(ms: number, step: (t: number) => void, ease: (t: number) => number = t => t) {
  const duration = reducedMotion ? Math.min(ms, 250) : ms
  return new Promise<void>((resolve) => {
    const start = performance.now()
    const tick = (time: number) => {
      const t = Math.min(1, (time - start) / duration)
      step(ease(t))
      if (t < 1 && !unmounted)
        requestAnimationFrame(tick)
      else
        resolve()
    }
    requestAnimationFrame(tick)
  })
}
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2)

// ---- particles ----

function spawn(p: Omit<Particle, 'life'>) {
  if (particles.length >= MAX_PARTICLES * Math.max(0.3, density))
    return
  particles.push({ life: p.max, ...p })
}

function burst(x: number, y: number, colors: string[], count: number, speed = 5, gravity = 0.18, size = 5) {
  const n = Math.round(count * Math.max(0.35, density))
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const v = speed * (0.4 + Math.random() * 0.8)
    spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, max: 40 + Math.random() * 30, color: colors[i % colors.length]!, size: size * (0.6 + Math.random() * 0.7), g: gravity })
  }
}

function confetti(count: number) {
  const colors = ['#ffca28', '#ef5350', '#42a5f5', '#66bb6a', '#ab47bc', '#ff7043']
  const n = Math.round(count * Math.max(0.35, density))
  for (let i = 0; i < n; i++)
    spawn({ x: Math.random() * W, y: -10 - Math.random() * 120, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, max: 160, color: colors[i % colors.length]!, size: 6, g: 0.02 })
}

function fireworks() {
  const sets = [['#ffeb3b', '#ff9800'], ['#40c4ff', '#ffffff'], ['#ff4081', '#ea80fc']]
  for (let k = 0; k < 4; k++) {
    setTimeout(() => {
      if (unmounted)
        return
      burst(200 + Math.random() * 560, 90 + Math.random() * 120, sets[k % 3]!, 46, 6, 0.06, 4)
      props.audio?.play('pop')
    }, k * 280)
  }
}

// ---- sprites, drawn once per color and reused ----

const spriteCache = new Map<string, HTMLCanvasElement>()

function sprite(key: string, rows: string[], colors: Record<string, string>, px: number) {
  let c = spriteCache.get(key)
  if (!c) {
    c = document.createElement('canvas')
    c.width = rows[0]!.length * px
    c.height = rows.length * px
    const g = c.getContext('2d')!
    rows.forEach((row, r) => {
      for (let i = 0; i < row.length; i++) {
        const color = colors[row[i]!]
        if (color) {
          g.fillStyle = color
          g.fillRect(i * px, r * px, px, px)
        }
      }
    })
    spriteCache.set(key, c)
  }
  return c
}

function bossSprite(variant: 'idle' | 'laugh' | 'flash') {
  let rows = [...BOSS]
  if (variant === 'laugh')
    rows = rows.map((row, i) => (i === 6 || i === 7 ? row.replace(/E/g, 'W') : i === 8 ? 'PPPPPWEEEEWPPPPP' : row))
  const colors: Record<string, string> = variant === 'flash'
    ? Object.fromEntries('HPWELTD'.split('').map(k => [k, '#ffffff']))
    : { H: '#ffd54f', P: '#8e24aa', W: '#ffffff', E: '#1b1b2f', L: '#ba68c8', T: '#fff8e1', D: '#4a148c' }
  return sprite(`boss-${variant}`, rows, colors, BOSS_PX)
}

// ---- animation helpers ----

async function walkTo(x: number) {
  const from = scene.robotX
  scene.facing = x >= from ? 1 : -1
  scene.running = true
  await tween(Math.max(160, Math.abs(x - from) * 2), (t) => {
    scene.robotX = from + (x - from) * t
  })
  scene.running = false
  scene.facing = 1
}

async function jump(height: number, onTop?: () => void) {
  const ground = GROUND - ROBOT_SIZE
  scene.squash = 0.25
  await tween(190, (t) => {
    scene.robotY = ground - height * Math.sin((t * Math.PI) / 2)
  })
  onTop?.()
  await tween(190, (t) => {
    scene.robotY = ground - height * Math.cos((t * Math.PI) / 2)
  })
  scene.squash = 0.35
  props.audio?.play('land')
  burst(scene.robotX + ROBOT_SIZE / 2, GROUND, ['rgba(255,255,255,.8)', 'rgba(200,200,200,.6)'], 8, 2.5, 0.05, 5)
}

/** A right answer: a hop with a full flip. */
async function cheer() {
  const ground = GROUND - ROBOT_SIZE
  await tween(560, (t) => {
    scene.robotY = ground - Math.sin(t * Math.PI) * 46
    scene.spin = t
  })
  scene.spin = 0
  scene.squash = 0.3
  props.audio?.play('land')
}

/** The camera travels one step while the robot runs back to its spot: the round is a journey through the world. */
async function travel(distance = STEP) {
  const fromCam = scene.cam
  const fromX = scene.robotX
  scene.running = true
  scene.facing = 1
  props.audio?.play('whoosh')
  await tween(950, (t) => {
    scene.cam = fromCam + distance * t
    scene.robotX = fromX + (START_X - fromX) * t
  }, easeInOut)
  scene.running = false
}

function showWord(text: string, kind: 'right' | 'wrong' | 'boss', sub?: string, ms = 1100) {
  const id = ++wordId
  word.value = { id, text, kind, sub }
  setTimeout(() => {
    if (word.value?.id === id)
      word.value = null
  }, ms)
}

function celebrate(next: { icon: string, color: string, title: string, text: string }, ms = 2600) {
  celebration.value = next
  confetti(90)
  setTimeout(() => {
    if (celebration.value === next)
      celebration.value = null
  }, ms)
}

function typeset() {
  nextTick(() => {
    for (const el of [questionCard.value, bossCard.value, explainCard.value, compactPanel.value]) {
      if (el)
        renderMath(el)
    }
  })
}

function preload() {
  for (const q of props.round.questions) {
    for (const src of [q.image, ...q.options.map(o => o.image)]) {
      if (src) {
        const img = new Image()
        img.decoding = 'async'
        img.src = src
      }
    }
  }
}

// ---- the round ----

async function intro() {
  phase.value = 'intro'
  scene.robotX = -80
  scene.running = true
  await tween(1300, (t) => {
    scene.cam = -260 + 260 * t
    scene.robotX = -80 + (START_X + 80) * t
  }, easeInOut)
  scene.running = false
  // A hello wave while the title is up.
  scene.happy = 1
  props.audio?.play('go')
  await wait(1100)
  await showQuestion()
}

async function showQuestion() {
  result.value = null
  hitIndex.value = -1
  scene.happy = 0
  carried.value = -1
  scene.target = { state: 'waiting', since: now() }
  blockState.value = (question.value?.options ?? []).map(() => 'idle')
  if (question.value?.isBoss) {
    // The boss drops in before its card opens.
    const boss: Boss = { x: BOSS_X, y: -BOSS_H, hp: 1, state: 'enter', since: now() }
    scene.boss = boss
    props.audio?.play('boss')
    showWord('BOSS QUESTION', 'boss', '×2 XP', 1300)
    await tween(520, (t) => {
      boss.y = -BOSS_H + GROUND * t * t
    })
    boss.state = 'idle'
    scene.shake = 0.6
    burst(BOSS_X + BOSS_W / 2, GROUND, ['#d1c4e9', '#ffffff'], 18, 4, 0.12, 6)
    await wait(250)
  }
  phase.value = 'question'
  shownAt = performance.now()
  typeset()
}

async function answer(index: number) {
  const q = question.value
  if (!q || phase.value !== 'question' || !q.options[index])
    return
  phase.value = 'answering'
  const seconds = Math.max(1, Math.round((performance.now() - shownAt) / 1000))
  // Send now, animate meanwhile: the animation hides the round trip.
  const sending = api.answer(props.round.roundId, { questionId: q.id, choice: q.options[index]!.number, seconds })

  if (q.isBoss) {
    scene.facing = 1
    scene.beam = { x0: scene.robotX + ROBOT_SIZE, y0: scene.robotY + ROBOT_SIZE - 40, x1: BOSS_X + 20, y1: GROUND - BOSS_H / 2, since: now(), ok: null }
    props.audio?.play('zap')
    await wait(380)
  }
  else if (missionOn.value) {
    // Walk to the item, pick it up, carry it to the target.
    await walkTo(MISSION_ITEM_X[index]! - ROBOT_SIZE / 2)
    carried.value = index
    scene.squash = 0.25
    props.audio?.play('pop')
    await walkTo(MISSION_TARGET_X - 100 - ROBOT_SIZE / 2)
  }
  else {
    await walkTo(blockX(index) + BLOCK_W / 2 - ROBOT_SIZE / 2)
    props.audio?.play('jump')
    await jump(GROUND - ROBOT_SIZE - (BLOCK_Y + BLOCK_H), () => {
      hitIndex.value = index
    })
  }

  const response = await sending
  if (unmounted)
    return
  if (!response.succeeded || !response.data) {
    scene.beam = null
    hitIndex.value = -1
    carried.value = -1
    if (response.errors?.some(e => /already/i.test(e.message ?? ''))) {
      await next()
    }
    else {
      offline.value = true
      phase.value = 'question'
    }
    return
  }

  const r = response.data
  result.value = r
  today.value = r.today
  combo.value = r.combo
  scene.combo = r.combo
  if (!r.repeated)
    roundXp.value += r.xp + r.bonusXp
  const rightIndex = q.options.findIndex(o => o.number === r.correctChoice)
  emit('answered', r)

  if (r.isCorrect) {
    blockState.value[index] = 'right'
    progress.value[questionIndex.value] = 'right'
    scene.happy = 1
    const boss = scene.boss
    if (q.isBoss && boss) {
      if (scene.beam)
        scene.beam.ok = true
      boss.state = 'hurt'
      boss.since = now()
      await wait(260)
      boss.hp = 0
      scene.flash = 0.6
      scene.shake = 1
      props.audio?.play('explode')
      burst(BOSS_X + BOSS_W / 2, GROUND - BOSS_H / 2, ['#8e24aa', '#ba68c8', '#ffd54f', '#ffffff'], 70, 7, 0.15, 7)
      burst(BOSS_X + BOSS_W / 2, GROUND - BOSS_H / 2, ['#ffca28', '#ff8f00'], 24, 6, 0.25, 8)
      boss.state = 'gone'
      scene.beam = null
    }
    else if (missionOn.value && q.scenario) {
      carried.value = -1
      scene.target = { state: 'fixed', since: now() }
      scene.flash = 0.35
      const cy = targetCenterY(q.scenario.target, GROUND)
      burst(MISSION_TARGET_X, cy, [MISSION_ITEM_COLORS[index]!, '#ffffff', '#ffe082'], 60, 7, 0.12, 6)
      burst(MISSION_TARGET_X, cy, ['#69f0ae', '#ffffff'], 24, 4, -0.02, 4)
      props.audio?.play('complete')
      void cheer()
    }
    else {
      burst(blockX(index) + BLOCK_W / 2, BLOCK_Y + BLOCK_H / 2, ['#ffca28', '#ffe082', '#ffffff', '#69f0ae'], 34, 6, 0.22, 6)
      void cheer()
    }
    props.audio?.play('coin')
    const praise = RIGHT_WORDS[Math.floor(Math.random() * RIGHT_WORDS.length)]!
    showWord(missionOn.value && q.scenario?.success ? 'Mission complete!' : praise, 'right', missionOn.value && q.scenario?.success ? `${q.scenario.success} · +${r.xp} XP` : `+${r.xp} XP`, missionOn.value ? 1900 : 1100)
    if ([3, 5, 7, 10].includes(r.combo)) {
      comboBanner.value = r.combo
      props.audio?.play('combo')
      setTimeout(() => (comboBanner.value = 0), 1300)
    }
  }
  else {
    blockState.value[index] = 'wrong'
    progress.value[questionIndex.value] = 'wrong'
    scene.shake = 0.7
    scene.wobble = 1
    props.audio?.play('wrong')
    const boss = scene.boss
    if (q.isBoss && boss) {
      if (scene.beam)
        scene.beam.ok = false
      boss.state = 'laugh'
      boss.since = now()
    }
    else if (missionOn.value && q.scenario) {
      // It doesn't fit: the target sputters and the item goes back to its place.
      scene.target = { state: 'failed', since: now() }
      carried.value = -1
      burst(MISSION_TARGET_X, targetCenterY(q.scenario.target, GROUND), ['#9e9e9e', '#616161', '#ff5252'], 30, 4, -0.03, 7)
    }
    showWord('Almost!', 'wrong', 'Here\'s the idea', 900)
    await wait(350)
    if (rightIndex >= 0)
      blockState.value[rightIndex] = 'right'
  }

  if (r.goalJustMet) {
    props.audio?.play('complete')
    celebrate({
      icon: 'md:emoji_events',
      color: 'amber',
      title: 'Daily goal done!',
      text: r.streak > 1 ? `${r.streak}-day streak · +${r.bonusXp} XP` : `Streak started · +${r.bonusXp} XP`,
    }, 3000)
  }
  else if (r.leveledUp) {
    props.audio?.play('complete')
    celebrate({ icon: 'md:military_tech', color: 'amber', title: `Level ${r.level}!`, text: 'Keep going' })
  }

  // A wrong answer stops to explain; a right one keeps the pace.
  if (!r.isCorrect) {
    await wait(250)
    scene.beam = null
    phase.value = 'explain'
    typeset()
    return
  }

  // A mission holds a moment longer, so the fixed target can be seen.
  await wait(q.isBoss ? 900 : missionOn.value ? 1700 : 700)
  await next()
}

async function next() {
  if (unmounted || phase.value === 'between' || phase.value === 'finale' || phase.value === 'done')
    return
  if (isLast.value) {
    await finale()
    return
  }
  phase.value = 'between'
  scene.happy = 0
  if (scene.boss)
    scene.boss.state = 'gone'
  await travel()
  scene.boss = null
  questionIndex.value++
  await showQuestion()
}

async function finale() {
  phase.value = 'finale'
  scene.boss = null
  await travel(STEP * 0.6)
  scene.hasGap = true
  for (let plank = 1; plank <= 5; plank++) {
    scene.bridge = plank
    props.audio?.play('plank')
    burst(GAP.from + (plank - 0.5) * 20, GROUND, ['#d98b3a', '#ffcc80'], 5, 2, 0.15, 4)
    await wait(110)
  }
  await walkTo(FLAG_X - ROBOT_SIZE)
  scene.happy = 1
  props.audio?.play('complete')
  fireworks()
  await wait(1500)
  if (unmounted)
    return
  phase.value = 'done'
  emit('finished')
}

// ---- full screen: the browser's own where it exists; elsewhere (iPhone Safari) the game covers the page instead ----

const rootEl = ref<HTMLElement | null>(null)
const fullscreen = ref(false)
let nativeFullscreen = false

async function toggleFullscreen() {
  const el = rootEl.value
  if (!el)
    return
  if (fullscreen.value) {
    if (nativeFullscreen && document.fullscreenElement)
      await document.exitFullscreen().catch(() => {})
    fullscreen.value = false
    nativeFullscreen = false
    return
  }
  if (document.fullscreenEnabled && el.requestFullscreen) {
    try {
      await el.requestFullscreen({ navigationUI: 'hide' })
      nativeFullscreen = true
      fullscreen.value = true
      // Phones: play it sideways when the browser allows it.
      const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
      orientation.lock?.('landscape').catch(() => {})
      return
    }
    catch {
      // fall through to covering the page
    }
  }
  fullscreen.value = true
}

function onFullscreenChange() {
  // Esc or the browser's own exit.
  if (nativeFullscreen && !document.fullscreenElement) {
    nativeFullscreen = false
    fullscreen.value = false
  }
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'f' || event.key === 'F') {
    toggleFullscreen()
    return
  }
  if (event.key === 'Escape' && fullscreen.value && !nativeFullscreen) {
    fullscreen.value = false
    return
  }
  if (['1', '2', '3', '4'].includes(event.key)) {
    answer(Number(event.key) - 1)
  }
  else if ((event.key === 'Enter' || event.key === ' ') && phase.value === 'explain') {
    event.preventDefault()
    next()
  }
}

// ---- drawing ----

function mascotFrame(ms: number) {
  return ms < 320 ? 0 : Math.min(MASCOT_FRAMES - 1, 1 + Math.floor((ms - 320) / 50))
}

function drawRobot(c: CanvasRenderingContext2D, t: number) {
  if (!mascot?.complete || !mascot.naturalWidth)
    return
  const grounded = Math.abs(scene.robotY - (GROUND - ROBOT_SIZE)) < 1
  const idle = !scene.running && grounded
  const bob = idle ? Math.sin(t * 3) * 1.5 : scene.running && grounded ? -Math.abs(Math.sin(t * 14)) * 5 : 0
  // It waves without a break when happy, now and then while it waits, and holds still while it moves.
  const ms = scene.happy > 0 ? (t * 1000) % MASCOT_WAVE_MS : idle ? (t * 1000) % 5200 : MASCOT_WAVE_MS
  const frame = ms < MASCOT_WAVE_MS ? mascotFrame(ms) : 0
  const sq = scene.squash
  scene.squash = Math.max(0, scene.squash - 0.03)
  const size = MASCOT_FRAME * MASCOT_SCALE
  const w = size * (1 + sq * 0.3)
  const h = size * (1 - sq * 0.25)
  const feetX = scene.robotX + ROBOT_SIZE / 2
  const feetY = scene.robotY + ROBOT_SIZE + bob
  const bodyY = feetY - 34 * MASCOT_SCALE

  // Shadow shrinks as it rises.
  const lift = Math.min(1, (GROUND - ROBOT_SIZE - scene.robotY) / 90)
  c.fillStyle = `rgba(0,0,0,${0.22 - lift * 0.12})`
  c.beginPath()
  c.ellipse(feetX, GROUND + 2, (ROBOT_SIZE / 2) * (1 - lift * 0.4), 5, 0, 0, Math.PI * 2)
  c.fill()

  // Combo: it heats up, a glow behind it and sparks rising.
  if (scene.combo >= 3) {
    const hot = scene.combo >= 6 ? ['#e040fb', '#7c4dff', '#ffffff'] : ['#ff9100', '#ffd54f', '#ff3d00']
    const g = c.createRadialGradient(feetX, bodyY, 6, feetX, bodyY, 64)
    g.addColorStop(0, scene.combo >= 6 ? 'rgba(224,64,251,.45)' : 'rgba(255,145,0,.42)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.globalAlpha = 0.75 + Math.sin(t * 6) * 0.25
    c.fillStyle = g
    c.fillRect(feetX - 64, bodyY - 64, 128, 128)
    c.globalAlpha = 1
    if (density > 0.3 && Math.random() < 0.6)
      spawn({ x: feetX + (Math.random() - 0.5) * 50, y: bodyY + 10, vx: (Math.random() - 0.5) * 0.6, vy: -1.5 - Math.random() * 1.5, max: 26, color: hot[Math.floor(Math.random() * 3)]!, size: 4, g: -0.02 })
  }

  const sx = -MASCOT_CENTER_X * (w / MASCOT_FRAME)
  const sy = -MASCOT_FEET_Y * (h / MASCOT_FRAME) + (feetY - bodyY)
  const lean = scene.running ? 0.12 * scene.facing : grounded ? 0 : -0.06 * scene.facing
  const turn = lean + scene.spin * Math.PI * 2 + Math.sin(t * 32) * 0.18 * scene.wobble
  scene.wobble = Math.max(0, scene.wobble - 0.015)
  const sourceX = frame * MASCOT_FRAME
  c.imageSmoothingEnabled = true
  // Speed lines: two fading copies trail it while it runs.
  if (scene.running && density > 0.5) {
    for (const [back, alpha] of [[16, 0.22], [30, 0.1]] as const) {
      c.save()
      c.globalAlpha = alpha
      c.translate(feetX - back * scene.facing, bodyY)
      c.rotate(turn)
      c.scale(scene.facing, 1)
      c.drawImage(mascot, sourceX, 0, MASCOT_FRAME, MASCOT_FRAME, sx, sy, w, h)
      c.restore()
    }
  }
  // Pivot on the body, so a flip turns it in place.
  c.save()
  c.translate(feetX, bodyY)
  c.rotate(turn)
  c.scale(scene.facing, 1)
  c.drawImage(mascot, sourceX, 0, MASCOT_FRAME, MASCOT_FRAME, sx, sy, w, h)
  c.restore()
  c.imageSmoothingEnabled = false
}

const MISSION_PHASES = new Set<Phase>(['question', 'answering', 'explain'])

function drawMission(c: CanvasRenderingContext2D, t: number) {
  const q = question.value
  if (!q?.scenario || !missionOn.value || !MISSION_PHASES.has(phase.value))
    return
  drawTarget(c, q.scenario.target, scene.target.state, MISSION_TARGET_X, GROUND, t, t - scene.target.since)
  for (let i = 0; i < q.options.length; i++) {
    if (i !== carried.value)
      drawItem(c, q.scenario.item, MISSION_ITEM_X[i]!, GROUND, i, t, blockState.value[i] === 'right')
  }
}

/** The item the robot carries, held over its head. */
function drawCarried(c: CanvasRenderingContext2D, t: number) {
  const item = question.value?.scenario?.item
  if (!item || carried.value < 0)
    return
  drawItem(c, item, scene.robotX + ROBOT_SIZE / 2, scene.robotY + ROBOT_SIZE - 72, carried.value, t, true)
}

function drawBoss(c: CanvasRenderingContext2D, t: number) {
  const boss = scene.boss
  if (!boss || boss.state === 'gone')
    return
  const age = t - boss.since
  let x = boss.x
  let y = boss.y + (boss.state === 'idle' ? Math.sin(t * 2.4) * 4 : 0)
  let variant: 'idle' | 'laugh' | 'flash' = 'idle'
  if (boss.state === 'hurt') {
    variant = Math.floor(age * 20) % 2 ? 'flash' : 'idle'
    x += Math.sin(age * 60) * 5
  }
  else if (boss.state === 'laugh') {
    variant = 'laugh'
    y -= Math.abs(Math.sin(age * 10)) * 10
  }
  c.fillStyle = 'rgba(0,0,0,.25)'
  c.beginPath()
  c.ellipse(x + BOSS_W / 2, GROUND + 2, BOSS_W * 0.45, 7, 0, 0, Math.PI * 2)
  c.fill()
  const g = c.createRadialGradient(x + BOSS_W / 2, y + BOSS_H / 2, 10, x + BOSS_W / 2, y + BOSS_H / 2, BOSS_W)
  g.addColorStop(0, 'rgba(186,104,200,.35)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = g
  c.fillRect(x - BOSS_W / 2, y - BOSS_H / 2, BOSS_W * 2, BOSS_H * 2)
  c.drawImage(bossSprite(variant), Math.round(x), Math.round(y))
  if (boss.state !== 'enter') {
    c.fillStyle = 'rgba(0,0,0,.55)'
    c.fillRect(x, y - 18, BOSS_W, 10)
    c.fillStyle = boss.hp > 0 ? '#ff5252' : '#9e9e9e'
    c.fillRect(x + 2, y - 16, (BOSS_W - 4) * boss.hp, 6)
  }
}

const BEAM_STROKES: [number, string][] = [[12, 'rgba(77,225,255,.25)'], [5, '#4de1ff'], [2, '#ffffff']]

function drawBeam(c: CanvasRenderingContext2D, t: number) {
  const beam = scene.beam
  if (!beam)
    return
  const age = t - beam.since
  const reach = beam.ok === false ? Math.min(0.55, age * 3) : Math.min(1, age * 3.2)
  const x1 = beam.x0 + (beam.x1 - beam.x0) * reach
  const y1 = beam.y0 + (beam.y1 - beam.y0) * reach
  const segments = 9
  const jitter = Array.from({ length: segments }, (_, i) => (i === segments - 1 ? 0 : (Math.random() - 0.5) * 18))
  for (const [width, color] of BEAM_STROKES) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(beam.x0, beam.y0)
    for (let i = 1; i <= segments; i++) {
      const p = i / segments
      c.lineTo(beam.x0 + (x1 - beam.x0) * p, beam.y0 + (y1 - beam.y0) * p + jitter[i - 1]!)
    }
    c.stroke()
  }
  if (beam.ok === false && Math.random() < 0.5)
    spawn({ x: x1, y: y1, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, max: 14, color: '#9e9e9e', size: 4, g: 0.1 })
}

function drawGap(c: CanvasRenderingContext2D, t: number) {
  const [water, ripple] = palette.value.gap
  c.fillStyle = water
  c.fillRect(GAP.from, GROUND, GAP.to - GAP.from, H - GROUND)
  c.fillStyle = ripple
  for (let x = GAP.from; x < GAP.to; x += 16)
    c.fillRect(x + ((t * 10) % 16), GROUND + 16, 8, 3)
  const plank = (GAP.to - GAP.from) / 5
  for (let i = 0; i < scene.bridge; i++) {
    c.fillStyle = i % 2 ? '#c47a2c' : '#d98b3a'
    c.fillRect(GAP.from + i * plank, GROUND, plank, 12)
    c.fillStyle = '#8d5524'
    c.fillRect(GAP.from + i * plank, GROUND + 12, plank, 3)
  }
  c.fillStyle = '#cfd8dc'
  c.fillRect(FLAG_X, GROUND - 140, 6, 140)
  c.fillStyle = '#f5c518'
  c.fillRect(FLAG_X - 3, GROUND - 146, 12, 8)
  c.fillStyle = '#e53935'
  const wave = Math.sin(t * 6) * 4
  c.beginPath()
  c.moveTo(FLAG_X + 6, GROUND - 136)
  c.quadraticCurveTo(FLAG_X + 28, GROUND - 130 + wave, FLAG_X + 50, GROUND - 120 + wave)
  c.lineTo(FLAG_X + 6, GROUND - 104)
  c.fill()
}

function drawParticles(c: CanvasRenderingContext2D) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]!
    p.x += p.vx
    p.y += p.vy
    p.vy += p.g
    p.vx *= 0.99
    p.life--
    if (p.life <= 0 || p.y > H + 20) {
      particles[i] = particles[particles.length - 1]!
      particles.pop()
      continue
    }
    c.globalAlpha = Math.min(1, (p.life / p.max) * 1.6)
    c.fillStyle = p.color
    c.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size)
  }
  c.globalAlpha = 1
}

function frame(time: number) {
  raf = requestAnimationFrame(frame)
  if (!ctx || !visible)
    return
  const dt = lastFrame ? time - lastFrame : 16
  lastFrame = time
  clock += Math.min(dt, 50) / 1000
  // Adaptive detail: sustained slow frames drop the particle and weather density.
  if (dt > 24)
    slowFrames++
  else if (slowFrames > 0)
    slowFrames--
  if (slowFrames > 45 && density > 0.3) {
    density = Math.max(0.3, density * 0.7)
    slowFrames = 0
  }

  const t = clock
  const c = ctx
  c.save()
  if (scene.shake > 0 && !reducedMotion) {
    c.translate((Math.random() - 0.5) * 12 * scene.shake, (Math.random() - 0.5) * 8 * scene.shake)
    scene.shake = Math.max(0, scene.shake - 0.04)
  }
  drawWorldBack(c, props.theme, t, scene.cam)
  if (scene.hasGap)
    drawGap(c, t)
  drawBoss(c, t)
  drawMission(c, t)
  drawRobot(c, t)
  drawCarried(c, t)
  drawBeam(c, t)
  drawParticles(c)
  drawWorldFront(c, props.theme, t, scene.cam, reducedMotion ? 0.3 : density)
  c.restore()
  if (scene.flash > 0) {
    c.fillStyle = `rgba(255,255,255,${scene.flash})`
    c.fillRect(0, 0, W, H)
    scene.flash = Math.max(0, scene.flash - 0.05)
  }
}

function start() {
  if (running)
    return
  running = true
  lastFrame = 0
  raf = requestAnimationFrame(frame)
}

function stop() {
  running = false
  cancelAnimationFrame(raf)
}

function onVisibility() {
  if (document.hidden)
    stop()
  else
    start()
}

onMounted(() => {
  reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  density = reducedMotion ? 0.3 : (navigator.hardwareConcurrency ?? 4) <= 2 ? 0.6 : 1
  ctx = canvas.value?.getContext('2d', { alpha: false }) ?? null
  if (ctx)
    ctx.imageSmoothingEnabled = false
  observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true
  })
  if (sceneEl.value)
    observer.observe(sceneEl.value)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('keydown', onKey)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  mascot = new Image()
  mascot.src = MASCOT_SRC
  preload()
  start()
  intro()
})

onBeforeUnmount(() => {
  unmounted = true
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (nativeFullscreen && document.fullscreenElement)
    document.exitFullscreen().catch(() => {})
  stop()
  observer?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('keydown', onKey)
  particles.length = 0
  spriteCache.clear()
})
</script>

<style scoped>
/* Full screen: the scene as large as fits at 16:9, on black; on narrow screens the question panel scrolls under it. */
.pstage--full {
  position: fixed;
  inset: 0;
  z-index: 2400;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  background: radial-gradient(circle at 50% 40%, #1b2440, #05070d);
  overflow-y: auto;
}
.pstage--full .pstage__scene {
  width: min(100vw, calc(100vh * 16 / 9));
  width: min(100vw, calc(100dvh * 16 / 9));
  border-radius: 0;
  flex: none;
}
.pstage--full.pstage--compact { justify-content: flex-start; }
.pstage--full .pstage__panel { width: min(100vw, 720px); margin: 10px auto; flex: none; }

.pstage__scene {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 18px;
  overflow: hidden;
  user-select: none;
  touch-action: manipulation;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.06) inset;
  contain: layout paint;
  background: #0b1530;
}
.pstage__canvas {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

/* ---- HUD ---- */
.pstage__hud {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  z-index: 3;
}
.pstage__track {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(4px);
}
.pstage__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.45);
  transition: transform 0.25s, background 0.25s;
}
.pstage__dot--mission, .pstage__dot--boss {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  color: #1d2333;
}
.pstage__dot--mission { background: #ffd54f; }
.pstage__dot--boss { background: #ce93d8; }
.pstage__dot--right { background: #2ee6a0; box-shadow: 0 0 6px #2ee6a0; }
.pstage__dot--wrong { background: #ff5c5c; }
.pstage__dot--current { transform: scale(1.45); background: #fff; box-shadow: 0 0 0 2px var(--accent); }
.pstage__xp, .pstage__combo {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  font-weight: 800;
  font-size: 0.85rem;
}
.pstage__xp { background: #fff; color: #222; }
.pstage__combo { background: linear-gradient(135deg, #ff9100, #ff3d00); color: #fff; box-shadow: 0 0 12px rgba(255, 110, 0, 0.7); }
.pstage__goal { background: rgba(0, 0, 0, 0.3); border-radius: 50%; }
.pstage__hud-btn { background: rgba(255, 255, 255, 0.92) !important; color: #222 !important; }

/* ---- answer blocks ---- */
.pblock {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 12px 10px 40px;
  color: #fff;
  font-weight: 800;
  font-size: clamp(0.62rem, 1.32vw, 0.98rem);
  line-height: 1.15;
  text-align: center;
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
  border: 0;
  border-radius: 12px;
  cursor: pointer;
  overflow: hidden;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 38%),
    var(--b-face);
  box-shadow:
    inset 0 3px 0 rgba(255, 255, 255, 0.45),
    inset 0 -8px 0 rgba(0, 0, 0, 0.22),
    0 7px 0 var(--b-side),
    0 14px 22px rgba(0, 0, 0, 0.35);
  animation: pblock-in 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both, pblock-bob 3.2s ease-in-out infinite;
  animation-delay: var(--d), calc(var(--d) + 0.55s);
  transition: margin-top 0.15s, filter 0.2s, opacity 0.3s, background 0.25s;
  will-change: translate, scale;
}
.pblock::after {
  /* A sheen that sweeps across now and then. */
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.35) 50%, transparent 65%);
  translate: -120% 0;
  animation: pblock-sheen 4.5s ease-in-out infinite;
  animation-delay: calc(var(--d) * 4 + 1s);
  pointer-events: none;
}
.pblock:hover:not(:disabled) { margin-top: -6px; filter: brightness(1.12) drop-shadow(0 0 10px var(--b-top)); }
.pblock:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
.pblock:disabled { cursor: default; }
.pblock__key {
  position: absolute;
  left: 8px;
  top: 8px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  font-size: 0.75rem;
  background: rgba(0, 0, 0, 0.28);
  box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.25);
}
.pblock--letter { padding: 0; }
.pblock--letter .pblock__key {
  position: static;
  width: auto;
  height: auto;
  background: none;
  box-shadow: none;
  font-size: clamp(1rem, 5vw, 1.6rem);
}
.pblock__text {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pblock__text :deep(p) { margin: 0; }
.pblock__img { max-height: 80%; max-width: 100%; border-radius: 6px; background: #fff; }
.pblock--hit { animation: pblock-hit 0.35s ease-out both; }
.pblock--right {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0) 40%), #22b573;
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.5), inset 0 -8px 0 rgba(0, 0, 0, 0.2), 0 7px 0 #0f6b42, 0 0 26px rgba(46, 230, 160, 0.85);
  animation: pblock-glow 1.2s ease-in-out infinite;
}
.pblock--wrong {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0) 40%), #e0413f;
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.35), inset 0 -8px 0 rgba(0, 0, 0, 0.25), 0 7px 0 #7b1d14, 0 14px 22px rgba(0, 0, 0, 0.35);
  animation: pblock-shake 0.45s ease-in-out both;
}
.pblock--wrong::before {
  /* A crack across the block. */
  content: '';
  position: absolute;
  inset: 0;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 74' preserveAspectRatio='none'%3E%3Cpath d='M92 0 L104 22 L88 34 L110 50 L98 74' fill='none' stroke='rgba(0,0,0,.45)' stroke-width='4'/%3E%3C/svg%3E") center / 100% 100% no-repeat;
  pointer-events: none;
}
.pblock--dim { opacity: 0.45; filter: saturate(0.5); }
.pblock-leave-active { animation: none !important; transition: opacity 0.3s, scale 0.3s; }
.pblock-leave-to { opacity: 0; scale: 0.6; }

/* ---- mission items: a tag over each item drawn on the canvas ---- */
.pstage__items { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.pitem {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
}
.pitem:disabled { cursor: default; }
.pitem:focus-visible { outline: 3px solid #fff; outline-offset: 2px; border-radius: 12px; }
.pitem__tag {
  display: flex;
  align-items: center;
  gap: 5px;
  max-width: 112%;
  padding: 4px 9px;
  border-radius: 10px;
  background: #fff;
  color: #1d2333;
  font-weight: 800;
  font-size: clamp(0.6rem, 1.15vw, 0.86rem);
  line-height: 1.15;
  text-align: left;
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.2), 0 8px 16px rgba(0, 0, 0, 0.25);
  border-bottom: 4px solid var(--c);
  animation: pblock-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  animation-delay: var(--d);
  transition: translate 0.15s, background 0.2s, color 0.2s, opacity 0.2s;
}
.pitem__tag b {
  flex: none;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: var(--c);
  color: #fff;
  font-size: 0.72rem;
}
.pitem__tag > span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pitem__tag :deep(p) { margin: 0; }
.pitem:hover:not(:disabled) .pitem__tag { translate: 0 -5px; }
.pitem--right .pitem__tag { background: #22b573; color: #fff; box-shadow: 0 0 22px rgba(46, 230, 160, 0.9); }
.pitem--wrong .pitem__tag { background: #e0413f; color: #fff; animation: pblock-shake 0.45s ease-in-out both; }
.pitem--taken .pitem__tag { opacity: 0.35; }
.pitem--dim { opacity: 0.55; }

.pmission { margin-bottom: 6px; }
.pcard--top:has(.pmission) { max-height: 36%; }
.pmission__kicker {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #ffd54f;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.pmission__text { font-size: clamp(0.95rem, 1.6vw, 1.2rem); font-weight: 800; line-height: 1.3; }
.pmission__hint { font-size: 0.78rem; opacity: 0.75; margin-top: 2px; }
.pmission__question { opacity: 0.8; font-size: 0.85em; border-top: 1px solid rgba(255, 255, 255, 0.15); padding-top: 4px; }
.pmission__question :deep(.text-subtitle-1) { font-size: 0.85rem !important; }

/* ---- cards ---- */
.pcard {
  position: absolute;
  z-index: 2;
  color: #fff;
  border-radius: 18px;
  padding: 12px 18px;
  background: color-mix(in srgb, var(--card) 86%, transparent);
  backdrop-filter: blur(8px);
  border: 2px solid color-mix(in srgb, var(--accent) 70%, transparent);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.12);
}
.pcard--top {
  top: 12%;
  left: 50%;
  translate: -50% 0;
  width: min(820px, 90%);
  max-height: 28%;
  overflow-y: auto;
}
.pcard--boss {
  top: 50%;
  left: 3%;
  translate: 0 -50%;
  width: 62%;
  max-height: 84%;
  overflow-y: auto;
  border-color: transparent;
  background:
    linear-gradient(var(--card), var(--card)) padding-box,
    conic-gradient(from var(--spin, 0deg), #ffd54f, #ff4081, #7c4dff, #00e5ff, #ffd54f) border-box;
  animation: pcard-spin 4s linear infinite;
}
.pcard--explain {
  top: 9%;
  left: 50%;
  translate: -50% 0;
  width: min(760px, 92%);
  max-height: 34%;
  overflow-y: auto;
  padding: 8px 14px;
}
.pcard-enter-active { transition: opacity 0.35s, transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1); }
.pcard-enter-from { opacity: 0; transform: translateY(-28px) scale(0.94); }
.pcard-leave-active { transition: opacity 0.2s; }
.pcard-leave-to { opacity: 0; }
.pcard-boss-enter-active { transition: opacity 0.35s, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); }
.pcard-boss-enter-from { opacity: 0; transform: translateX(-40px) rotate(-2deg); }
.pcard-boss-leave-active { transition: opacity 0.2s; }
.pcard-boss-leave-to { opacity: 0; }

/* ---- feedback ---- */
.pstage__word {
  position: absolute;
  top: 30%;
  left: 50%;
  translate: -50% 0;
  z-index: 4;
  text-align: center;
  pointer-events: none;
}
.pstage__word-main {
  font-size: clamp(1.6rem, 5vw, 3rem);
  font-weight: 900;
  letter-spacing: 0.02em;
  color: #fff;
  -webkit-text-stroke: 2px rgba(0, 0, 0, 0.35);
  text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3), 0 0 24px rgba(255, 255, 255, 0.4);
}
.pstage__word--right .pstage__word-main { color: #ffe066; }
.pstage__word--wrong .pstage__word-main { color: #ffb4a8; }
.pstage__word--boss .pstage__word-main { color: #ff80ab; letter-spacing: 0.12em; }
.pstage__word-sub { font-weight: 800; color: #fff; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5); }
.pstage__word { width: max-content; max-width: 90%; }
.pstage--compact .pstage__word { top: 22%; }
.pstage--compact .pstage__word-main { font-size: 1.35rem; white-space: nowrap; -webkit-text-stroke-width: 1px; }
.pstage--compact .pstage__word-sub { font-size: 0.72rem; }
.pstage-word-enter-active { animation: pstage-word-in 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.pstage-word-leave-active { transition: opacity 0.3s; }
.pstage-word-leave-to { opacity: 0; }

.pstage__banner {
  position: absolute;
  top: 46%;
  left: 0;
  right: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 0;
  color: #fff;
  font-weight: 900;
  font-size: 1.4rem;
  letter-spacing: 0.15em;
  background: linear-gradient(90deg, transparent, rgba(255, 110, 0, 0.85) 20%, rgba(255, 61, 0, 0.9) 80%, transparent);
  pointer-events: none;
}
.pstage-banner-enter-active { animation: pstage-banner 0.4s ease-out both; }
.pstage-banner-leave-active { transition: opacity 0.3s; }
.pstage-banner-leave-to { opacity: 0; }

.pstage__intro {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  text-align: center;
  background: radial-gradient(circle, rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.1));
  pointer-events: none;
}
.pstage__intro-kicker { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.85; }
.pstage__intro-title { font-size: clamp(1.6rem, 4.5vw, 2.8rem); font-weight: 900; text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); animation: pstage-word-in 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.pstage__intro-sub { font-weight: 700; opacity: 0.9; }

.pstage__celebrate {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #fff;
  text-align: center;
  background: radial-gradient(circle, rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.15));
  pointer-events: none;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
}
.pstage__celebrate-title { font-size: clamp(1.5rem, 4vw, 2.4rem); font-weight: 900; }

.pstage__panel {
  margin-top: 10px;
  padding: 12px;
  border-radius: 16px;
  color: #fff;
  background: var(--card);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.2);
}
.pstage__zoomed { width: 100%; display: block; }

.pstage-pop-enter-active { animation: pstage-word-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.pstage-pop-leave-active { transition: opacity 0.25s; }
.pstage-pop-leave-to { opacity: 0; }
.pstage-fade-leave-active { transition: opacity 0.4s; }
.pstage-fade-leave-to { opacity: 0; }

@property --spin {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}
@keyframes pcard-spin { to { --spin: 360deg; } }
@keyframes pblock-in {
  from { scale: 0.2; opacity: 0; }
  to { scale: 1; opacity: 1; }
}
@keyframes pblock-bob {
  0%, 100% { translate: 0 0; }
  50% { translate: 0 -4px; }
}
@keyframes pblock-sheen {
  0%, 70% { translate: -120% 0; }
  100% { translate: 120% 0; }
}
@keyframes pblock-hit {
  0% { translate: 0 0; scale: 1; }
  40% { translate: 0 -14px; scale: 1.06 0.94; }
  100% { translate: 0 0; scale: 1; }
}
@keyframes pblock-glow {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.18); }
}
@keyframes pblock-shake {
  0%, 100% { translate: 0 0; }
  20% { translate: -8px 0; }
  40% { translate: 7px 0; }
  60% { translate: -5px 0; }
  80% { translate: 3px 0; }
}
@keyframes pstage-word-in {
  from { opacity: 0; scale: 0.4; }
  to { opacity: 1; scale: 1; }
}
@keyframes pstage-banner {
  from { opacity: 0; translate: -40% 0; }
  to { opacity: 1; translate: 0 0; }
}

@media (prefers-reduced-motion: reduce) {
  .pblock, .pblock::after, .pcard--boss { animation: none; }
  .pblock--right, .pblock--wrong, .pblock--hit { animation: none; }
}
</style>
