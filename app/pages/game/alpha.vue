<template>
  <v-container class="py-6 alpha-page">
    <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
      <div>
        <h1 class="text-h5 font-weight-bold">
          Alpha Challenge
        </h1>
        <div class="text-body-2 text-medium-emphasis">
          Tap the right answer block. Every right answer moves the robot forward.
        </div>
      </div>
      <div class="d-flex ga-2">
        <v-chip
          v-for="(lvl, index) in LEVELS"
          :key="lvl.title"
          :color="index === levelIndex ? 'primary' : undefined"
          :variant="index === levelIndex ? 'flat' : 'outlined'"
          :disabled="index > unlocked || busy"
          size="small"
          @click="startLevel(index)"
        >
          {{ index + 1 }}. {{ lvl.title }}
          <v-icon
            v-if="best[index]"
            end
            size="small"
          >
            md:star
          </v-icon>
        </v-chip>
      </div>
    </div>

    <div
      ref="stage"
      class="stage"
    >
      <canvas
        ref="canvas"
        :width="W"
        :height="H"
        class="scene"
        @pointerdown="onPointer"
      />

      <!-- HUD -->
      <div class="hud d-flex justify-space-between align-center">
        <div class="d-flex align-center ga-2">
          <v-chip
            color="white"
            variant="flat"
            size="small"
            class="font-weight-bold"
          >
            <v-icon
              v-for="n in MAX_LIVES"
              :key="n"
              :color="n <= lives ? 'red' : 'grey-lighten-1'"
              size="small"
            >
              md:favorite
            </v-icon>
          </v-chip>
          <v-btn
            :icon="soundOn ? 'md:volume_up' : 'md:volume_off'"
            :aria-label="soundOn ? 'Mute sound' : 'Turn sound on'"
            size="x-small"
            color="white"
            variant="flat"
            @click="toggleSound"
          />
        </div>
        <v-chip
          color="white"
          variant="flat"
          size="small"
          class="font-weight-bold"
        >
          <v-icon
            color="amber-darken-2"
            start
            size="small"
          >
            md:paid
          </v-icon>
          {{ score }} / {{ goal }}
        </v-chip>
      </div>

      <!-- Question -->
      <v-card
        v-if="phase === 'feedback' || (phase === 'question' && !complex)"
        ref="questionCard"
        class="question-card text-center px-4 py-2"
        color="#0f1b3d"
        theme="dark"
        elevation="6"
      >
        <div class="text-subtitle-1 font-weight-bold">
          {{ complex ? 'Boss question' : question?.text }}
        </div>
        <div
          v-if="feedback"
          class="text-body-2"
          :class="feedback.correct ? 'text-green-lighten-2' : 'text-red-lighten-2'"
        >
          {{ feedback.message }}
        </div>
      </v-card>

      <!-- Boss question: anything with an image, a formula or long answers. Rendered as page content, not on the
           canvas, so images, MathJax formulas and text scaling all work. -->
      <v-card
        v-if="phase === 'question' && complex"
        ref="bossCard"
        class="boss-card pa-3"
        color="#0f1b3d"
        theme="dark"
        elevation="10"
      >
        <div class="d-flex align-center ga-2 mb-2">
          <v-chip
            color="amber"
            variant="flat"
            size="x-small"
            class="font-weight-bold"
          >
            Boss question · ×2 points
          </v-chip>
        </div>
        <div class="text-subtitle-1 font-weight-bold mb-2">
          {{ question?.text }}
        </div>
        <div
          v-if="question?.image"
          class="boss-image mb-2"
          role="button"
          aria-label="Zoom the image"
          @click="zoomSrc = question.image"
        >
          <img
            :src="question.image"
            alt="Question image"
          >
          <v-icon
            size="small"
            class="zoom-icon"
          >
            md:zoom_in
          </v-icon>
        </div>
        <div class="boss-choices">
          <v-btn
            v-for="(choice, index) in scene.choices"
            :key="choice.id"
            variant="tonal"
            color="white"
            class="boss-choice text-none justify-start"
            :height="choice.image ? 92 : 44"
            @click="answer(index)"
          >
            <span class="font-weight-bold mr-2">{{ LETTERS[index] }}.</span>
            <img
              v-if="choice.image"
              :src="choice.image"
              :alt="`Answer ${LETTERS[index]}`"
              class="choice-image"
            >
            <span v-else>{{ choice.text }}</span>
          </v-btn>
        </div>
      </v-card>

      <v-dialog
        :model-value="!!zoomSrc"
        max-width="640"
        @update:model-value="zoomSrc = ''"
      >
        <v-card class="pa-2">
          <img
            :src="zoomSrc"
            alt="Question image, zoomed"
            class="zoomed-image"
          >
        </v-card>
      </v-dialog>

      <!-- Banners -->
      <v-card
        v-if="phase === 'intro'"
        class="center-card text-center pa-5"
        color="#0f1b3d"
        theme="dark"
        elevation="8"
      >
        <div class="text-h5 font-weight-bold text-amber">
          {{ level.title }}
        </div>
        <div class="text-body-1 mb-3">
          Goal: {{ goal }} points · {{ MAX_LIVES }} lives
        </div>
        <v-btn
          color="amber"
          variant="flat"
          @click="beginQuestions"
        >
          Start
        </v-btn>
      </v-card>

      <v-card
        v-if="phase === 'next'"
        class="center-card text-center px-6 py-3"
        color="#0f1b3d"
        theme="dark"
        elevation="8"
      >
        <div class="text-h6 font-weight-bold">
          Next question
        </div>
      </v-card>

      <v-card
        v-if="phase === 'complete' || phase === 'gameover'"
        class="center-card text-center pa-5"
        color="#0f1b3d"
        theme="dark"
        elevation="8"
      >
        <div
          class="text-h5 font-weight-bold"
          :class="phase === 'complete' ? 'text-amber' : 'text-red-lighten-2'"
        >
          {{ phase === 'complete' ? 'Level complete!' : 'Out of lives' }}
        </div>
        <div class="text-body-1 mb-4">
          {{ correctCount }} of {{ questions.length }} correct · {{ score }} points
        </div>
        <div class="d-flex flex-wrap justify-center ga-2">
          <v-btn
            variant="outlined"
            @click="startLevel(levelIndex)"
          >
            Play again
          </v-btn>
          <v-btn
            v-if="phase === 'complete' && levelIndex < LEVELS.length - 1"
            color="amber"
            variant="flat"
            @click="startLevel(levelIndex + 1)"
          >
            Next level
          </v-btn>
          <v-btn
            color="green"
            variant="flat"
            to="/test"
          >
            Take a test
          </v-btn>
        </div>
      </v-card>
    </div>

    <div class="text-caption text-medium-emphasis mt-2">
      Keyboard: 1–4 to answer · Enter to start
    </div>
  </v-container>
