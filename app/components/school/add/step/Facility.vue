<template>
  <div
    class="w-100 d-flex flex-column align-center justify-space-between ga-1 max-width-container"
  >
    <div class="w-100 d-flex flex-column align-center justify-start ga-2">
      <div class="w-100 text-h6 font-weight-regular text-grey500">
        School Facilities
      </div>

      <div class="w-100 d-flex flex-wrap">
        <template v-for="loader in 6">
          <div
            v-if="isLoadingTag"
            :key="loader"
            class="w-100 w-sm-50 d-flex align-center pt-6 pb-6 ga-2"
          >
            <v-skeleton-loader
              width="48"
              height="48"
              class="bg-transparent rounded-circle"
            />

            <v-skeleton-loader
              width="90"
              height="16"
              class="bg-transparent rounded-lg"
            />
          </div>
        </template>
        <template v-if="!isLoadingTag">
          <div
            v-for="(tag, index) in tags"
            :key="index"
            class="w-100 w-sm-50 d-flex align-center pt-6 pb-6 ga-2"
            @click="chooseTag(tag)"
          >
            <v-btn
              icon
              flat
              :color="selectedTags.includes(tag.id) ? 'grey700' : 'grey200'"
              width="48"
              height="48"
            >
              <v-icon
                size="x-large"
                :color="selectedTags.includes(tag.id) ? 'grey200' : 'grey700'"
              >
                mdfull:{{ tag.icon }}
              </v-icon>
            </v-btn>
            <span class="font-weight-bold text-body-1 text-grey900">{{
              tag.name
            }}</span>
          </div>
        </template>
      </div>

      <div class="w-100 d-flex flex-wrap">
        <span class="w-100 text-h6 font-weight-regular text-grey500">Boards</span>
        <div
          v-if="isLoadingBoard"
          class="w-100 d-flex flex-wrap align-center my-6 ga-2"
        >
          <v-skeleton-loader
            v-for="size in sizeSkeletonBoard"
            :key="size"
            :width="size"
            height="48"
            class="bg-transparent rounded-lg"
          />
        </div>
        <template v-else>
          <div
            class="w-100 d-flex flex-wrap align-center my-6 ga-2"
          >
            <v-btn
              v-for="(board, index) in boards"
              :key="index"
              flat
              :color="selectedBoards.includes(board.code) ? 'grey700' : 'grey200'"
              height="48"
              rounded="lg"
              @click="chooseBoard(board)"
            >
              <img
                v-if="board.icon"
                :src="`/images/boards/${board.icon}.svg`"
                :alt="board.title"
                width="26"
                height="26"
                class="mr-1"
              >
              <span :class="`font-weight-bold text-body-1 ${selectedBoards.includes(board.code) ? 'text-grey200' : 'text-grey700'}`">{{
                board.title
              }}</span>
            </v-btn>
          </div>
        </template>
      </div>

      <div class="w-100 d-flex flex-column align-start justify-start ga-1">
        <div
          class="d-flex align-center justify-center w-100 container-image-school rounded-lg mt-2 ml-2"
        >
          <template v-if="schoolImage">
            <div
              class="w-100 h-100 d-flex align-center justify-center position-relative"
            >
              <img
                class="w-100 h-100 rounded-lg"
                :src="previewImageSchool"
                alt="School image Preview"
              >
              <div
                class="upload-overlay w-100 h-100 d-flex align-center justify-center rounded-lg position-absolute px-3"
              >
                <v-btn
                  icon
                  color="error"
                  size="small"
                  @click="clearImageSchool"
                >
                  <v-icon size="x-large">
                    md:delete_forever
                  </v-icon>
                </v-btn>
              </div>
            </div>
          </template>
          <template v-else>
            <div
              class="w-100 h-100 d-flex flex-column align-center justify-center pointer"
              @click="openSchoolImgInput"
            >
              <v-icon
                size="x-large"
                class="text-info mb-4"
              >
                md:cloud_upload
              </v-icon>
              <div class="text-body-1 font-weight-bold text-info">
                Upload Image
              </div>
              <div
                class="text-caption font-weight-normal text-center mt-2 text-grey400"
              >
                Accepted formats: JPG, PNG, WebP
              </div>
            </div>
          </template>
        </div>

        <v-file-input
          ref="schoolImgRef"
          class="d-none"
          accept="image/jpeg, image/png, image/jpg, image/webp"
          hide-details
          @update:model-value="validateAndProcessImage"
        />
        <common-cropper-dialog
          v-model="showCropperDialog"
          :file-url="cropFileUrl"
          @cropped-data="croppedData"
        />
      </div>
    </div>

    <div class="w-100 d-flex align-center justify-center ga-3 mt-6">
      <v-btn
        size="x-small"
        variant="text"
        class="text-body-1"
        @click="cancel"
      >
        Cancel
      </v-btn>
      <v-btn
        icon
        color="secondary"
        height="40"
        width="40"
        flat
        @click="preStep"
      >
        <v-icon size="x-large">
          md:arrow_back
        </v-icon>
      </v-btn>
      <v-btn
        color="primary"
        flat
        rounded="xl"
        height="40"
        max-width="180"
        class="w-100 text-body-1"
        :disabled="!isFormValid"
        @click="submitForm"
      >
        Confirm
      </v-btn>
    </div>
  </div>
