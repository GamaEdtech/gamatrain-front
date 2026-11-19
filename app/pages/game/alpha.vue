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
        v-if="phase === 'question' || phase === 'feedback'"
        class="question-card text-center px-4 py-2"
        color="#0f1b3d"
        theme="dark"
        elevation="6"
      >
        <div class="text-subtitle-1 font-weight-bold">
          {{ question?.text }}
        </div>
        <div
          v-if="feedback"
          class="text-body-2"
          :class="feedback.correct ? 'text-green-lighten-2' : 'text-red-lighten-2'"
        >
          {{ feedback.message }}
        </div>
      </v-card>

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
          {{ correctCount }} of {{ level.questions.length }} correct · {{ score }} points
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
      Keyboard: 1, 2, 3 to answer · Enter to start
    </div>
  </v-container>
</template>

<script setup lang="ts">
// Alpha Challenge (MVP): a small 2D quiz platformer drawn on a plain canvas, no game library.
// Questions are built in for now; scoring and the leaderboard move to the backend in the next step,
// so nothing here is trusted for points. Only the best score per level is kept, in this browser.

interface Question { text: string, choices: string[], answer: string }
interface Level { title: string, questions: Question[] }
type Phase = 'intro' | 'question' | 'feedback' | 'next' | 'complete' | 'gameover'

useHead({ title: 'Alpha Challenge - Gamatrain' })

const LEVELS: Level[] = [
  {
    title: 'Numbers',
    questions: [
      { text: 'What is half of 18?', choices: ['6', '9', '12'], answer: '9' },
      { text: 'What is 7 × 8?', choices: ['54', '56', '64'], answer: '56' },
      { text: 'What comes next? 2, 4, 8, …', choices: ['10', '12', '16'], answer: '16' },
    ],
  },
  {
    title: 'Fractions',
    questions: [
      { text: 'Which fraction is the biggest?', choices: ['1/2', '1/3', '1/4'], answer: '1/2' },
      { text: '1/2 + 1/4 = ?', choices: ['3/4', '2/6', '1/6'], answer: '3/4' },
      { text: '0.25 as a fraction is…', choices: ['1/2', '1/4', '2/5'], answer: '1/4' },
    ],
  },
  {
    title: 'Science',
    questions: [
      { text: 'Which planet is closest to the Sun?', choices: ['Venus', 'Mercury', 'Mars'], answer: 'Mercury' },
      { text: 'Water boils at sea level at…', choices: ['90 °C', '100 °C', '120 °C'], answer: '100 °C' },
      { text: 'H₂O is the formula of…', choices: ['Salt', 'Water', 'Oxygen'], answer: 'Water' },
    ],
  },
]

const W = 960
const H = 540
const PX = 5 // one art pixel on the canvas
const GROUND = 440
const POINTS = 10
const MAX_LIVES = 3
const BLOCK_W = 96
const BLOCK_H = 52
const BLOCK_Y = 250
const BLOCK_X = [300, 420, 540]
const GAP = { from: 660, to: 760 }
const FLAG_X = 860
const STORAGE_KEY = 'gama-alpha-best'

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
const question = computed(() => level.value.questions[questionIndex.value])
const goal = computed(() => level.value.questions.length * POINTS)
const unlocked = computed(() => Math.min(best.value.filter(Boolean).length, LEVELS.length - 1))
const isLastQuestion = computed(() => questionIndex.value === level.value.questions.length - 1)

// Scene state read by the render loop.
const scene = reactive({
  robotX: 80,
  robotY: GROUND - ROBOT_SIZE,
  facing: 1,
  step: 0,
  choices: [] as string[],
  blockState: [] as ('idle' | 'right' | 'wrong')[],
  blockBump: [0, 0, 0],
  hasGap: false,
  bridge: 0, // planks built, 0..5
  splash: 0,
  coins: [] as { x: number, y: number, life: number }[],
  cloudShift: 0,
})

let raf = 0

function loadBest() {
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
  showQuestion()
}

function showQuestion() {
  feedback.value = null
  scene.choices = shuffle(question.value!.choices)
  scene.blockState = ['idle', 'idle', 'idle']
  scene.hasGap = isLastQuestion.value
  scene.bridge = 0
  phase.value = 'question'
}

async function answer(choiceIndex: number) {
  if (phase.value !== 'question' || busy.value || !scene.choices[choiceIndex])
    return
  busy.value = true
  const picked = scene.choices[choiceIndex]
  const right = picked === question.value!.answer
  const rightIndex = scene.choices.indexOf(question.value!.answer)

  await walkTo(BLOCK_X[choiceIndex]! + BLOCK_W / 2 - ROBOT_SIZE / 2)
  const jumpHeight = GROUND - ROBOT_SIZE - (BLOCK_Y + BLOCK_H)
  await jump(jumpHeight, () => {
    scene.blockBump[choiceIndex] = 1
    scene.blockState[choiceIndex] = right ? 'right' : 'wrong'
    if (right)
      scene.coins.push({ x: BLOCK_X[choiceIndex]! + BLOCK_W / 2, y: BLOCK_Y, life: 1 })
  })

  phase.value = 'feedback'
  if (right) {
    score.value += POINTS
    correctCount.value++
    feedback.value = { correct: true, message: `Correct! +${POINTS}` }
  }
  else {
    lives.value--
    feedback.value = { correct: false, message: `Not quite. The answer is ${question.value!.answer}.` }
    await wait(500)
    scene.blockState[rightIndex] = 'right'
  }
  await wait(1100)

  if (lives.value <= 0) {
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
    await wait(120)
  }
  await walkTo(FLAG_X - ROBOT_SIZE)
  saveBest()
  phase.value = 'complete'
}

function onPointer(event: PointerEvent) {
  if (!canvas.value)
    return
  const rect = canvas.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * W
  const y = ((event.clientY - rect.top) / rect.height) * H
  const hit = BLOCK_X.findIndex(bx => x >= bx && x <= bx + BLOCK_W && y >= BLOCK_Y - 10 && y <= BLOCK_Y + BLOCK_H + 10)
  if (hit >= 0)
    answer(hit)
}

function onKey(event: KeyboardEvent) {
  if (['1', '2', '3'].includes(event.key))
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
  const x = BLOCK_X[index]!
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
  ctx.fillText(scene.choices[index] || '', x + BLOCK_W / 2, y + BLOCK_H / 2 + 1)
  ctx.font = '12px system-ui, sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText(String(index + 1), x + 10, y + 12)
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
    for (let i = 0; i < 3; i++) {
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
  loadBest()
  window.addEventListener('keydown', onKey)
  raf = requestAnimationFrame(draw)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
.alpha-page {
  max-width: 1000px;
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
@media (max-width: 600px) {
  .question-card .text-subtitle-1 {
    font-size: 0.9rem !important;
  }
}
</style>
