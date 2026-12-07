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
// A world drawn small: the shop's cards and the home screen's backdrop.
const props = defineProps<{ theme: string, animated?: boolean }>()
const W = 960
const H = 540
const GROUND = 440
const canvas = ref<HTMLCanvasElement | null>(null)
let raf = 0
const started = performance.now()

function paint(now = performance.now()) {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx)
    return
  ctx.imageSmoothingEnabled = false
  const world = worldFor(props.theme)
  const t = (now - started) / 1000
  world.background(ctx, t, W, H, GROUND)
  world.ground(ctx, 0, W, GROUND, H)
  if (props.animated)
    raf = requestAnimationFrame(paint)
}

watch(() => props.theme, () => {
  if (!props.animated)
    paint()
})

onMounted(() => paint())
onBeforeUnmount(() => cancelAnimationFrame(raf))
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
