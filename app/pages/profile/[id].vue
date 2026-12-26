<template>
  <v-container
    v-if="contentData"
    class="d-flex flex-column ga-2 mt-16"
  >
    <profile-header
      :data="contentData"
      :is-editable="isEditable"
      :visibility="user?.profileVisibility"
      :default-bio="DEFAULT_BIO"
      class="box-shadow-div rounded-b-lg"
      @edit-bio="showBioModal = true"
      @edit-privacy="showPrivacyModal = true"
      @edit-personal="showPersonalModal = true"
      @edit-status="showStatusModal = true"
    />
    <profile-skills
      class="box-shadow-div rounded-lg"
      :data="contentData.skills"
      :is-editable="isEditable"
      @edit-skill="showSkillsModal = true"
    />
    <profile-experience
      :data="contentData.experiences"
      :is-editable="isEditable"
      class="box-shadow-div rounded-lg"
      @add="showExperienceModal = true"
      @delete="deleteExperience"
      @edit="editExperience"
    />
    <profile-published-content
      v-if="publishedContentData && publishedContentData.totalRecordsCount > 0"
      :data="publishedContentData"
      class="box-shadow-div rounded-lg"
    />
    <!-- <profile-education class="box-shadow-div" /> -->

    <profile-related-teachers
      v-if="relatedTeachersData?.teachers.length"
      :teachers="relatedTeachersData.teachers"
      class="box-shadow-div rounded-lg mb-8"
    />

    <lazy-common-modal-base
      v-model:show-dialog="showBioModal"
      title="Biography"
    >
      <lazy-profile-modal-biography
        :bio="contentData.biography ? contentData.biography : DEFAULT_BIO"
        @close="showBioModal = false"
        @success="changeBioSuccessfully"
      />
    </lazy-common-modal-base>

    <lazy-common-modal-base
      v-model:show-dialog="showPrivacyModal"
      title="Privacy"
    >
      <lazy-profile-modal-privacy
        :privacy="user?.profileVisibility!"
        @close="showPrivacyModal = false"
        @success="changePrivacySuccessfully"
      />
    </lazy-common-modal-base>

    <lazy-common-modal-base
      v-model:show-dialog="showStatusModal"
      title="Status"
    >
      <lazy-profile-modal-current-status
        :status="contentData.currentStatusSentence ?? ''"
        @close="showStatusModal = false"
        @success="changeCurrentStatusSuccessfully"
      />
    </lazy-common-modal-base>

    <lazy-common-modal-base
      v-model:show-dialog="showPersonalModal"
      title="Profile"
    >
      <lazy-profile-modal-personal
        :data="user"
        @close="showPersonalModal = false"
        @success="changePersonalSuccessfully"
      />
    </lazy-common-modal-base>

    <lazy-common-modal-base
      v-model:show-dialog="showSkillsModal"
      title="Skill"
    >
      <lazy-profile-modal-skills
        :skills="contentData.skills"
        @close="showSkillsModal = false"
        @success="changeSkillsSuccessfully"
      />
    </lazy-common-modal-base>

    <lazy-common-modal-base
      v-model:show-dialog="showExperienceModal"
      title="Experience"
      @update:show-dialog="closeExperienceModal"
    >
      <lazy-profile-modal-experience
        :experience="selectedExperienceForEdit"
        @close="closeExperienceModal(false)"
        @success="changeExperienceSuccessfully"
        @edit-success="editExperienceSuccessfully"
      />
    </lazy-common-modal-base>

    <lazy-common-modal-base
      v-model:show-dialog="showDeleteExperienceModal"
      title="Delete"
    >
      <lazy-profile-modal-experience-delete
        :id="selectedExperienceForDelete"
        @success="deleteExperienceSuccessfully"
      />
    </lazy-common-modal-base>
  </v-container>
</template>

<script setup lang="ts">
import type {
  ApiResult,
  AppError,
  ProfileDTO,
  EditProfileDTO,
  ProfileVisibility,
  User,
  ExperienceDTO,
} from '@/types'

const route = useRoute()
const router = useRouter()
const requestURL = useRequestURL()
const { getItemById } = useProfile()
const { getData: getProfileContent } = useProfileContent()
const { getData: getRelatedTeachers } = useRelatedTeachers()
const { user, setUser } = useUser()

