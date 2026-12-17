<template>
  <div class="w-100 d-flex flex-column align-start justify-start ga-5">
    <template v-if="loadingGetDashboardData">
      <v-skeleton-loader
        type="image"
        height="180"
        class="w-100 rounded-lg"
      />
      <user-dashboard-badges-strip-skeleton />
      <user-dashboard-subscription-banner-skeleton />
      <user-dashboard-statistics-skeleton />
      <v-row class="w-100 ma-0">
        <v-col
          cols="12"
          md="8"
          class="pa-0 pr-0 pr-md-2"
        >
          <user-dashboard-exam-section-skeleton />
        </v-col>
        <v-col
          cols="12"
          md="4"
          class="pa-0 mt-4 mt-md-0"
        >
          <user-dashboard-support-widget-skeleton />
        </v-col>
      </v-row>
      <v-skeleton-loader
        height="28"
        width="160"
      />
      <user-dashboard-create-content-button-skeleton />
    </template>
    <template v-else-if="!loadingGetDashboardData && dashboardInfo">
      <!-- Daily things first: the compact header and your place, then badges, plan, stats and the role's own section. The setup
           tasks (profile quests, school goal, streak) come last, inside the panel, and only for the roles they fit. -->
      <user-profile-progress-panel
        class="w-100"
        :roles="dashboardInfo.user.roles || []"
        @quest="openProfilePage"
      >
        <user-dashboard-badges-strip />
        <user-dashboard-subscription-banner :subscription="dashboardInfo.user.subscription" />
        <user-dashboard-statistics
          :score="dashboardInfo.user.points || 0"
          :unread-message="dashboardInfo.unreadMessages?.total || 0"
          :roles="dashboardInfo.user.roles || []"
        />
        <v-row
          v-if="isStudent"
          class="w-100 ma-0"
        >
          <v-col
            cols="12"
            md="8"
            class="pa-0 pr-0 pr-md-2"
          >
            <user-dashboard-exam-section :exam-data="dashboardInfo.examSuggestions" />
          </v-col>
          <v-col
            cols="12"
            md="4"
            class="pa-0 mt-4 mt-md-0"
          >
            <user-dashboard-support-widget />
          </v-col>
        </v-row>

        <template v-else>
          <p class="text-body-1 text-sm-h6 font-weight-bold text-grey900 mb-n2 w-100">
            {{ dashboardInfo.user.roles?.includes('Teacher') ? 'Create & Share' : 'Get Involved' }}
          </p>
          <user-dashboard-create-content-button :data="dashboardInfo.stats" />
          <!-- Without the exam section beside it, support takes the full width instead of a third of an empty row. -->
          <user-dashboard-support-widget />
        </template>
      </user-profile-progress-panel>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { GetDashboardDataDTO } from '@/types'

definePageMeta({
  layout: 'dashboard-layout',
  middleware: ['auth', 'user-type'],
})

useHead({
  title: 'Dashboard',
})

const { getDashboardData, loadingGetDashboardData } = useProfile()

const dashboardInfo = ref<GetDashboardDataDTO | null>()
const isStudent = computed(() => !!dashboardInfo.value?.user.roles?.includes('Student'))

/** The quests the panel can't open in place (photo, names, school) are fields of the profile page. */
const openProfilePage = () => navigateTo('/user/profile')

onMounted(async () => {
  const response = await getDashboardData()
  if (response.succeeded && response.data) {
    dashboardInfo.value = response.data
  }
})
</script>