</template>

<script setup>
const nuxtApp = useNuxtApp()
const router = useRouter()

const emit = defineEmits(['nextStep', 'prevStep'])

const { loadingGetData: isLoadingBoard, data: boards, getData: getBoards } = useBoard()

onMounted(async () => {
  await Promise.allSettled([
    getTags(),
    getBoards(),
  ])
})

const sizeSkeletonBoard = [100, 110, 90, 120, 90, 84]
const isLoadingTag = ref(true)
const selectedTags = ref([])
const tags = ref([])

const getTags = async () => {
  try {
    isLoadingTag.value = true
    const endpoint = '/api/v2/tags/School'
    const response = await useApiService.get(endpoint, undefined, { public: true })
    tags.value = response.data
  }
  catch (err) {
    console.error('Error fetching location data:', err)
  }
  finally {
    isLoadingTag.value = false
  }
}

const chooseTag = (tag) => {
  if (selectedTags.value.includes(tag.id)) {
    selectedTags.value = selectedTags.value.filter(id => id !== tag.id)
  }
  else {
    selectedTags.value.push(tag.id)
  }
}

const selectedBoards = ref([])

// Boards are picked by their code (the lookup id the curriculum model and the rest of the site use).
const chooseBoard = (board) => {
  if (selectedBoards.value.includes(board.code)) {
    selectedBoards.value = selectedBoards.value.filter(code => code !== board.code)
  }
  else {
    selectedBoards.value.push(board.code)
  }
}

const schoolImage = ref(null)
const schoolImgRef = ref(null)
const previewImageSchool = ref(null)

const showCropperDialog = ref(false)
const cropFileUrl = ref('')

const croppedData = (data) => {
  showCropperDialog.value = false
  const timestamp = new Date().getTime()
  const fileType = 'image/webp'
  const fileExt = 'webp'
  const filename = `image_${timestamp}.${fileExt}`
  const file = new File([data], filename, { type: fileType })
  schoolImage.value = file
  previewImageSchool.value = URL.createObjectURL(file)
}

const validateAndProcessImage = (file) => {
  if (!file) return
  const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp']

  if (!validTypes.includes(file.type)) {
    nuxtApp.$toast?.error(
      'Invalid file type. Please use JPG, PNG or WebP images.',
    )
    schoolImage.value = null
    return
  }
  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    nuxtApp.$toast?.error('File too large. Maximum size is 5MB.')
    schoolImage.value = null
    return
  }
  cropFileUrl.value = URL.createObjectURL(file)
  showCropperDialog.value = true
}
const openSchoolImgInput = () => {
  if (schoolImgRef.value) {
    schoolImgRef.value.click()
  }
}
const clearImageSchool = () => {
  schoolImage.value = null
  previewImageSchool.value = null
}

const isFormValid = computed(() => {
  return true
  // return schoolImage.value != null
})
const submitForm = () => {
  if (isFormValid.value) {
    const facilityStepInfo = {
      tags: [...selectedTags.value],
      file: schoolImage.value,
      BoardCodes: [...selectedBoards.value],
    }
    emit('nextStep', facilityStepInfo)
  }
}

const preStep = () => {
  emit('prevStep')
}

const cancel = () => {
  router.push('/school')
}
</script>

<style scoped>
.max-width-container {
  max-width: 500px;
}
.container-image-school {
  max-width: 260px;
  height: 180px;
  background-color: rgb(var(--v-theme-grey200));
}
.upload-overlay {
  background-color: rgba(var(--v-theme-inverseSurfaceStrong), 0.4);
}
</style>
