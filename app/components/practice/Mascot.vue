<template>
  <span
    class="practice-mascot"
    :style="{ '--size': `${size}px` }"
    aria-hidden="true"
  >
    <img
      src="/game/practice/mascot-wave.png"
      :width="size * FRAMES"
      :height="size"
      alt=""
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
    >
  </span>
</template>

<script setup lang="ts">
// Gamatrain's robot, waving: a strip of 24 frames moved by CSS, half the weight of the GIF and still when the visitor
// prefers reduced motion.
withDefaults(defineProps<{ size?: number, eager?: boolean }>(), { size: 112, eager: false })
const FRAMES = 24
</script>

<style scoped>
.practice-mascot {
  display: block;
  flex: none;
  width: var(--size);
  height: var(--size);
  overflow: hidden;
  filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.35));
}
.practice-mascot img {
  display: block;
  max-width: none;
  animation: practice-mascot-wave 2.4s steps(24) infinite;
}
@keyframes practice-mascot-wave {
  to { transform: translateX(-100%); }
}
@media (prefers-reduced-motion: reduce) {
  .practice-mascot img { animation: none; }
}
</style>
