<template>
  <div
    class="practice-stage"
    :class="{ 'practice-stage--compact': compact }"
  >
    <div
      class="practice-stage__scene"
      :style="{ '--card': world.card, '--accent': world.accent }"
    >
      <canvas
        ref="canvas"
        :width="W"
        :height="H"
        class="practice-stage__canvas"
        aria-hidden="true"
        @pointerdown="onCanvasPointer"
      />

      <!-- HUD -->
      <div class="practice-stage__hud">
        <div class="d-flex align-center ga-1 flex-wrap">
          <span
            v-for="(state, index) in progress"
            :key="index"
            class="practice-stage__dot"
            :class="[`practice-stage__dot--${state}`, { 'practice-stage__dot--current': index === questionIndex }]"
          />
        </div>
        <div class="d-flex align-center ga-2">
          <v-chip
            v-if="combo >= 2"
            color="deep-orange"
            variant="flat"
            size="small"
            class="font-weight-bold practice-stage__combo"
          >
            <v-icon
              start
              size="small"
            >
              md:local_fire_department
            </v-icon>
            x{{ combo }}
          </v-chip>
          <v-chip
            color="white"
            variant="flat"
            size="small"
            class="font-weight-bold"
          >
            <v-icon
              start
              size="small"
              color="amber-darken-2"
            >
              md:bolt
            </v-icon>
            {{ roundXp }} XP
          </v-chip>
          <v-tooltip
            location="bottom"
            :text="goalLabel"
          >
            <template #activator="{ props: tip }">
              <v-progress-circular
                v-bind="tip"
                :model-value="goalPercent"
                :color="today.goalMet ? 'green-accent-3' : 'amber'"
                bg-color="rgba(255,255,255,.35)"
                size="30"
                width="4"
                class="practice-stage__goal"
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
            :icon="soundOn ? 'md:volume_up' : 'md:volume_off'"
            :aria-label="soundOn ? 'Mute sound' : 'Turn sound on'"
            size="x-small"
            color="white"
            variant="flat"
            @click="emit('toggle-sound')"
          />
          <v-btn
            icon="md:close"
            aria-label="Leave the round"
            size="x-small"
            color="white"
            variant="flat"
            @click="emit('quit')"
          />
        </div>
      </div>

      <!-- Answer labels sit on the canvas blocks (wide screens, ordinary questions). -->
      <template v-if="!compact && question && !question.isBoss && showChoices">
        <button
          v-for="(option, index) in question.options"
          :key="option.number"
          type="button"
          class="practice-stage__block-label"
          :class="`practice-stage__block-label--${blockState[index] ?? 'idle'}`"
          :style="blockLabelStyle(index)"
          :disabled="busy"
          :aria-label="`Answer ${LETTERS[index]}`"
          @click="answer(index)"
        >
          <span
            class="practice-stage__block-text"
            v-html="option.text"
          />
        </button>
      </template>

      <!-- XP that floats up from a right answer. -->
      <div
        v-for="float in floats"
        :key="float.id"
        class="practice-stage__float"
        :style="{ left: `${(float.x / W) * 100}%`, top: `${(float.y / H) * 100}%` }"
      >
        +{{ float.xp }} XP
      </div>

      <!-- Celebrations: the daily goal, a new level. -->
      <transition name="practice-pop">
        <div
          v-if="celebration"
          class="practice-stage__celebrate"
        >
          <div class="practice-stage__confetti">
            <span
              v-for="n in 24"
              :key="n"
              :style="{ left: `${(n * 37) % 100}%`, animationDelay: `${(n % 6) * 0.12}s`, background: CONFETTI[n % CONFETTI.length] }"
            />
          </div>
          <v-icon
            :icon="celebration.icon"
            size="56"
            :color="celebration.color"
          />
          <div class="text-h5 font-weight-black">
            {{ celebration.title }}
          </div>
          <div class="text-body-1">
            {{ celebration.text }}
          </div>
        </div>
      </transition>

      <!-- Wide screens: question and explanation float over the scene. -->
      <template v-if="!compact">
        <div
          v-if="question && phase === 'question' && !question.isBoss"
          ref="questionCard"
          class="practice-stage__card practice-stage__card--top"
        >
          <practice-question-text :question="question" />
        </div>
        <div
          v-if="question && phase === 'question' && question.isBoss"
          ref="bossCard"
          class="practice-stage__card practice-stage__card--boss"
        >
          <practice-question-text
            :question="question"
            @zoom="zoomSrc = $event"
          />
          <practice-choice-grid
            :options="question.options"
            :states="blockState"
            :disabled="busy"
            @pick="answer"
          />
        </div>
        <div
          v-if="phase === 'explain' && result"
          ref="explainCard"
          class="practice-stage__card practice-stage__card--explain"
        >
          <practice-explanation
            :result="result"
            :question="question!"
            @next="next"
            @zoom="zoomSrc = $event"
          />
        </div>
      </template>
    </div>

    <!-- Narrow screens: question, answers and explanation sit under the scene. -->
    <div
      v-if="compact && question"
      ref="compactPanel"
      class="practice-stage__panel"
      :style="{ '--card': world.card }"
    >
      <template v-if="phase === 'explain' && result">
        <practice-explanation
          :result="result"
          :question="question"
          @next="next"
          @zoom="zoomSrc = $event"
        />
      </template>
      <template v-else>
        <practice-question-text
          :question="question"
          @zoom="zoomSrc = $event"
        />
        <practice-choice-grid
          :options="question.options"
          :states="blockState"
          :disabled="busy || phase !== 'question'"
          @pick="answer"
        />
      </template>
    </div>

    <v-dialog
      :model-value="!!zoomSrc"
      max-width="720"
      @update:model-value="zoomSrc = ''"
    >
      <v-card class="pa-2">
        <img
          :src="zoomSrc"
          alt="Image, zoomed"
          class="practice-stage__zoomed"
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
import { useDisplay } from 'vuetify'

