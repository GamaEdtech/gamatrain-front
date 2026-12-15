<template>
  <div class="w-100 d-flex flex-column ga-4">
    <div class="d-flex align-center flex-wrap ga-2">
      <v-btn
        variant="text"
        prepend-icon="md:arrow_back"
        to="/admin/tutorial-videos"
      >
        Videos
      </v-btn>
      <v-spacer />
      <v-chip
        v-if="video"
        :color="videoStatusColor(video.status)"
        variant="flat"
      >
        {{ VIDEO_STATUS_TITLES[video.status] }}
      </v-chip>
    </div>

    <v-progress-linear
      v-if="loading"
      indeterminate
      color="primary"
    />

    <v-alert
      v-else-if="!video"
      type="warning"
      variant="tonal"
    >
      This video was not found.
    </v-alert>

    <v-row v-else>
      <v-col
        cols="12"
        lg="6"
      >
        <v-card
          variant="outlined"
          rounded="lg"
        >
          <v-responsive
            :aspect-ratio="16 / 9"
            class="bg-black"
          >
            <iframe
              v-if="video.status === 'Published' && video.youTubeVideoId"
              :src="`https://www.youtube.com/embed/${video.youTubeVideoId}?rel=0`"
              :title="video.title"
              class="review-frame"
              allow="encrypted-media; picture-in-picture"
              allowfullscreen
            />
            <video
              v-else-if="previewUrl"
              ref="player"
              :src="previewUrl"
              class="review-frame"
              controls
              preload="metadata"
              @error="renewPreview"
            />
            <div
              v-else
              class="d-flex align-center justify-center h-100 text-white text-body-2"
            >
              The file is no longer stored.
            </div>
          </v-responsive>

          <v-card-text class="d-flex flex-column ga-2">
            <div class="text-subtitle-1 font-weight-bold">
              Tutorial {{ video.tutorialId }} · {{ video.tutorialTitle ?? '-' }}
              <v-chip
                v-if="video.tutorialStatus && video.tutorialStatus !== 'Confirmed'"
                size="x-small"
                color="warning"
                class="ml-1"
              >
                not published
              </v-chip>
            </div>
            <div class="d-flex flex-wrap ga-2">
              <v-btn
                size="small"
                variant="tonal"
                prepend-icon="md:open_in_new"
                :href="video.tutorialUrl ?? `/tutorial/${video.tutorialId}`"
                target="_blank"
              >
                Open tutorial
              </v-btn>
              <v-btn
                size="small"
                variant="tonal"
                prepend-icon="md:edit"
                :to="`/admin/tutorials/edit/${video.tutorialId}`"
                target="_blank"
              >
                Edit tutorial
              </v-btn>
              <v-btn
                v-if="video.youTubeUrl"
                size="small"
                variant="tonal"
                color="error"
                prepend-icon="md:smart_display"
                :href="video.youTubeUrl"
                target="_blank"
              >
                On YouTube
              </v-btn>
            </div>

            <v-table density="compact">
              <tbody>
                <tr>
                  <td>Length</td>
                  <td>{{ formatVideoDuration(video.durationSeconds) }}</td>
                </tr>
                <template v-if="video.part">
                  <!-- One part of a series: YouTube gets the parts in order, so a later part waits for the earlier ones. -->
                  <tr>
                    <td>Part</td>
                    <td>{{ video.part.number }} of {{ video.part.count }} · {{ video.part.title ?? '-' }}</td>
                  </tr>
                  <tr v-if="video.part.afterHeading">
                    <td>Shown after</td>
                    <td>{{ video.part.afterHeading }}</td>
                  </tr>
                  <tr v-if="video.part.playlistUrl">
                    <td>Series playlist</td>
                    <td>
                      <a
                        :href="video.part.playlistUrl"
                        target="_blank"
                        rel="noopener"
                      >All parts on YouTube</a>
                      <span v-if="video.status === 'Published' && !video.part.inPlaylist"> (this part not added yet)</span>
                    </td>
                  </tr>
                </template>
                <tr v-if="video.fileSize">
                  <td>File</td>
                  <td>{{ (video.fileSize / 1024 / 1024).toFixed(1) }} MB</td>
                </tr>
                <tr>
                  <td>Uploaded by the bot</td>
                  <td>{{ formatDate(video.creationDate) }}</td>
                </tr>
                <tr v-if="video.reviewDate">
                  <td>Reviewed</td>
                  <td>{{ formatDate(video.reviewDate) }}</td>
                </tr>
                <tr v-if="video.publishDate">
                  <td>On YouTube since</td>
                  <td>{{ formatDate(video.publishDate) }}</td>
                </tr>
                <tr v-if="playlistStatus">
                  <td>Playlist</td>
                  <td>
                    <v-chip
                      size="x-small"
                      :color="playlistStatus.color"
                      :prepend-icon="playlistStatus.icon"
                    >
                      {{ playlistStatus.text }}
                    </v-chip>
                  </td>
                </tr>
              </tbody>
            </v-table>

            <v-alert
              v-if="video.thumbnailError"
              type="warning"
              variant="tonal"
              density="compact"
              :text="`YouTube did not take the cover: ${video.thumbnailError}`"
            />
            <v-alert
              v-if="video.status === 'Published' && video.playlistError"
              type="warning"
              variant="tonal"
              density="compact"
              :text="`Not in its YouTube playlist yet: ${video.playlistError} It is tried again a day later.`"
            />
            <v-alert
              v-if="video.publishError"
              type="error"
              variant="tonal"
              density="compact"
              :text="video.publishError"
            />
            <v-alert
              v-if="video.reviewNote"
              type="info"
              variant="tonal"
              density="compact"
              :text="`Review note: ${video.reviewNote}`"
            />
            <v-alert
              v-if="video.status === 'Published' && video.privacy === 'Private'"
              type="warning"
              variant="tonal"
              density="compact"
              text="Private on YouTube: it is not shown on the tutorial page or posted to Telegram."
            />
          </v-card-text>
        </v-card>

        <v-card
          variant="outlined"
          rounded="lg"
          class="mt-4"
        >
          <v-card-title class="text-subtitle-1 font-weight-bold">
            Cover
          </v-card-title>
          <v-card-subtitle class="text-wrap">
            Shown on YouTube before anyone clicks; set as the video's thumbnail when it is published.
          </v-card-subtitle>
          <v-card-text>
            <v-img
              v-if="video.thumbnailUrl"
              :src="video.thumbnailUrl"
              :aspect-ratio="16 / 9"
              rounded="lg"
              cover
              alt="The video's cover"
            />
            <div
              v-else
              class="text-body-2 text-medium-emphasis"
            >
              No cover: YouTube picks a frame of the video.
            </div>
            <v-file-input
              v-if="can(ADMIN_PERMISSIONS.tutorialVideos.cover) && video.status !== 'Uploading'"
              v-model="coverFile"
              class="mt-3"
              label="Replace the cover (JPEG or PNG, 1280x720, up to 2 MB)"
              accept="image/jpeg,image/png"
              prepend-icon="md:image"
              density="compact"
              variant="outlined"
              :loading="loadingAction"
              :rules="[coverRule]"
              hide-details="auto"
              @update:model-value="uploadCover"
            />
          </v-card-text>
        </v-card>
      </v-col>

      <v-col
        cols="12"
        lg="6"
      >
        <v-card
          variant="outlined"
          rounded="lg"
        >
          <v-card-title class="text-subtitle-1 font-weight-bold">
            What goes to YouTube
          </v-card-title>
          <v-card-text>
            <v-form
              ref="form"
              class="d-flex flex-column ga-3"
              :disabled="video.status === 'Uploading'"
            >
              <v-text-field
                v-model="edit.title"
                label="Title"
                variant="outlined"
                density="compact"
                :counter="VIDEO_TITLE_LENGTH"
                :rules="[rules.required, rules.max(VIDEO_TITLE_LENGTH), rules.noBrackets]"
              />
              <v-textarea
                v-model="edit.description"
                label="Description"
                variant="outlined"
                density="compact"
                rows="8"
                auto-grow
                :counter="VIDEO_DESCRIPTION_LENGTH"
                :rules="[rules.max(VIDEO_DESCRIPTION_LENGTH), rules.noBrackets]"
              />
              <v-combobox
                v-model="edit.tags"
                label="Tags"
                variant="outlined"
                density="compact"
                multiple
                chips
                closable-chips
                :delimiters="[',']"
                :hint="`${videoTagsSize(edit.tags)} / ${VIDEO_TAGS_LENGTH} characters; press Enter or comma after each tag`"
                persistent-hint
                :rules="[rules.tags]"
              />
              <div class="d-flex flex-wrap ga-3">
                <v-select
                  v-model="edit.categoryId"
                  :items="VIDEO_CATEGORIES"
                  item-title="title"
                  item-value="value"
                  label="Category"
                  variant="outlined"
                  density="compact"
                  class="field"
                />
                <v-select
                  v-model="edit.privacy"
                  :items="PRIVACY_ITEMS"
                  item-title="title"
                  item-value="value"
                  label="Privacy"
                  variant="outlined"
                  density="compact"
                  class="field"
                />
                <v-text-field
                  v-model="edit.language"
                  label="Language"
                  variant="outlined"
                  density="compact"
                  class="field"
                  :rules="[rules.language]"
                />
              </div>
              <v-switch
                v-model="edit.madeForKids"
                label="Made for kids (YouTube's audience setting)"
                color="primary"
                density="compact"
                hide-details
              />
            </v-form>
          </v-card-text>

          <v-card-actions class="flex-wrap ga-2 px-4 pb-4">
            <v-btn
              v-if="canApprove"
              color="success"
              variant="flat"
              prepend-icon="md:publish"
              :loading="loadingAction"
              @click="approveVideo"
            >
              Approve and publish
            </v-btn>
            <v-btn
              v-if="canEdit"
              color="primary"
              variant="tonal"
              prepend-icon="md:save"
              :loading="loadingAction"
              @click="saveVideo"
            >
              {{ video.status === 'Published' ? 'Save to YouTube' : 'Save' }}
            </v-btn>
            <v-btn
              v-if="video.status === 'Failed' && can(ADMIN_PERMISSIONS.tutorialVideos.retry)"
              color="info"
              variant="tonal"
              prepend-icon="md:refresh"
              :loading="loadingAction"
              @click="retryVideo"
            >
              Try again
            </v-btn>
            <v-spacer />
            <v-btn
              v-if="(video.status === 'Pending' || video.status === 'Approved') && can(ADMIN_PERMISSIONS.tutorialVideos.reject)"
              color="error"
              variant="tonal"
              prepend-icon="md:block"
              @click="showReject = true"
            >
              Reject
            </v-btn>
            <v-btn
              v-if="video.status !== 'Published' && video.status !== 'Uploading' && can(ADMIN_PERMISSIONS.tutorialVideos.remove)"
              color="error"
              variant="text"
              prepend-icon="md:delete"
              @click="showDelete = true"
            >
              Delete
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog
      v-model="showReject"
      max-width="480"
    >
      <v-card>
        <v-card-title>Reject this video</v-card-title>
        <v-card-text>
          <v-textarea
            v-model="rejectNote"
            label="Why (for the next version)"
            variant="outlined"
            rows="3"
            counter="1000"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="showReject = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="error"
            variant="flat"
            :loading="loadingAction"
            @click="rejectVideo"
          >
            Reject
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <admin-common-delete-modal
      v-model="showDelete"
      :loading="loadingAction"
      @confirm="deleteVideo"
    />
  </div>
