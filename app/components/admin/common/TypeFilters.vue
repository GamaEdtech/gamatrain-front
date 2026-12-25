<template>
  <v-autocomplete
    :model-value="boardId"
    :items="boards"
    :item-props="boardItemProps"
    :filter-keys="boardFilterKeys"
    item-title="title"
    item-value="id"
    label="Board"
    density="compact"
    hide-details
    clearable
    rounded="pill"
    variant="outlined"
    class="type-filter"
    @update:model-value="changeBoard"
  />
  <v-autocomplete
    :model-value="gradeId"
    :items="grades"
    item-title="title"
    item-value="id"
    label="Grade"
    density="compact"
    hide-details
    clearable
    rounded="pill"
    variant="outlined"
    class="type-filter"
    :disabled="!boardId"
    @update:model-value="changeGrade"
  />
  <v-autocomplete
    :model-value="subjectId"
    :items="subjects"
    item-title="title"
    item-value="id"
    label="Subject"
    density="compact"
    hide-details
    clearable
    rounded="pill"
    variant="outlined"
    class="type-filter"
    :disabled="!gradeId"
    @update:model-value="changeSubject"
  />
  <v-autocomplete
    v-if="withTopic"
    :model-value="topicId"
    :items="topics"
    item-title="title"
    item-value="id"
    label="Topic"
    density="compact"
    hide-details
    clearable
    rounded="pill"
    variant="outlined"
    class="type-filter"
    :disabled="!subjectId"
    @update:model-value="changeTopic"
  />
</template>

<script setup lang="ts">
import type { TypeItemDTO } from '@/types'

const { boardItemProps, boardFilterKeys } = useBoardTitles()
// Board, grade, subject (and topic) filters from the type lists; each choice clears the ones below it.
withDefaults(defineProps<{ withTopic?: boolean }>(), { withTopic: false })
const emit = defineEmits<{ change: [] }>()
const boardId = defineModel<string | null>('boardId', { default: null })
const gradeId = defineModel<string | null>('gradeId', { default: null })
const subjectId = defineModel<string | null>('subjectId', { default: null })
const topicId = defineModel<string | null>('topicId', { default: null })

const typeLists = useTypeLists()
const boards = ref<TypeItemDTO[]>([])
const grades = ref<TypeItemDTO[]>([])
const subjects = ref<TypeItemDTO[]>([])
const topics = ref<TypeItemDTO[]>([])

const changeBoard = (value: string | null) => {
  boardId.value = value
  gradeId.value = subjectId.value = topicId.value = null
  emit('change')
}

const changeGrade = (value: string | null) => {
  gradeId.value = value
  subjectId.value = topicId.value = null
  emit('change')
}

const changeSubject = (value: string | null) => {
  subjectId.value = value
  topicId.value = null
  emit('change')
}

const changeTopic = (value: string | null) => {
  topicId.value = value
  emit('change')
}

// Each list follows the choice above it, so a value the page sets (a saved question's place) shows its options too.
// An answer for a choice that has changed since is dropped.
const follow = (parent: Ref<string | null>, list: Ref<TypeItemDTO[]>, load: (id: string) => Promise<TypeItemDTO[]>) =>
  watch(parent, async (value) => {
    list.value = []
    if (!value) return
    const items = await load(value)
    if (parent.value === value) list.value = items
  }, { immediate: true })

follow(boardId, grades, typeLists.grades)
follow(gradeId, subjects, typeLists.subjects)
follow(subjectId, topics, typeLists.topics)

onMounted(async () => {
  boards.value = await typeLists.boards()
})
</script>

<style scoped>
.type-filter {
  min-width: 160px;
  max-width: 230px;
}
</style>