// One round of the practice game: a robot runs through a themed world and answers by jumping into answer blocks.
// Answers go to the server one by one; nothing here decides what is right or how much XP it is worth.

type BlockState = 'idle' | 'right' | 'wrong'
type Phase = 'question' | 'answering' | 'explain' | 'between' | 'finale' | 'done'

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
const CONFETTI = ['#ffca28', '#ef5350', '#42a5f5', '#66bb6a', '#ab47bc', '#ff7043']
const W = 960
const H = 540
const PX = 5
const GROUND = 440
const BLOCK_W = 200
const BLOCK_H = 74
const BLOCK_Y = 236
const BLOCK_GAP = 16
const GAP = { from: 700, to: 800 }
const FLAG_X = 880
const START_X = 30

const ROBOT = [
  '...a....a...',
  '...a....a...',
  '..YYYYYYYY..',
  '.YYDDDDDDYY.',
  '.YDDCDDCDDY.',
  '.YDDCDDCDDY.',
  '.YDDDCCDDDY.',
  '..YYYYYYYY..',
  'O..YYYYYY..O',
  '.OOYYYYYYOO.',
  '...Y....Y...',
  '..YY....YY..',
]
const HAPPY_EYES = ['.YDDDDDDDDY.', '.YDCDDDDCDY.', '.YDDCCCCDDY.']
const ROBOT_SIZE = ROBOT.length * PX

const { smAndDown } = useDisplay()
const compact = computed(() => smAndDown.value)
const renderMath = useMathJaxRender()
const api = usePractice()

const canvas = ref<HTMLCanvasElement | null>(null)
const questionCard = ref<HTMLElement | null>(null)
const bossCard = ref<HTMLElement | null>(null)
const explainCard = ref<HTMLElement | null>(null)
const compactPanel = ref<HTMLElement | null>(null)
const zoomSrc = ref('')
const offline = ref(false)

