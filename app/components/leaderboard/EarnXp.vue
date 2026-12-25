<template>
  <v-card
    rounded="xl"
    variant="outlined"
    class="lb-card pa-4"
  >
    <div class="text-subtitle-1 font-weight-bold text-grey900">
      Earn XP
    </div>
    <div class="text-caption text-grey500 mb-2">
      Every right answer and every approved contribution counts. Mistakes cost nothing.
    </div>
    <v-list
      density="compact"
      class="pa-0 bg-transparent"
    >
      <v-list-item
        v-for="item in items"
        :key="item.title"
        :to="item.to"
        rounded="lg"
        class="px-2"
      >
        <template #prepend>
          <span class="lb-earn-emoji mr-3">{{ item.emoji }}</span>
        </template>
        <v-list-item-title class="text-body-2 font-weight-bold text-grey900">
          {{ item.title }}
        </v-list-item-title>
        <v-list-item-subtitle class="text-caption">
          {{ item.detail }}
        </v-list-item-subtitle>
      </v-list-item>
    </v-list>
  </v-card>
</template>

<script setup lang="ts">
// The practice game isn't linked from any page yet, so it is described here without a link.
const items = [
  { emoji: '📝', title: 'Online exams', detail: 'XP per right answer, +15 for beating your best', to: '/search/exam' },
  { emoji: '🧠', title: 'Daily practice', detail: 'XP per right answer, +5 for fixing a mistake', to: undefined },
  { emoji: '🏫', title: 'Review your school', detail: 'Reviews, photos and edits, once approved', to: '/school' },
  { emoji: '✍️', title: 'Write a post', detail: 'Approved posts and comments', to: '/user/posts' },
]
</script>

<style scoped>
.lb-card {
  border-color: rgb(var(--v-theme-grey200));
}
.lb-earn-emoji {
  font-size: 22px;
}
</style>