</template>

<script setup lang="ts">
import type { AdminTutorialVideoDTO, AdminTutorialVideoEditDTO, VideoPrivacy } from '@/types'
import { ADMIN_PERMISSIONS } from '~/constants'
import {
  VIDEO_STATUS_TITLES,
  VIDEO_CATEGORIES,
  VIDEO_DESCRIPTION_LENGTH,
  VIDEO_TAGS_LENGTH,
  VIDEO_TITLE_LENGTH,
  formatVideoDuration,
  hasAngleBrackets,
  videoStatusColor,
  videoTagsSize,
} from '~/utils/tutorialVideo'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

useHead({ title: 'Review tutorial video' })

const PRIVACY_ITEMS: { title: string, value: VideoPrivacy }[] = [
  { title: 'Public', value: 'Public' },
  { title: 'Unlisted (link only)', value: 'Unlisted' },
  { title: 'Private', value: 'Private' },
]

const route = useRoute()
const router = useRouter()
const { can } = useAdminAccess()
const { loadingAction, getVideo, save, approve, reject, retry, replaceCover, remove } = useTutorialVideoAdmin()

const MAX_COVER_BYTES = 2 * 1024 * 1024
const coverFile = ref<File | null>(null)
const coverRule = (value: File | File[] | null) => {
  const file = Array.isArray(value) ? value[0] : value
  return !file || file.size <= MAX_COVER_BYTES || 'The cover must be at most 2 MB.'
}
const uploadCover = async (value: File | File[] | null) => {
  const file = Array.isArray(value) ? value[0] : value
  if (!file || !video.value || file.size > MAX_COVER_BYTES) return
  if (await replaceCover(id, file, video.value.status === 'Published')) await load()
  coverFile.value = null
}

