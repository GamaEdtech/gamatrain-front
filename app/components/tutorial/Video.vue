<template>
  <v-card
    :id="anchorId"
    class="tutorial-video w-100"
    variant="flat"
    rounded="lg"
  >
    <!-- A part of a series sits after the section it covers: "watch to review". -->
    <div
      v-if="isPart"
      class="d-flex align-center ga-2 text-primary text-body-2 font-weight-bold mb-2"
    >
      <v-icon size="18">
        md:smart_display
      </v-icon>
      End of part {{ video.part }} · watch to review
      <v-divider class="flex-grow-1" />
    </div>
    <v-card-title
      v-else
      class="px-0 text-h6 font-weight-bold"
    >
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
        :src="poster"
        :alt="video.title"
        cover
        class="h-100 cursor-pointer"
        @click="play"
        @error="posterFailed = true"
      >
        <div class="d-flex align-center justify-center h-100">
          <v-btn
            icon
            size="x-large"
            color="error"
            elevation="4"
            :aria-label="`Play video: ${video.title}`"
            @click.stop="play"
          >
            <v-icon size="40">
              md:play_arrow
            </v-icon>
          </v-btn>
        </div>
      </v-img>
    </v-responsive>

    <div class="d-flex align-center flex-wrap ga-2 pt-2">
      <div class="flex-grow-1">
        <v-chip
          v-if="isPart"
          size="small"
          color="primary"
          variant="tonal"
          class="mb-1"
        >
          Part {{ video.part }} of {{ video.partCount }}
        </v-chip>
        <v-card-subtitle class="px-0 text-wrap opacity-100 text-high-emphasis">
          {{ isPart && video.partTitle ? video.partTitle : video.title }}
        </v-card-subtitle>
        <div
          v-if="next"
          class="text-caption text-medium-emphasis"
        >
          Next: Part {{ next.part }} · {{ next.partTitle || next.title }} ↓
        </div>
      </div>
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

const props = defineProps<{
  video: TutorialVideoDTO
  // The series' next part, when this is a part and another one follows.
  next?: TutorialVideoDTO | null
}>()

const emit = defineEmits<{ play: [youtubeId: string] }>()

const playing = ref(false)
const isPart = computed(() => props.video.part != null && props.video.partCount != null)

// The series list at the top links here.
const anchorId = computed(() => (isPart.value ? `video-part-${props.video.part}` : undefined))

const videoId = computed(() => encodeURIComponent(props.video.youtubeId))
// The normal embed, not youtube-nocookie: nocookie never sends the viewer's YouTube sign-in, so YouTube shows its
// "confirm you're not a bot" wall far more often. The player still loads only after the click.
const playerUrl = computed(() => `https://www.youtube.com/embed/${videoId.value}?autoplay=1&rel=0`)
const watchUrl = computed(() => `https://www.youtube.com/watch?v=${videoId.value}`)

// YouTube's 16:9 picture: hqdefault (the API's thumbnail) is 4:3 with black bars above and below the frame. hq720 exists
// for nearly every video; mqdefault (small, 16:9) when it doesn't.
const posterFailed = ref(false)
const poster = computed(() => `https://i.ytimg.com/vi/${videoId.value}/${posterFailed.value ? 'mqdefault' : 'hq720'}.jpg`)

const play = () => {
  playing.value = true
  emit('play', props.video.youtubeId)
}
</script>

<style scoped>
.tutorial-video__frame {
  width: 100%;
  height: 100%;
  border: 0;
}
</style>