</template>

<script setup lang="ts">
// Alpha Challenge (MVP): a small 2D quiz platformer drawn on a plain canvas, no game library.
// Questions are built in for now; scoring and the leaderboard move to the backend in the next step,
// so nothing here is trusted for points. Only the best score per level is kept, in this browser.

// A choice is plain text (may hold $TeX$, typeset by MathJax like exam questions) or an image.
type Choice = string | { image: string }
// `answer` is the index of the right choice. `image` is shown above a boss question.
interface Question { text: string, choices: Choice[], answer: number, image?: string }
interface SceneChoice { id: number, text?: string, image?: string }
// `music` picks the level's tune from MUSIC_THEMES, so each subject has its own feel.
interface Level { title: string, music: keyof typeof MUSIC_THEMES, questions: Question[] }
type Phase = 'intro' | 'question' | 'feedback' | 'next' | 'complete' | 'gameover'

useHead({ title: 'Alpha Challenge - Gamatrain' })

// Original molecule diagrams as inline SVG (no image files). Real questions will bring their own images.
interface Atom { x: number, y: number, label: string, color: string, r?: number }
function molecule(atoms: Atom[], bonds: [number, number, number?][]): string {
  const lines = bonds.map(([a, b, order = 1]) => {
    const p = atoms[a]!
    const q = atoms[b]!
    const dx = q.y - p.y
    const dy = p.x - q.x
    const len = Math.hypot(dx, dy) || 1
    return Array.from({ length: order }, (_, i) => {
      const off = (i - (order - 1) / 2) * 6
      const ox = (dx / len) * off
      const oy = (dy / len) * off
      return `<line x1="${p.x + ox}" y1="${p.y + oy}" x2="${q.x + ox}" y2="${q.y + oy}" stroke="#455a64" stroke-width="3"/>`
    }).join('')
  }).join('')
  const balls = atoms.map(t => `<circle cx="${t.x}" cy="${t.y}" r="${t.r ?? 14}" fill="${t.color}" stroke="#263238" stroke-width="2"/>`
    + `<text x="${t.x}" y="${t.y + 5}" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="${t.color === '#ffffff' ? '#263238' : '#ffffff'}">${t.label}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110"><rect width="160" height="110" rx="10" fill="#eef4fb"/>${lines}${balls}</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
const WHITE = '#ffffff'
const WATER = molecule([{ x: 80, y: 45, label: 'O', color: '#e53935', r: 18 }, { x: 45, y: 78, label: 'H', color: WHITE }, { x: 115, y: 78, label: 'H', color: WHITE }], [[0, 1], [0, 2]])
const CO2 = molecule([{ x: 35, y: 55, label: 'O', color: '#e53935' }, { x: 80, y: 55, label: 'C', color: '#37474f', r: 16 }, { x: 125, y: 55, label: 'O', color: '#e53935' }], [[0, 1, 2], [1, 2, 2]])
const METHANE = molecule([{ x: 80, y: 55, label: 'C', color: '#37474f', r: 16 }, { x: 80, y: 18, label: 'H', color: WHITE }, { x: 80, y: 92, label: 'H', color: WHITE }, { x: 40, y: 55, label: 'H', color: WHITE }, { x: 120, y: 55, label: 'H', color: WHITE }], [[0, 1], [0, 2], [0, 3], [0, 4]])
const OXYGEN = molecule([{ x: 55, y: 55, label: 'O', color: '#e53935', r: 16 }, { x: 105, y: 55, label: 'O', color: '#e53935', r: 16 }], [[0, 1, 2]])

const LEVELS: Level[] = [
  {
    title: 'Numbers',
    music: 'numbers',
    questions: [
      { text: 'What is half of 18?', choices: ['6', '9', '12'], answer: 1 },
      { text: 'What is 7 × 8?', choices: ['54', '56', '64'], answer: 1 },
      { text: 'What comes next? 2, 4, 8, …', choices: ['10', '12', '16'], answer: 2 },
    ],
  },
  {
    title: 'Fractions',
    music: 'fractions',
    questions: [
      { text: 'Which fraction is the biggest?', choices: ['1/2', '1/3', '1/4'], answer: 0 },
      { text: '1/2 + 1/4 = ?', choices: ['3/4', '2/6', '1/6'], answer: 0 },
      { text: '0.25 as a fraction is…', choices: ['1/2', '1/4', '2/5'], answer: 1 },
    ],
  },
  {
    title: 'Science',
    music: 'science',
    questions: [
      { text: 'Which planet is closest to the Sun?', choices: ['Venus', 'Mercury', 'Mars'], answer: 1 },
      { text: 'Water boils at sea level at…', choices: ['90 °C', '100 °C', '120 °C'], answer: 1 },
      { text: 'H₂O is the formula of…', choices: ['Salt', 'Water', 'Oxygen'], answer: 1 },
    ],
  },
  {
    title: 'Chemistry',
    music: 'chemistry',
    questions: [
      // Listed in any order: complex ones are moved to the end automatically (see `orderQuestions`).
      { text: 'Which molecule is shown?', image: WATER, choices: ['$\\mathrm{H_2O}$', '$\\mathrm{CO_2}$', '$\\mathrm{CH_4}$', '$\\mathrm{O_2}$'], answer: 0 },
      { text: 'Which element has the symbol Na?', choices: ['Sodium', 'Neon', 'Nitrogen'], answer: 0 },
      { text: 'Balance it: $\\mathrm{2H_2 + O_2 \\rightarrow\\; ?\\,H_2O}$', choices: ['1', '2', '4'], answer: 1 },
      { text: 'Which diagram shows carbon dioxide?', choices: [{ image: METHANE }, { image: OXYGEN }, { image: CO2 }], answer: 2 },
      { text: 'Is pure water acidic, neutral or basic?', choices: ['Acidic', 'Neutral', 'Basic'], answer: 1 },
    ],
  },
]

const LETTERS = ['A', 'B', 'C', 'D']
const W = 960
const H = 540
const PX = 5 // one art pixel on the canvas
const GROUND = 440
const POINTS = 10
const MAX_LIVES = 3
const BLOCK_W = 96
const BLOCK_H = 52
const BLOCK_Y = 250
const BLOCK_GAP = 24
const BLOCK_CENTER = 468
const GAP = { from: 660, to: 760 }
const FLAG_X = 860
const STORAGE_KEY = 'gama-alpha-best'
const SOUND_KEY = 'gama-alpha-sound'

/** Left edge of block `index` when `count` blocks are shown, centred on the same spot for 3 or 4 answers. */
function blockX(index: number, count: number) {
  return BLOCK_CENTER - (count * BLOCK_W + (count - 1) * BLOCK_GAP) / 2 + index * (BLOCK_W + BLOCK_GAP)
}

/**
 * A question is "complex" (a boss question in a card) when it won't fit on a block: an image, a formula, long text
 * or long answers. This is the rule the backend will use to mark questions, so nobody sorts them by hand.
 */
function isComplex(q: Question) {
  return !!q.image
    || q.text.includes('$')
    || q.text.length > 60
    || q.choices.length > 3
    || q.choices.some(c => typeof c !== 'string' || c.includes('$') || c.length > 10)
}

/** Quick questions first, complex ones last, so the level ends on its boss question(s). */
function orderQuestions(questions: Question[]) {
  return [...questions.filter(q => !isComplex(q)), ...questions.filter(isComplex)]
}

// Original robot, 12x12 art pixels.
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
const ROBOT_COLORS: Record<string, string> = { a: '#9aa3ad', Y: '#f5c518', D: '#1b2440', C: '#4de1ff', O: '#d99a00' }
const ROBOT_SIZE = ROBOT.length * PX

const canvas = ref<HTMLCanvasElement | null>(null)
const bossCard = ref<{ $el: HTMLElement } | null>(null)
const questionCard = ref<{ $el: HTMLElement } | null>(null)
const zoomSrc = ref('')
const soundOn = ref(true)
let audio: GameAudio | null = null
const renderMath = useMathJaxRender()
const levelIndex = ref(0)
const phase = ref<Phase>('intro')
const questionIndex = ref(0)
const score = ref(0)
const lives = ref(MAX_LIVES)
const correctCount = ref(0)
const busy = ref(false)
const feedback = ref<{ correct: boolean, message: string } | null>(null)
const best = ref<number[]>([])

const level = computed(() => LEVELS[levelIndex.value]!)
const questions = computed(() => orderQuestions(level.value.questions))
const question = computed(() => questions.value[questionIndex.value])
const complex = computed(() => !!question.value && isComplex(question.value))
const pointsFor = (q: Question) => (isComplex(q) ? POINTS * 2 : POINTS)
const goal = computed(() => questions.value.reduce((sum, q) => sum + pointsFor(q), 0))
const unlocked = computed(() => Math.min(best.value.filter(Boolean).length, LEVELS.length - 1))
const isLastQuestion = computed(() => questionIndex.value === questions.value.length - 1)

// Scene state read by the render loop.
const scene = reactive({
  robotX: 80,
  robotY: GROUND - ROBOT_SIZE,
  facing: 1,
  step: 0,
  choices: [] as SceneChoice[],
  blockState: [] as ('idle' | 'right' | 'wrong')[],
  blockBump: [0, 0, 0, 0],
  hasGap: false,
  bridge: 0, // planks built, 0..5
  splash: 0,
  coins: [] as { x: number, y: number, life: number }[],
  cloudShift: 0,
})

let raf = 0

function toggleSound() {
  soundOn.value = !soundOn.value
  audio?.unlock()
  audio?.setMuted(!soundOn.value)
  try {
    localStorage.setItem(SOUND_KEY, soundOn.value ? 'on' : 'off')
  }
  catch { /* not saved in private mode */ }
}

function loadBest() {
  try {
    soundOn.value = localStorage.getItem(SOUND_KEY) !== 'off'
  }
  catch { /* default: on */ }
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    best.value = Array.isArray(saved) ? saved : []
  }
  catch {
    best.value = []
  }
}

function saveBest() {
  const copy = [...best.value]
  copy[levelIndex.value] = Math.max(copy[levelIndex.value] || 0, score.value)
  best.value = copy
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(copy))
  }
  catch { /* private mode: keep it for this visit only */ }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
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
  await tween(Math.max(150, Math.abs(x - from) * 3), (t) => {
    scene.robotX = from + (x - from) * t
    scene.step = Math.floor(t * 8) % 2
  })
  scene.step = 0
}

async function jump(height: number, onTop?: () => void) {
  const ground = GROUND - ROBOT_SIZE
  await tween(220, (t) => {
    scene.robotY = ground - height * Math.sin((t * Math.PI) / 2)
  })
  onTop?.()
  await tween(220, (t) => {
    scene.robotY = ground - height * Math.cos((t * Math.PI) / 2)
  })
}

function startLevel(index: number) {
  if (busy.value)
    return
  audio?.stopMusic()
  levelIndex.value = index
  questionIndex.value = 0
  score.value = 0
  lives.value = MAX_LIVES
  correctCount.value = 0
  feedback.value = null
  Object.assign(scene, { robotX: 80, robotY: GROUND - ROBOT_SIZE, facing: 1, bridge: 0, splash: 0, hasGap: false, choices: [], coins: [] })
  phase.value = 'intro'
}

function beginQuestions() {
  // Start is a click, which is what browsers require before playing sound.
  audio?.unlock()
  audio?.setMuted(!soundOn.value)
  audio?.startMusic(MUSIC_THEMES[level.value.music]!)
  // Fetch the level's images up front so a phone doesn't wait in the middle of the run.
  for (const q of questions.value) {
    for (const src of [q.image, ...q.choices.map(c => (typeof c === 'string' ? undefined : c.image))]) {
      if (src)
        new Image().src = src
    }
  }
  showQuestion()
}

function showQuestion() {
  feedback.value = null
  scene.choices = shuffle(question.value!.choices.map((c, id) => (typeof c === 'string' ? { id, text: c } : { id, image: c.image })))
  scene.blockState = scene.choices.map(() => 'idle')
  scene.hasGap = isLastQuestion.value
  scene.bridge = 0
  phase.value = 'question'
  if (complex.value)
    audio?.play('boss')
  typeset()
}

/** Typesets $TeX$ in whichever question card is showing, the same way exam questions are rendered. */
function typeset() {
  nextTick(() => renderMath(bossCard.value?.$el ?? questionCard.value?.$el))
}

async function answer(choiceIndex: number) {
  if (phase.value !== 'question' || busy.value || !scene.choices[choiceIndex])
    return
  busy.value = true
  const current = question.value!
  const right = scene.choices[choiceIndex]!.id === current.answer
  const rightIndex = scene.choices.findIndex(c => c.id === current.answer)
  const rightChoice = current.choices[current.answer]!
  const count = scene.choices.length
  if (complex.value)
    phase.value = 'feedback' // close the card so the jump is visible

  await walkTo(blockX(choiceIndex, count) + BLOCK_W / 2 - ROBOT_SIZE / 2)
  const jumpHeight = GROUND - ROBOT_SIZE - (BLOCK_Y + BLOCK_H)
  audio?.play('jump')
  await jump(jumpHeight, () => {
    scene.blockBump[choiceIndex] = 1
    scene.blockState[choiceIndex] = right ? 'right' : 'wrong'
    if (right)
      scene.coins.push({ x: blockX(choiceIndex, count) + BLOCK_W / 2, y: BLOCK_Y, life: 1 })
  })

  phase.value = 'feedback'
  if (right) {
    audio?.play('coin')
    score.value += pointsFor(current)
    correctCount.value++
    feedback.value = { correct: true, message: `Correct! +${pointsFor(current)}` }
  }
  else {
    audio?.play('wrong')
    lives.value--
    const answerText = typeof rightChoice === 'string' ? rightChoice : `answer ${LETTERS[rightIndex]}`
    feedback.value = { correct: false, message: `Not quite. The answer is ${answerText}.` }
    typeset()
    await wait(500)
    scene.blockState[rightIndex] = 'right'
  }
  await wait(complex.value ? 1600 : 1100)

  if (lives.value <= 0) {
    audio?.stopMusic()
    audio?.play('gameover')
    phase.value = 'gameover'
    busy.value = false
    return
  }

  if (isLastQuestion.value) {
    await finishLevel()
  }
  else {
    phase.value = 'next'
    await walkTo(80)
    await wait(300)
    questionIndex.value++
    showQuestion()
  }
  busy.value = false
}

async function finishLevel() {
  // The bridge builds plank by plank, then the robot crosses to the flag.
  for (let plank = 1; plank <= 5; plank++) {
    scene.bridge = plank
    audio?.play('plank')
    await wait(120)
  }
  await walkTo(FLAG_X - ROBOT_SIZE)
  saveBest()
  audio?.stopMusic()
  audio?.play('complete')
  phase.value = 'complete'
}

function onPointer(event: PointerEvent) {
  if (!canvas.value)
    return
  const rect = canvas.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * W
  const y = ((event.clientY - rect.top) / rect.height) * H
  if (complex.value)
    return // a boss question is answered from its card
  const hit = scene.choices.findIndex((_, i) => x >= blockX(i, scene.choices.length) && x <= blockX(i, scene.choices.length) + BLOCK_W && y >= BLOCK_Y - 10 && y <= BLOCK_Y + BLOCK_H + 10)
  if (hit >= 0)
    answer(hit)
}

function onKey(event: KeyboardEvent) {
  if (['1', '2', '3', '4'].includes(event.key))
    answer(Number(event.key) - 1)
  else if (event.key === 'Enter' && phase.value === 'intro')
    beginQuestions()
}

// ---- drawing ----

function drawSprite(ctx: CanvasRenderingContext2D, rows: string[], colors: Record<string, string>, x: number, y: number, flip: boolean) {
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const color = colors[row[flip ? row.length - 1 - c : c]!]
      if (color) {
        ctx.fillStyle = color
        ctx.fillRect(Math.round(x + c * PX), Math.round(y + r * PX), PX, PX)
      }
    }
  })
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x, y + 10, 90, 20)
  ctx.fillRect(x + 15, y, 55, 15)
  ctx.fillStyle = '#d9ecff'
  ctx.fillRect(x, y + 26, 90, 4)
}

function drawHill(ctx: CanvasRenderingContext2D, x: number, size: number, color: string) {
  ctx.fillStyle = color
  // A stepped pixel hill: narrow at the top, `size` wide on each side at the ground.
  for (let row = 10; row <= size; row += 10)
    ctx.fillRect(x + size - row, GROUND - size + row - 10, row * 2, 10)
}

function drawGround(ctx: CanvasRenderingContext2D, from: number, to: number) {
  ctx.fillStyle = '#4caf50'
  ctx.fillRect(from, GROUND, to - from, 10)
  ctx.fillStyle = '#2e7d32'
  ctx.fillRect(from, GROUND + 10, to - from, 5)
  ctx.fillStyle = '#8d5a2b'
  ctx.fillRect(from, GROUND + 15, to - from, H - GROUND)
  ctx.fillStyle = '#a86b35'
  for (let x = from; x < to; x += 20) {
    for (let y = GROUND + 25; y < H; y += 20)
      ctx.fillRect(x + ((y / 20) % 2) * 10, y, 6, 6)
  }
}

function drawBlock(ctx: CanvasRenderingContext2D, index: number) {
  const state = scene.blockState[index] || 'idle'
  const bump = scene.blockBump[index] || 0
  const x = blockX(index, scene.choices.length)
  const y = BLOCK_Y - bump * 10
  const fill = { idle: '#3949ab', right: '#2e9e5b', wrong: '#c0392b' }[state]
  const edge = { idle: '#7986cb', right: '#7be0a5', wrong: '#f1948a' }[state]
  ctx.fillStyle = '#1a237e'
  ctx.fillRect(x + 4, y + 4, BLOCK_W, BLOCK_H)
  ctx.fillStyle = fill
  ctx.fillRect(x, y, BLOCK_W, BLOCK_H)
  ctx.fillStyle = edge
  ctx.fillRect(x, y, BLOCK_W, 5)
  ctx.fillRect(x, y, 5, BLOCK_H)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 22px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // A boss question's answers are in its card; its blocks only carry the letter.
  ctx.fillText(complex.value ? LETTERS[index]! : scene.choices[index]?.text ?? '', x + BLOCK_W / 2, y + BLOCK_H / 2 + 1)
  if (!complex.value) {
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fillText(String(index + 1), x + 10, y + 12)
  }
}

function draw() {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx)
    return
  ctx.imageSmoothingEnabled = false

  const sky = ctx.createLinearGradient(0, 0, 0, GROUND)
  sky.addColorStop(0, '#3b8eea')
  sky.addColorStop(1, '#8cc8ff')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  scene.cloudShift = (scene.cloudShift + 0.15) % (W + 200)
  drawCloud(ctx, ((120 + scene.cloudShift) % (W + 200)) - 100, 70)
  drawCloud(ctx, ((520 + scene.cloudShift * 0.7) % (W + 200)) - 100, 130)
  drawCloud(ctx, ((820 + scene.cloudShift * 0.5) % (W + 200)) - 100, 40)

  drawHill(ctx, 40, 90, '#2f6fb5')
  drawHill(ctx, 380, 120, '#2a64a6')
  drawHill(ctx, 700, 80, '#2f6fb5')

  if (scene.hasGap) {
    drawGround(ctx, 0, GAP.from)
    drawGround(ctx, GAP.to, W)
    ctx.fillStyle = '#1e88e5'
    ctx.fillRect(GAP.from, GROUND + 18, GAP.to - GAP.from, H - GROUND)
    ctx.fillStyle = '#90caf9'
    for (let x = GAP.from; x < GAP.to; x += 16)
      ctx.fillRect(x + ((Date.now() / 120) % 16), GROUND + 18, 8, 3)
    const plank = (GAP.to - GAP.from) / 5
    for (let i = 0; i < scene.bridge; i++) {
      ctx.fillStyle = i % 2 ? '#c47a2c' : '#d98b3a'
      ctx.fillRect(GAP.from + i * plank, GROUND, plank, 12)
    }
    // Flag
    ctx.fillStyle = '#cfd8dc'
    ctx.fillRect(FLAG_X, GROUND - 130, 6, 130)
    ctx.fillStyle = '#f5c518'
    ctx.fillRect(FLAG_X - 3, GROUND - 136, 12, 8)
    ctx.fillStyle = '#e53935'
    ctx.beginPath()
    ctx.moveTo(FLAG_X + 6, GROUND - 126)
    ctx.lineTo(FLAG_X + 46, GROUND - 112)
    ctx.lineTo(FLAG_X + 6, GROUND - 98)
    ctx.fill()
  }
  else {
    drawGround(ctx, 0, W)
  }

  if (phase.value === 'question' || phase.value === 'feedback') {
    for (let i = 0; i < scene.choices.length; i++) {
      scene.blockBump[i] = Math.max(0, (scene.blockBump[i] || 0) - 0.08)
      drawBlock(ctx, i)
    }
  }

  // Coins that pop out of a right answer.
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

  const legs = scene.step ? ROBOT.map((row, i) => (i >= 10 ? row.split('').reverse().join('') : row)) : ROBOT
  drawSprite(ctx, legs, ROBOT_COLORS, scene.robotX, scene.robotY, scene.facing < 0)

  raf = requestAnimationFrame(draw)
}

onMounted(() => {
  audio = new GameAudio()
  loadBest()
  window.addEventListener('keydown', onKey)
  raf = requestAnimationFrame(draw)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  audio?.dispose()
  window.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
.alpha-page {
  max-width: 1000px;
  padding-top: 88px !important; /* clear the fixed site header */
}
.stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  overflow: hidden;
  user-select: none;
  touch-action: manipulation;
}
.scene {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  cursor: pointer;
}
.hud {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
}
.question-card {
  position: absolute;
  top: 12%;
  left: 50%;
  transform: translateX(-50%);
  max-width: 85%;
  border: 2px solid #4d6bd8;
}
.center-card {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -60%);
  min-width: 260px;
  max-width: 85%;
  border: 2px solid #4d6bd8;
}
.boss-card {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: min(560px, 92%);
  max-height: 92%;
  overflow-y: auto;
  border: 2px solid #f5c518;
}
.boss-image {
  position: relative;
  display: flex;
  justify-content: center;
  cursor: zoom-in;
}
.boss-image img {
  max-height: 130px;
  max-width: 100%;
  border-radius: 8px;
  background: #fff;
}
.zoom-icon {
  position: absolute;
  right: 6px;
  bottom: 6px;
}
.boss-choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.boss-choice {
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.choice-image {
  height: 76px;
  border-radius: 6px;
  background: #fff;
}
.zoomed-image {
  width: 100%;
  display: block;
}
@media (max-width: 600px) {
  .question-card .text-subtitle-1 {
    font-size: 0.9rem !important;
  }
}
</style>