const id = Number(route.params.id)
const video = ref<AdminTutorialVideoDTO | null>(null)
const previewUrl = ref<string | null>(null)
const loading = ref(true)
const player = ref<HTMLVideoElement | null>(null)
const form = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const showReject = ref(false)
const rejectNote = ref('')
const showDelete = ref(false)
const edit = reactive<AdminTutorialVideoEditDTO>({
  title: '',
  description: '',
  tags: [],
  categoryId: '27',
  privacy: 'Public',
  madeForKids: false,
  language: 'en',
})

// The subject playlist (backend job, every 10 minutes): only public published videos of a placed tutorial go in.
const playlistStatus = computed(() => {
  const v = video.value
  if (!v || v.status !== 'Published' || v.inPlaylist === undefined) return null
  if (v.inPlaylist) return { text: 'In its subject\'s playlist', color: 'success', icon: 'md:playlist_add_check' }
  if (v.privacy !== 'Public') return { text: 'Only public videos go into playlists', color: undefined, icon: 'md:playlist_remove' }
  if (v.playlistError) return { text: 'Not added yet', color: 'warning', icon: 'md:playlist_remove' }
  return { text: 'Waiting to be added', color: 'info', icon: 'md:schedule' }
})
const canApprove = computed(() => (video.value?.status === 'Pending' || video.value?.status === 'Rejected') && can(ADMIN_PERMISSIONS.tutorialVideos.approve))
const canEdit = computed(() => video.value && video.value.status !== 'Uploading' && can(ADMIN_PERMISSIONS.tutorialVideos.update))

