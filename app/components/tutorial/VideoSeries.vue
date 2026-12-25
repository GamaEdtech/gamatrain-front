<template>
  <!-- A series' parts at the top of the page: each jumps to its video, which sits after the section it covers. -->
  <v-card
    class="tutorial-video-series w-100"
    variant="outlined"
    rounded="lg"
  >
    <v-card-title class="d-flex align-center flex-wrap ga-2 text-subtitle-1 font-weight-bold">
      <v-icon
        size="20"
        color="primary"
      >
        md:smart_display
      </v-icon>
      Video lessons
      <span class="text-body-2 text-medium-emphasis">
        · {{ videos.length }} parts · {{ totalMinutes }} min
      </span>
      <v-spacer />
      <v-btn
        v-if="playlistUrl"
        :href="playlistUrl"
        target="_blank"
        rel="noopener"
        variant="text"
        color="error"
        size="small"
        prepend-icon="md:playlist_play"
      >
        Playlist on YouTube
      </v-btn>
    </v-card-title>

    <v-slide-group
      class="px-2 pb-3"
      show-arrows
    >
      <v-slide-group-item
        v-for="(video, i) in videos"
        :key="video.youtubeId"
      >
        <v-card
          :color="watched.has(video.youtubeId) ? 'success' : undefined"
          :variant="watched.has(video.youtubeId) ? 'tonal' : 'outlined'"
          class="ma-1 d-flex align-center ga-2 pa-2 tutorial-video-series__part"
          rounded="lg"
          :href="`#video-part-${video.part ?? i + 1}`"
          @click.prevent="jump(video.part ?? i + 1)"
        >
          <v-img
            :src="video.thumbnailUrl"
            :alt="video.partTitle || video.title"
            width="80"
            height="45"
            cover
            class="rounded flex-grow-0"
          >
            <span class="tutorial-video-series__time text-caption bg-black text-white">{{ formatVideoDuration(isoDurationSeconds(video.duration)) }}</span>
          </v-img>
          <div class="text-body-2 font-weight-bold text-high-emphasis">
            {{ video.part ?? i + 1 }} · {{ video.partTitle || video.title }}
            <div
              v-if="watched.has(video.youtubeId)"
              class="text-caption text-success"
            >
              ✓ Watched
            </div>
          </div>
        </v-card>
      </v-slide-group-item>
    </v-slide-group>
  </v-card>
</template>

<script setup lang="ts">
import type { TutorialVideoDTO } from '@/types'

const props = defineProps<{ videos: TutorialVideoDTO[] }>()

const { watched } = useWatchedVideos()

const totalMinutes = computed(() => Math.max(1, Math.round(props.videos.reduce((sum, v) => sum + isoDurationSeconds(v.duration), 0) / 60)))
const playlistUrl = computed(() => props.videos.find(v => v.playlistUrl)?.playlistUrl ?? null)

const jump = (part: number) => {
  document.getElementById(`video-part-${part}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}
</script>

<style scoped>
.tutorial-video-series__part {
  width: 260px;
}

.tutorial-video-series__time {
  position: absolute;
  right: 2px;
  bottom: 2px;
  padding: 0 4px;
  border-radius: 3px;
  opacity: 0.85;
}
</style>