const world = computed(() => worldFor(props.theme))
const questionIndex = ref(0)
const question = computed(() => props.round.questions[questionIndex.value])
const phase = ref<Phase>('question')
const busy = ref(false)
const result = ref<PracticeAnswerResultDTO | null>(null)
const blockState = ref<BlockState[]>([])
const progress = ref<('todo' | 'right' | 'wrong')[]>(props.round.questions.map(() => 'todo'))
const combo = ref(0)
const roundXp = ref(0)
const today = ref<PracticeTodayDTO>({ ...props.today })
const floats = ref<{ id: number, x: number, y: number, xp: number }[]>([])
const celebration = ref<{ icon: string, color: string, title: string, text: string } | null>(null)
const showChoices = computed(() => phase.value === 'question' || phase.value === 'answering' || phase.value === 'explain')
const isLast = computed(() => questionIndex.value === props.round.questions.length - 1)
const goalPercent = computed(() => Math.min(100, Math.round((today.value.seconds / Math.max(1, today.value.goalSeconds)) * 100)))
const goalLabel = computed(() => today.value.goalMet
  ? 'Today\'s goal done!'
  : `Today: ${Math.floor(today.value.seconds / 60)} of ${Math.round(today.value.goalSeconds / 60)} minutes`)

let shownAt = 0
let raf = 0
let started = 0
let floatId = 0

const scene = reactive({
  robotX: START_X,
  robotY: GROUND - ROBOT_SIZE,
  facing: 1,
  step: 0,
  happy: 0,
  bump: [0, 0, 0, 0],
  hasGap: false,
  bridge: 0,
  coins: [] as { x: number, y: number, life: number }[],
  shake: 0,
})

const count = computed(() => question.value?.options.length ?? 4)

/** Left edge of block `index` when `n` blocks are shown, centred on the scene. */
function blockX(index: number, n = count.value) {
  return (W - (n * BLOCK_W + (n - 1) * BLOCK_GAP)) / 2 + index * (BLOCK_W + BLOCK_GAP)
}

function blockLabelStyle(index: number) {
  const bump = scene.bump[index] || 0
  return {
    left: `${(blockX(index) / W) * 100}%`,
    top: `${((BLOCK_Y - bump * 10) / H) * 100}%`,
    width: `${(BLOCK_W / W) * 100}%`,
    height: `${(BLOCK_H / H) * 100}%`,
  }
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

function tween(ms: number, step: (t: number) => void) {
  return new Promise<void>((resolve) => {
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      step(t)
      if (t < 1)
        requestAnimationFrame(tick)
      else
        resolve()
    }
    requestAnimationFrame(tick)
  })
}

async function walkTo(x: number) {
  const from = scene.robotX
  scene.facing = x >= from ? 1 : -1
  await tween(Math.max(150, Math.abs(x - from) * 2.2), (t) => {
    scene.robotX = from + (x - from) * t
    scene.step = Math.floor(t * 10) % 2
  })
  scene.step = 0
}

async function jump(height: number, onTop?: () => void) {
  const ground = GROUND - ROBOT_SIZE
  await tween(200, (t) => {
    scene.robotY = ground - height * Math.sin((t * Math.PI) / 2)
  })
  onTop?.()
  await tween(200, (t) => {
    scene.robotY = ground - height * Math.cos((t * Math.PI) / 2)
  })
}

function preload() {
  for (const q of props.round.questions) {
    for (const src of [q.image, ...q.options.map(o => o.image)]) {
      if (src)
        new Image().src = src
    }
  }
}

function showQuestion() {
  result.value = null
  blockState.value = (question.value?.options ?? []).map(() => 'idle')
  phase.value = 'question'
  shownAt = performance.now()
  if (question.value?.isBoss)
    props.audio?.play('boss')
  typeset()
}

function typeset() {
  nextTick(() => {
    for (const el of [questionCard.value, bossCard.value, explainCard.value, compactPanel.value]) {
      if (el)
        renderMath(el)
    }
  })
}

function celebrate(next: { icon: string, color: string, title: string, text: string }, ms = 2600) {
  celebration.value = next
  setTimeout(() => {
    if (celebration.value === next)
      celebration.value = null
  }, ms)
}