const { data: contentData } = await useAsyncData(
  `profile-${route.params.id}`,
  async () => {
    try {
      const response = await getItemById(route.params.id as string) as ApiResult<ProfileDTO>

      if (response.data) {
        return response.data
      }
      else {
        showError({
          statusCode: 404,
          statusMessage: 'Page Not Founded!',
        })
        return null
      }
    }
    catch (e: unknown) {
      showError({
        statusCode: 404,
        statusMessage: 'Page Not Founded!',
      })
      const error = e as AppError
      if (error?.status === 404) {
        router.push('/search/past-papers')
      }
      throw error
    }
  },
)

// The API resolves a profile by any path that starts with its id ("/profile/14", "/profile/14-Old-Name"), and each
// used to declare itself canonical. Only the handle the API names is; every other path 301s to it (the same rules
// as useCanonicalContentPath, which covers the /{type}/{id}/{slug} pages).
const canonicalHandle = contentData.value?.handle || String(route.params.id)
if (
  contentData.value?.handle
  && (route.params.id !== canonicalHandle || route.path.endsWith('/'))
  && !/[/?#%]/.test(canonicalHandle)
) {
  await navigateTo({ path: `/profile/${canonicalHandle}`, hash: route.hash }, { redirectCode: 301, replace: true })
}

const { data: profileSectionsData } = await useAsyncData(
  `profile-sections-${canonicalHandle}`,
  async () => {
    if (!contentData.value) {
      return {
        publishedContent: null,
        relatedTeachers: null,
      }
    }

    const [contentResult, teachersResult] = await Promise.allSettled([
      getProfileContent(canonicalHandle),
      getRelatedTeachers(canonicalHandle),
    ])

    return {
      publishedContent: contentResult.status === 'fulfilled' && contentResult.value.succeeded
        ? contentResult.value.data
        : null,
      relatedTeachers: teachersResult.status === 'fulfilled' && teachersResult.value.succeeded
        ? teachersResult.value.data
        : null,
    }
  },
)

const publishedContentData = computed(() => profileSectionsData.value?.publishedContent ?? null)
const relatedTeachersData = computed(() => profileSectionsData.value?.relatedTeachers ?? null)

const isEditable = computed(() => {
  return user.value?.handle === route.params.id
})

const getAbsoluteUrl = (path: string) => {
  if (path.startsWith('http://') || path.startsWith('https://'))
    return path

  return `${requestURL.protocol}//${requestURL.host}${path}`
}

useHead(() => {
  const profile = contentData.value
  const handle = canonicalHandle
  const fullName = profile
    ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim()
    : handle
  const pageTitle = fullName
    ? `${fullName} | GamaTrain Profile`
    : 'GamaTrain Profile'
  const pageDescribe = profile?.biography
    || profile?.currentStatusSentence
    || `View ${fullName || handle}'s profile, skills, and learning experience on GamaTrain.`
  const canonical = `https://${requestURL.host}/profile/${handle}`
  const ogImage = getAbsoluteUrl(
    profile?.avatarUri || '/images/default-user.svg',
  )
  // A ProfilePage around the Person is what Google reads as a profile (the "Profile page" rich result);
  // a bare Person isn't picked up.
  const fullSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${canonical}#webpage`,
    'url': canonical,
    'name': pageTitle,
    'isPartOf': { '@id': WEBSITE_ID },
    'mainEntity': {
      '@type': 'Person',
      '@id': `${canonical}#person`,
      'name': fullName || handle,
      'alternateName': handle,
      'url': canonical,
      // Only the person's own photo and words; the default picture and the made-up description say nothing about them.
      ...(profile?.avatarUri && { image: ogImage }),
      ...((profile?.biography || profile?.currentStatusSentence) && { description: pageDescribe }),
      ...(profile?.skills?.length && { knowsAbout: profile.skills }),
      'affiliation': {
        '@type': 'Organization',
        'name': 'GamaTrain',
      },
    },
  }

  return {
    title: pageTitle,
    meta: [
      {
        name: 'apple-mobile-web-app-title',
        content: pageTitle,
      },
      {
        name: 'og:title',
        content: pageTitle,
      },
      {
        name: 'og:site_name',
        content: 'GamaTrain',
      },
      {
        name: 'description',
        content: pageDescribe,
      },
      {
        name: 'og:description',
        content: pageDescribe,
      },
      {
        property: 'og:image',
        content: ogImage,
      },
      {
        name: 'twitter:card',
        content: 'summary_large_image',
      },
      {
        name: 'twitter:title',
        content: pageTitle,
      },
      {
        name: 'twitter:description',
        content: pageDescribe,
      },
      {
        name: 'twitter:image',
        content: ogImage,
      },
    ],
    script: [
      {
        key: 'json-ld-schema',
        type: 'application/ld+json',
        innerHTML: JSON.stringify(fullSchema),
      },
    ],
    link: [
      {
        rel: 'canonical',
        href: canonical,
      },
    ],
  }
})

