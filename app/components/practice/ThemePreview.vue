<template>
  <canvas
    ref="canvas"
    :width="W"
    :height="H"
    class="practice-theme-preview"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
// A world drawn small: the shop's cards (one still frame) and the home screen's backdrop (slowly scrolling, ~30 fps,
// paused while hidden or when the player prefers reduced motion).
const props = defineProps<{ theme: string, animated?: boolean }>()
const canvas = ref<HTMLCanvasElement | null>(null)
let raf = 0
let last = 0
let visible = true
let observer: IntersectionObserver | null = null
const started = performance.now()

function paint(now = performance.now()) {
  const ctx = canvas.value?.getContext('2d', { alpha: false })
  if (!ctx)
    return
  ctx.imageSmoothingEnabled = false
  const t = (now - started) / 1000
  const cam = props.animated ? t * 18 : 0
  drawWorldBack(ctx, props.theme, t, cam)
  drawWorldFront(ctx, props.theme, t, cam, 0.6)
}

function loop(now: number) {
  raf = requestAnimationFrame(loop)
  if (!visible || document.hidden || now - last < 33)
    return
  last = now
  paint(now)
}

watch(() => props.theme, () => paint())

onMounted(() => {
  paint()
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  if (props.animated && !reduced) {
    observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
    })
    if (canvas.value)
      observer.observe(canvas.value)
    raf = requestAnimationFrame(loop)
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
})
</script>

<style scoped>
.practice-theme-preview {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  image-rendering: pixelated;
}
</style>