async function answer(index: number) {
  const q = question.value
  if (!q || phase.value !== 'question' || busy.value || !q.options[index])
    return
  busy.value = true
  phase.value = 'answering'
  const seconds = Math.max(1, Math.round((performance.now() - shownAt) / 1000))
  // Send now, animate meanwhile: the jump hides the round trip.
  const sending = api.answer(props.round.roundId, { questionId: q.id, choice: q.options[index]!.number, seconds })

  const x = blockX(index) + BLOCK_W / 2 - ROBOT_SIZE / 2
  await walkTo(x)
  props.audio?.play('jump')
  let response: Awaited<typeof sending> | null = null
  await jump(GROUND - ROBOT_SIZE - (BLOCK_Y + BLOCK_H), () => {
    scene.bump[index] = 1
  })
  response = await sending

  if (!response.succeeded || !response.data) {
    // Already answered (a double tap) is not an error worth showing; anything else, let them try again.
    if (response.errors?.some(e => /already/i.test(e.message ?? ''))) {
      await next()
    }
    else {
      offline.value = true
      phase.value = 'question'
    }
    busy.value = false
    return
  }

  const r = response.data
  result.value = r
  today.value = r.today
  combo.value = r.combo
  roundXp.value += r.xp + r.bonusXp
  const rightIndex = q.options.findIndex(o => o.number === r.correctChoice)
  emit('answered', r)

  if (r.isCorrect) {
    blockState.value[index] = 'right'
    progress.value[questionIndex.value] = 'right'
    scene.happy = 1
    scene.coins.push({ x: blockX(index) + BLOCK_W / 2, y: BLOCK_Y, life: 1 })
    floats.value.push({ id: ++floatId, x: blockX(index) + BLOCK_W / 2 - 40, y: BLOCK_Y - 50, xp: r.xp })
    props.audio?.play('coin')
  }
  else {
    blockState.value[index] = 'wrong'
    progress.value[questionIndex.value] = 'wrong'
    scene.shake = 1
    props.audio?.play('wrong')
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
    }, 3200)
  }
  else if (r.leveledUp) {
    props.audio?.play('complete')
    celebrate({ icon: 'md:military_tech', color: 'amber', title: `Level ${r.level}!`, text: 'Keep going' })
  }

  // A wrong answer stops to explain; a right one keeps the pace.
  if (!r.isCorrect) {
    phase.value = 'explain'
    busy.value = false
    typeset()
    return
  }

  await wait(q.isBoss ? 1100 : 750)
  await next()
  busy.value = false
}

async function next() {
  if (phase.value === 'between' || phase.value === 'finale' || phase.value === 'done')
    return
  if (isLast.value) {
    await finale()
    return
  }
  phase.value = 'between'
  scene.happy = 0
  await walkTo(START_X)
  questionIndex.value++
  showQuestion()
}

async function finale() {
  phase.value = 'finale'
  busy.value = true
  await walkTo(START_X)
  scene.hasGap = true
  for (let plank = 1; plank <= 5; plank++) {
    scene.bridge = plank
    props.audio?.play('plank')
    await wait(120)
  }
  await walkTo(FLAG_X - ROBOT_SIZE)
  scene.happy = 1
  props.audio?.play('complete')
  await wait(500)
  phase.value = 'done'
  busy.value = false
  emit('finished')
}

function onCanvasPointer(event: PointerEvent) {
  if (!canvas.value || question.value?.isBoss || compact.value)
    return
  const rect = canvas.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * W
  const y = ((event.clientY - rect.top) / rect.height) * H
  const hit = (question.value?.options ?? []).findIndex((_, i) => x >= blockX(i) && x <= blockX(i) + BLOCK_W && y >= BLOCK_Y - 10 && y <= BLOCK_Y + BLOCK_H + 10)
  if (hit >= 0)
    answer(hit)
}

function onKey(event: KeyboardEvent) {
  if (['1', '2', '3', '4'].includes(event.key))
    answer(Number(event.key) - 1)
  else if ((event.key === 'Enter' || event.key === ' ') && phase.value === 'explain') {
    event.preventDefault()
    next()
  }
}

// ---- drawing ----

function drawRobot(ctx: CanvasRenderingContext2D) {
  const colors: Record<string, string> = { a: '#9aa3ad', Y: world.value.robot, D: '#1b2440', C: '#4de1ff', O: '#d99a00' }
  let rows = scene.happy > 0 ? [...ROBOT.slice(0, 4), ...HAPPY_EYES, ...ROBOT.slice(7)] : ROBOT
  if (scene.step)
    rows = rows.map((row, i) => (i >= 10 ? row.split('').reverse().join('') : row))
  const shake = scene.shake > 0 ? Math.sin(scene.shake * 40) * 4 * scene.shake : 0
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const color = colors[row[scene.facing < 0 ? row.length - 1 - c : c]!]
      if (color) {
        ctx.fillStyle = color
        ctx.fillRect(Math.round(scene.robotX + shake + c * PX), Math.round(scene.robotY + r * PX), PX, PX)
      }
    }
  })
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,.18)'
  const lift = (GROUND - ROBOT_SIZE - scene.robotY) / 80
  ctx.fillRect(scene.robotX + 6 + lift * 6, GROUND - 3, ROBOT_SIZE - 12 - lift * 12, 4)
}