const rules = {
  required: (v: string) => Boolean(v?.trim()) || 'Required',
  max: (length: number) => (v: string) => (v ?? '').length <= length || `At most ${length} characters`,
  noBrackets: (v: string) => !hasAngleBrackets(v) || 'YouTube refuses < and >',
  tags: (v: string[]) => {
    if ((v ?? []).some(t => t.includes(',') || hasAngleBrackets(t))) return 'No commas, < or > in a tag'
    return videoTagsSize(v ?? []) <= VIDEO_TAGS_LENGTH || `At most ${VIDEO_TAGS_LENGTH} characters together`
  },
  language: (v: string) => /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(v ?? '') || 'A language code such as en or en-GB',
}

const formatDate = (value: string) => new Date(value).toLocaleString()

const load = async () => {
  loading.value = true
  video.value = await getVideo(id)
  previewUrl.value = video.value?.previewUrl ?? null
  if (video.value) {
    Object.assign(edit, {
      title: video.value.title ?? '',
      description: video.value.description ?? '',
      tags: [...video.value.tags],
      categoryId: video.value.categoryId ?? '27',
      privacy: video.value.privacy ?? 'Public',
      madeForKids: video.value.madeForKids,
      language: video.value.language ?? 'en',
    })
  }
  loading.value = false
}

// The signed link works a few minutes; when it runs out mid-review, get a new one and carry on from the same moment.
let renewing = false
const renewPreview = async () => {
  if (renewing) return
  renewing = true
  const at = player.value?.currentTime ?? 0
  const fresh = await getVideo(id)
  if (fresh?.previewUrl && fresh.previewUrl !== previewUrl.value) {
    previewUrl.value = fresh.previewUrl
    await nextTick()
    if (player.value) player.value.currentTime = at
  }
  renewing = false
}

const payload = (): AdminTutorialVideoEditDTO => ({
  ...edit,
  title: edit.title.trim(),
  description: edit.description.trim(),
  tags: edit.tags.map(t => t.trim()).filter(Boolean),
})

const valid = async () => (await form.value?.validate())?.valid ?? false

const saveVideo = async () => {
  if (!video.value || !await valid()) return
  if (await save(id, payload(), video.value.status === 'Published')) await load()
}

const approveVideo = async () => {
  if (!await valid()) return
  if (await approve(id, payload())) await load()
}

const rejectVideo = async () => {
  if (await reject(id, rejectNote.value.trim())) {
    showReject.value = false
    await load()
  }
}

const retryVideo = async () => {
  if (await retry(id)) await load()
}

const deleteVideo = async () => {
  if (await remove(id)) {
    showDelete.value = false
    await router.push('/admin/tutorial-videos')
  }
}

onMounted(load)
</script>

<style scoped>
.review-frame {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}

.field {
  min-width: 160px;
  flex: 1;
}
</style>