const showBioModal = ref(false)
const DEFAULT_BIO = 'I’m Growing with Gama 🚀'
const showPrivacyModal = ref(false)
const showStatusModal = ref(false)
const showPersonalModal = ref(false)
const showSkillsModal = ref(false)
const showExperienceModal = ref(false)
const showDeleteExperienceModal = ref(false)
const selectedExperienceForDelete = ref('')
const selectedExperienceForEdit = ref()

const changeBioSuccessfully = (data: EditProfileDTO) => {
  if (!contentData.value)
    return
  contentData.value = {
    ...contentData.value,
    biography: data.biography!,
  }
}

const changePrivacySuccessfully = (data: EditProfileDTO) => {
  if (!contentData.value)
    return

  const newUser = {
    ...user.value,
    profileVisibility: data.profileVisibility as ProfileVisibility,
  } as User
  setUser(newUser)
}

const changeCurrentStatusSuccessfully = (data: EditProfileDTO) => {
  if (!contentData.value)
    return

  contentData.value = {
    ...contentData.value,
    currentStatusSentence: data.currentStatusSentence!,
  }
}

const changePersonalSuccessfully = (data: EditProfileDTO) => {
  if (!contentData.value || !user.value)
    return
  const previousHandle = user.value.handle

  const newUser: User = {
    ...user.value,
    firstName: data.firstName ?? user.value.firstName,
    lastName: data.lastName ?? user.value.lastName,
    handle: data.handle ?? user.value.handle,
    countryId: data.countryId ?? user.value.countryId,
    stateId: data.stateId ?? user.value.stateId,
    cityId: data.cityId ?? user.value.cityId,
    schoolId: data.schoolId ?? user.value.schoolId,
    board: data.board ?? user.value.board,
    grade: data.grade ?? user.value.grade,
    gender: data.gender ?? user.value.gender,
    avatarUri: data.avatar
      ? URL.createObjectURL(data.avatar)
      : user.value.avatarUri,
  }
  setUser(newUser)

  if (data.handle && data.handle !== previousHandle) {
    router.push(`/profile/${data.handle}`)
  }

  contentData.value = {
    ...contentData.value,
    firstName:
      data.firstName ?? contentData.value.firstName,
    lastName:
      data.lastName ?? contentData.value.lastName,
    avatarUri: data.avatar
      ? URL.createObjectURL(data.avatar)
      : contentData.value.avatarUri,
  }
}

const changeSkillsSuccessfully = (data: EditProfileDTO) => {
  if (!contentData.value)
    return
  contentData.value = {
    ...contentData.value,
    skills: data.skills!,
  }
}

const changeExperienceSuccessfully = (data: ExperienceDTO) => {
  if (!contentData.value)
    return
  contentData.value = {
    ...contentData.value,
    experiences: [...contentData.value.experiences, data],
  }
}

const editExperienceSuccessfully = (data: ExperienceDTO) => {
  if (!contentData.value)
    return

  contentData.value = {
    ...contentData.value,
    experiences: contentData.value.experiences.map(item =>
      item.id === data.id
        ? data
        : item,
    ),
  }
}

const editExperience = (experience: ExperienceDTO) => {
  selectedExperienceForEdit.value = experience
  showExperienceModal.value = true
}

const deleteExperience = (id: number) => {
  selectedExperienceForDelete.value = id.toString()
  showDeleteExperienceModal.value = true
}

const deleteExperienceSuccessfully = () => {
  if (!contentData.value)
    return

  contentData.value = {
    ...contentData.value,
    experiences: contentData.value.experiences.filter(
      item => item.id.toString() !== selectedExperienceForDelete.value,
    ),
  }

  showDeleteExperienceModal.value = false
  selectedExperienceForDelete.value = ''
}

const closeExperienceModal = (status: boolean) => {
  if (!status) {
    selectedExperienceForEdit.value = null
    showExperienceModal.value = false
  }
}
</script>

<style scoped>
.box-shadow-div{
  box-shadow: 0px 12px 30px 0px rgba(var(--v-theme-grey400), 0.25);
}
</style>
