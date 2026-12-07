<template>
  <v-btn
    color="primary"
    size="x-large"
    rounded="lg"
    flat
    class="text-body-1 font-weight-heavy text-none"
    prepend-icon="md:play_arrow"
    @click="startExam"
  >
    {{ hasFinished ? 'Show result' : 'Start quiz' }}
  </v-btn>
</template>

<script setup lang="ts">
const props = defineProps<{
  examId: string
  hasFinished: boolean
}>()

const { startExam } = useExamStart(() => props.examId)
</script>