function drawBlock(ctx: CanvasRenderingContext2D, index: number) {
  const state = blockState.value[index] || 'idle'
  const bump = scene.bump[index] || 0
  const x = blockX(index)
  const y = BLOCK_Y - bump * 10
  const [face, edge, shadow] = state === 'right'
    ? ['#2e9e5b', '#7be0a5', '#1b5e20']
    : state === 'wrong' ? ['#c0392b', '#f1948a', '#7b1d14'] : world.value.block
  ctx.fillStyle = shadow
  ctx.fillRect(x + 5, y + 5, BLOCK_W, BLOCK_H)
  ctx.fillStyle = face
  ctx.fillRect(x, y, BLOCK_W, BLOCK_H)
  ctx.fillStyle = edge
  ctx.fillRect(x, y, BLOCK_W, 5)
  ctx.fillRect(x, y, 5, BLOCK_H)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Answers shown elsewhere (a boss card, or under the scene on a phone): the block carries just its letter.
  if (question.value?.isBoss || compact.value) {
    ctx.font = 'bold 28px system-ui, sans-serif'
    ctx.fillText(LETTERS[index]!, x + BLOCK_W / 2, y + BLOCK_H / 2 + 2)
    return
  }
  // Letter tab; the answer text itself is a page element over the block, so it wraps and typesets.
  ctx.fillStyle = 'rgba(0,0,0,.25)'
  ctx.fillRect(x + 8, y + 8, 20, 18)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 13px system-ui, sans-serif'
  ctx.fillText(LETTERS[index]!, x + 18, y + 18)
}

function draw(now: number) {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx)
    return
  ctx.imageSmoothingEnabled = false
  const t = (now - started) / 1000
  const w = world.value

  w.background(ctx, t, W, H, GROUND)
  if (scene.hasGap) {
    w.ground(ctx, 0, GAP.from, GROUND, H)
    w.ground(ctx, GAP.to, W, GROUND, H)
    ctx.fillStyle = w.gap[0]
    ctx.fillRect(GAP.from, GROUND + 18, GAP.to - GAP.from, H - GROUND)
    ctx.fillStyle = w.gap[1]
    for (let x = GAP.from; x < GAP.to; x += 16)
      ctx.fillRect(x + ((t * 8) % 16), GROUND + 18, 8, 3)
    const plank = (GAP.to - GAP.from) / 5
    for (let i = 0; i < scene.bridge; i++) {
      ctx.fillStyle = i % 2 ? '#c47a2c' : '#d98b3a'
      ctx.fillRect(GAP.from + i * plank, GROUND, plank, 12)
    }
    ctx.fillStyle = '#cfd8dc'
    ctx.fillRect(FLAG_X, GROUND - 130, 6, 130)
    ctx.fillStyle = '#f5c518'
    ctx.fillRect(FLAG_X - 3, GROUND - 136, 12, 8)
    ctx.fillStyle = '#e53935'
    const wave = Math.sin(t * 6) * 3
    ctx.beginPath()
    ctx.moveTo(FLAG_X + 6, GROUND - 126)
    ctx.lineTo(FLAG_X + 46, GROUND - 112 + wave)
    ctx.lineTo(FLAG_X + 6, GROUND - 98)
    ctx.fill()
  }
  else {
    w.ground(ctx, 0, W, GROUND, H)
  }

  if (showChoices.value) {
    for (let i = 0; i < count.value; i++) {
      scene.bump[i] = Math.max(0, (scene.bump[i] || 0) - 0.08)
      drawBlock(ctx, i)
    }
  }

  scene.coins = scene.coins.filter(c => c.life > 0)
  for (const coin of scene.coins) {
    coin.y -= 2.5
    coin.life -= 0.02
    ctx.globalAlpha = Math.max(0, coin.life)
    ctx.fillStyle = '#ffca28'
    ctx.fillRect(coin.x - 10, coin.y - 10, 20, 20)
    ctx.fillStyle = '#ff8f00'
    ctx.fillRect(coin.x - 3, coin.y - 6, 6, 12)
    ctx.globalAlpha = 1
  }

  scene.shake = Math.max(0, scene.shake - 0.03)
  drawRobot(ctx)
  raf = requestAnimationFrame(draw)
}

