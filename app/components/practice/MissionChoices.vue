<template>
  <div class="mission-choices">
    <button
      v-for="(option, index) in options"
      :key="option.number"
      type="button"
      class="mission-choices__card"
      :class="`mission-choices__card--${states[index] ?? 'idle'}`"
      :style="{ '--c': MISSION_ITEM_COLORS[index] }"
      :disabled="disabled"
      :aria-label="`Answer ${LETTERS[index]}`"
      @click="emit('pick', index)"
    >
      <canvas
        :ref="el => (canvases[index] = el as HTMLCanvasElement | null)"
        width="64"
        height="72"
        class="mission-choices__item"
        aria-hidden="true"
      />
      <span class="mission-choices__key">{{ LETTERS[index] }}</span>
      <span
        class="mission-choices__text"
        v-html="option.text"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
import type { PracticeOptionDTO } from '@/types'
import { drawItem, MISSION_ITEM_COLORS } from '~/utils/practiceMission'

// A mission's options on a narrow screen: each one the item it is in the scene (the same drawing and colour), with its
// letter and text, since the scene is too small to print the text on the items.
const props = defineProps<{
  options: PracticeOptionDTO[]
  item: string
  states: ('idle' | 'right' | 'wrong')[]
  disabled: boolean
}>()
const emit = defineEmits<{ pick: [index: number] }>()

const LETTERS = ['A', 'B', 'C', 'D']
const canvases: (HTMLCanvasElement | null)[] = []

function paint() {
  canvases.forEach((canvas, index) => {
    const c = canvas?.getContext('2d')
    if (!c)
      return
    c.clearRect(0, 0, 64, 72)
    drawItem(c, props.item, 32, 68, index, 0)
  })
}

watch(() => [props.item, props.states.join()], () => nextTick(paint))
onMounted(paint)
</script>

<style scoped>
.mission-choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 10px;
}
.mission-choices__card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 8px 10px;
  border: 2px solid rgba(255, 255, 255, 0.14);
  border-bottom: 5px solid var(--c);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
  color: #fff;
  text-align: center;
  cursor: pointer;
  transition: transform 0.12s, background 0.2s, border-color 0.2s, opacity 0.2s;
}
.mission-choices__card:active:not(:disabled) { transform: scale(0.96); }
.mission-choices__card:disabled { cursor: default; }
.mission-choices__item { width: 48px; height: 54px; }
.mission-choices__key {
  position: absolute;
  top: 6px;
  left: 8px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 7px;
  background: var(--c);
  font-size: 0.75rem;
  font-weight: 900;
}
.mission-choices__text { font-weight: 700; font-size: 0.9rem; line-height: 1.2; }
.mission-choices__text :deep(p) { margin: 0; }
.mission-choices__card--right { background: #1f9d63; border-color: #69f0ae; box-shadow: 0 0 18px rgba(46, 230, 160, 0.6); }
.mission-choices__card--wrong { background: #c0392b; border-color: #ff8a80; animation: mission-shake 0.45s ease-in-out both; }
.mission-choices__card:disabled.mission-choices__card--idle { opacity: 0.55; }
@keyframes mission-shake {
  0%, 100% { translate: 0 0; }
  25% { translate: -6px 0; }
  50% { translate: 5px 0; }
  75% { translate: -3px 0; }
}
</style>
