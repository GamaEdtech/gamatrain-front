<template>
  <v-card
    class="tutorial-video w-100"
    variant="flat"
    rounded="lg"
  >
    <v-card-title class="px-0 text-h6 font-weight-bold">
      Watch the lesson
    </v-card-title>

    <v-responsive
      :aspect-ratio="16 / 9"
      class="rounded-lg overflow-hidden bg-black"
    >
      <!-- The player loads only on click: the page stays light and YouTube sets no cookies before the student asks. -->
      <iframe
        v-if="playing"
        :src="playerUrl"
        :title="video.title"
        class="tutorial-video__frame"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      />
      <v-img
        v-else
        :src="video.thumbnailUrl"
        :alt="video.title"
        cover
        class="h-100 cursor-pointer"
        @click="playing = true"
      >
        <div class="d-flex align-center justify-center h-100">
          <v-btn
            icon
            size="x-large"
            color="error"
            elevation="4"
            :aria-label="`Play video: ${video.title}`"
            @click.stop="playing = true"
          >
            <v-icon size="40">
              md:play_arrow
            </v-icon>
          </v-btn>
        </div>
      </v-img>
    </v-responsive>

    <div class="d-flex align-center flex-wrap ga-2 pt-2">
      <v-card-subtitle class="px-0 text-wrap flex-grow-1">
        {{ video.title }}
      </v-card-subtitle>
      <!-- YouTube sometimes asks viewers on a VPN or shared network to sign in before an embed plays; this always works. -->
      <v-btn
        :href="watchUrl"
        target="_blank"
        rel="noopener"
        variant="text"
        color="error"
        size="small"
        prepend-icon="md:open_in_new"
      >
        Watch on YouTube
      </v-btn>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { TutorialVideoDTO } from '@/types'

const props = defineProps<{ video: TutorialVideoDTO }>()

const playing = ref(false)

const videoId = computed(() => encodeURIComponent(props.video.youtubeId))
// The normal embed, not youtube-nocookie: nocookie never sends the viewer's YouTube sign-in, so YouTube shows its
// "confirm you're not a bot" wall far more often. The player still loads only after the click.
const playerUrl = computed(() => `https://www.youtube.com/embed/${videoId.value}?autoplay=1&rel=0`)
const watchUrl = computed(() => `https://www.youtube.com/watch?v=${videoId.value}`)
</script>

<style scoped>
.tutorial-video__frame {
  width: 100%;
  height: 100%;
  border: 0;
}
</style>
