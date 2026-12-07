<template>
  <div class="scenario-preview">
    <canvas
      ref="canvas"
      :width="W"
      :height="H"
      class="scenario-preview__canvas"
      :aria-label="`Preview: ${target} with four ${item}s`"
      role="img"
    />
    <div
      v-if="playable"
      class="scenario-preview__actions"
    >
      <v-btn
        size="x-small"
        variant="flat"
        color="success"
        class="text-none"
        prepend-icon="md:check"
        @click="play('fixed')"
      >
        Right
      </v-btn>
      <v-btn
        size="x-small"
        variant="flat"
        color="error"
        class="text-none"
        prepend-icon="md:close"
        @click="play('failed')"
      >
        Wrong
      </v-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { TargetState } from '~/utils/practiceMission'
import { drawItem, drawTarget, MISSION_ITEM_COLORS, MISSION_ITEM_X, MISSION_TARGET_X } from '~/utils/practiceMission'

// A scenario as the game will show it: the meadow world, the target and the four items with their option tags. Drawn
// once; "Right"/"Wrong" play the target's reaction for two seconds, so a reviewer sees what the student will see.
const props = defineProps<{
  target: string
  item: string
  options: (string | null)[]
  playable?: boolean
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
let raf = 0
let state: TargetState = 'waiting'
let since = 0

const plain = (html: string | null) => (html ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

function tag(c: CanvasRenderingContext2D, x: number, y: number, index: number, text: string) {
  const label = text.length > 16 ? `${text.slice(0, 15)}…` : text
  c.font = '800 22px system-ui, sans-serif'
  const width = Math.min(200, c.measureText(label).width + 52)
  c.fillStyle = '#fff'
  c.beginPath()
  c.roundRect(x - width / 2, y, width, 38, 10)
  c.fill()
  c.fillStyle = MISSION_ITEM_COLORS[index]!
  c.fillRect(x - width / 2 + 6, y + 33, width - 12, 4)
  c.beginPath()
  c.roundRect(x - width / 2 + 7, y + 7, 26, 24, 6)
  c.fill()
  c.fillStyle = '#fff'
  c.fillText('ABCD'[index]!, x - width / 2 + 13, y + 27)
  c.fillStyle = '#1d2333'
  c.fillText(label, x - width / 2 + 40, y + 27)
}

function paint(now = performance.now()) {
  const c = canvas.value?.getContext('2d', { alpha: false })
  if (!c)
    return
  const t = now / 1000
  c.imageSmoothingEnabled = false
  drawWorldBack(c, 'meadow', 0, 0)
  drawTarget(c, props.target, state, MISSION_TARGET_X, GROUND, t, t - since)
  MISSION_ITEM_X.forEach((x, i) => {
    drawItem(c, props.item, x, GROUND, i, 0)
    tag(c, x, GROUND - 130, i, plain(props.options[i] ?? ''))
  })
  drawWorldFront(c, 'meadow', 0, 0, 0)
}

function play(next: TargetState) {
  cancelAnimationFrame(raf)
  state = next
  since = performance.now() / 1000
  const loop = (now: number) => {
    paint(now)
    if (now / 1000 - since < 2) {
      raf = requestAnimationFrame(loop)
    }
    else {
      state = 'waiting'
      paint(now)
    }
  }
  raf = requestAnimationFrame(loop)
}

watch(() => [props.target, props.item, props.options.join('|')], () => paint())
onMounted(() => paint())
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.scenario-preview { position: relative; }
.scenario-preview__canvas {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  image-rendering: pixelated;
}
.scenario-preview__actions {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: flex;
  gap: 4px;
}
</style>