watch(floats, (list) => {
  if (list.length)
    setTimeout(() => floats.value.shift(), 1100)
}, { deep: true })

onMounted(() => {
  started = performance.now()
  preload()
  showQuestion()
  window.addEventListener('keydown', onKey)
  raf = requestAnimationFrame(draw)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
.practice-stage__scene {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 16px;
  overflow: hidden;
  user-select: none;
  touch-action: manipulation;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
}
.practice-stage__canvas {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  cursor: pointer;
}
.practice-stage__hud {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.practice-stage__dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.55);
  border: 2px solid rgba(0, 0, 0, 0.15);
  transition: transform 0.2s;
}
.practice-stage__dot--right { background: #2ecc71; }
.practice-stage__dot--wrong { background: #e74c3c; }
.practice-stage__dot--current { transform: scale(1.35); border-color: #fff; }
.practice-stage__goal { background: rgba(0, 0, 0, 0.25); border-radius: 50%; }
.practice-stage__combo { animation: practice-pulse 0.6s ease-in-out infinite alternate; }

.practice-stage__card {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  background: var(--card);
  color: #fff;
  border: 2px solid var(--accent);
  border-radius: 14px;
  padding: 10px 16px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}
.practice-stage__card--top {
  top: 13%;
  width: min(820px, 90%);
  max-height: 27%;
  overflow-y: auto;
}
.practice-stage__card--boss {
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(620px, 92%);
  max-height: 86%;
  overflow-y: auto;
}

/* Above the blocks, so the right answer's green block stays in sight. */
.practice-stage__card--explain {
  top: 9%;
  width: min(760px, 92%);
  max-height: 34%;
  overflow-y: auto;
  padding: 8px 14px;
}

.practice-stage__block-label {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px 4px 32px;
  color: #fff;
  font-weight: 700;
  font-size: clamp(0.62rem, 1.35vw, 0.95rem);
  line-height: 1.15;
  text-align: center;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  background: transparent;
  border: none;
  cursor: pointer;
  overflow: hidden;
  border-radius: 4px;
}
.practice-stage__block-label:focus-visible { outline: 3px solid #fff; }
.practice-stage__block-label:hover:not(:disabled) { background: rgba(255, 255, 255, 0.12); }
.practice-stage__block-text :deep(p) { margin: 0; }
.practice-stage__block-text :deep(img) { max-height: 48px; }

.practice-stage__float {
  position: absolute;
  font-weight: 900;
  font-size: 1.3rem;
  color: #ffe082;
  text-shadow: 0 2px 0 #b26a00, 0 0 10px rgba(0, 0, 0, 0.4);
  pointer-events: none;
  animation: practice-float 1.1s ease-out forwards;
}

.practice-stage__celebrate {
  position: absolute;
  inset: 0;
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
.practice-stage__confetti span {
  position: absolute;
  top: -10px;
  width: 8px;
  height: 14px;
  border-radius: 2px;
  animation: practice-confetti 1.8s ease-in forwards;
}

.practice-stage__panel {
  margin-top: 10px;
  background: var(--card);
  color: #fff;
  border-radius: 14px;
  padding: 12px;
}
.practice-stage__zoomed { width: 100%; display: block; }

.practice-pop-enter-active, .practice-pop-leave-active { transition: opacity 0.3s, transform 0.3s; }
.practice-pop-enter-from, .practice-pop-leave-to { opacity: 0; transform: scale(0.9); }

@keyframes practice-float {
  from { opacity: 1; transform: translateY(0); }
  to { opacity: 0; transform: translateY(-60px); }
}
@keyframes practice-pulse {
  from { transform: scale(1); }
  to { transform: scale(1.1); }
}
@keyframes practice-confetti {
  to { transform: translateY(560px) rotate(540deg); opacity: 0.4; }
}
</style>
