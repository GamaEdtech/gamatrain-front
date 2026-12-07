<template>
  <v-btn
    rounded="pill"
    variant="text"
    prepend-icon="md:swap_vert"
    :disabled="!boards.length"
    @click="open"
  >
    Order boards
  </v-btn>

  <v-dialog
    v-model="show"
    max-width="560"
    scrollable
  >
    <v-card rounded="lg">
      <v-card-title>Order boards</v-card-title>
      <v-card-subtitle class="text-wrap">
        The website's board lists show them in this order. A new board is added at the end.
      </v-card-subtitle>
      <v-card-text>
        <v-list density="compact">
          <v-list-item
            v-for="(board, index) in rows"
            :key="board.id"
            :title="board.name ?? ''"
            :subtitle="board.isEnabled ? undefined : 'Hidden'"
          >
            <template #prepend>
              <span class="text-grey600 me-3">{{ index + 1 }}</span>
            </template>
            <template #append>
              <v-btn
                icon="md:arrow_upward"
                size="small"
                variant="text"
                :disabled="index === 0"
                @click="move(index, -1)"
              />
              <v-btn
                icon="md:arrow_downward"
                size="small"
                variant="text"
                :disabled="index === rows.length - 1"
                @click="move(index, 1)"
              />
            </template>
          </v-list-item>
        </v-list>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          @click="show = false"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          :loading="saving"
          @click="submit"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { CurriculumBoardDTO } from '@/types'

const props = defineProps<{
  boards: CurriculumBoardDTO[]
}>()

const emit = defineEmits<{
  changed: []
}>()

const { reorderBoards } = useCurriculumAdmin()

const show = ref(false)
const saving = ref(false)
const rows = ref<CurriculumBoardDTO[]>([])

// The boards as the list has them (already in their order); the whole order is saved at once.
const open = () => {
  rows.value = [...props.boards]
  show.value = true
}

const move = (index: number, step: number) => {
  const list = [...rows.value]
  const [row] = list.splice(index, 1)
  list.splice(index + step, 0, row!)
  rows.value = list
}

const submit = async () => {
  saving.value = true
  const done = await reorderBoards(rows.value.map(t => t.id))
  saving.value = false
  if (done) {
    show.value = false
    emit('changed')
  }
}
</script>
