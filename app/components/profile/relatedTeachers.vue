<template>
  <section class="bg-grey50 pa-4 pa-sm-6">
    <div class="d-flex flex-column flex-sm-row align-sm-end justify-space-between ga-3 mb-5">
      <div>
        <span class="text-caption font-weight-bold text-primaryStrong text-uppercase">Teachers you may know</span>
        <h2 class="text-h6 text-sm-h4 font-weight-bold text-grey900 mt-1">
          Related teachers
        </h2>
        <p class="text-body-1 text-grey500 mt-1">
          Discover recently active teachers from the same board.
        </p>
      </div>
      <v-btn
        to="/teacher"
        variant="text"
        color="info"
        class="align-self-start align-self-sm-auto"
      >
        Browse all teachers
        <v-icon
          icon="md:arrow_forward"
          end
          size="18"
        />
      </v-btn>
    </div>

    <v-slide-group show-arrows>
      <template #prev>
        <v-btn
          icon="md:chevron_left"
          color="surface"
          variant="flat"
          size="small"
          class="border-sm border-opacity-100 border-grey200"
          aria-label="Previous related teachers"
        />
      </template>

      <template #next>
        <v-btn
          icon="md:chevron_right"
          color="surface"
          variant="flat"
          size="small"
          class="border-sm border-opacity-100 border-grey200"
          aria-label="Next related teachers"
        />
      </template>

      <v-slide-group-item
        v-for="teacher in [...teachers, ...teachers, ...teachers, ...teachers, ...teachers, ...teachers, ...teachers, ...teachers]"
        :key="teacher.handle"
      >
        <v-sheet
          width="240"
          color="transparent"
          class="flex-shrink-0 pa-2"
        >
          <TeachersCard :teacher="teacher" />
        </v-sheet>
      </v-slide-group-item>
    </v-slide-group>
  </section>
</template>

<script setup lang="ts">
import type { TeacherProfileDTO } from '@/types'

defineProps<{
  teachers: TeacherProfileDTO[]
}>()
</script>
