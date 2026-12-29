<template>
  <v-navigation-drawer
    v-model="drawerModel"
    :temporary="mdAndDown"
    :rail="isRail"
    class="bg-inverseSurfaceStrong"
  >
    <v-list
      v-model:opened="openedGroups"
      density="compact"
      nav
      class="main-list"
    >
      <div
        v-if="isRail"
        class="w-100 d-flex justify-center mt-2"
      >
        <v-btn
          icon="md:menu"
          variant="text"
          color="white"
          size="small"
          title="Expand menu"
          aria-label="Expand menu"
          @click="collapsed = false"
        />
      </div>
      <div
        v-else
        class="w-100 d-flex justify-space-between align-center mt-2 px-2"
      >
        <span class="text-h4 text-white font-weight-bold">Dashboard</span>
        <v-btn
          v-if="!mdAndDown"
          icon="md:chevron_left"
          variant="text"
          color="white"
          size="small"
          title="Collapse menu"
          aria-label="Collapse menu"
          @click="collapsed = true"
        />
        <v-icon
          class="cursor-pointer d-flex d-lg-none"
          size="24"
          color="white"
          @click="closeNavigation"
        >
          md:close
        </v-icon>
      </div>

      <div
        v-for="item in visibleItems"
        :key="item.title"
      >
        <v-list-item
          v-show="!item.subMenuList"
          link
          :to="item.link"
          class="rounded-lg mt-3"
          role="listitem"
          :disabled="item.status"
          :title="isRail ? item.title : undefined"
        >
          <template #prepend>
            <v-icon
              size="24"
              color="white"
            >
              {{ item.icon }}
            </v-icon>
          </template>

          <v-list-item-title
            class="text-body-1 font-weight-bold text-white text-item-height"
          >
            {{ item.title }}
          </v-list-item-title>
        </v-list-item>
        <v-list-group
          v-show="item.subMenuList"
          :key="item.title"
          :value="item.value"
        >
          <template #activator="{ props: activeMenuItem, isOpen }">
            <v-list-item
              v-bind="activeMenuItem"
              :class="`${
                isParentActive(item) ? 'custom-list-item' : ''
              }
               rounded-lg mt-3`"
              role="listitem"
              :title="isRail ? item.title : undefined"
              @click="expandFromRail"
            >
              <template #prepend>
                <v-badge
                  :model-value="isRail && !!groupCount(item)"
                  color="error"
                  dot
                >
                  <v-icon
                    color="white"
                    size="24"
                  >
                    {{ item.icon }}
                  </v-icon>
                </v-badge>
              </template>

              <v-list-item-title
                class="text-body-1 font-weight-bold text-white text-item-height"
              >
                {{ item.title }}
              </v-list-item-title>

              <template #append>
                <v-chip
                  v-if="!isOpen && groupCount(item)"
                  color="error"
                  variant="flat"
                  size="small"
                  class="text-caption font-weight-bold mr-1"
                  :title="`${groupCount(item)} waiting`"
                >
                  {{ formatBadge(groupCount(item)) }}
                </v-chip>
                <v-icon
                  color="white"
                  size="20"
                >
                  {{ isOpen ? 'md:expand_less' : 'md:expand_more' }}
                </v-icon>
              </template>
            </v-list-item>
          </template>

          <v-list-item
            v-for="subMenuItem in item.subMenuList"
            :key="subMenuItem.title"
            class="pl-1 py-2"
            :to="subMenuItem.link"
            :disabled="subMenuItem.status"
            role="listitem"
          >
            <template #prepend>
              <v-icon
                color="white"
                size="24"
              >
                {{ subMenuItem.icon }}
              </v-icon>
            </template>
            <v-list-item-title
              class="text-body-1 font-weight-bold text-white text-item-height"
            >
              {{ subMenuItem.title }}
            </v-list-item-title>
            <template
              v-if="subMenuItem.badgeKey && attentionCount(subMenuItem.badgeKey)"
              #append
            >
              <v-chip
                color="error"
                variant="flat"
                size="small"
                class="text-caption font-weight-bold"
                :title="`${attentionCount(subMenuItem.badgeKey)} waiting`"
              >
                {{ formatBadge(attentionCount(subMenuItem.badgeKey)) }}
              </v-chip>
            </template>
          </v-list-item>
        </v-list-group>
      </div>
    </v-list>

    <template #append>
      <div
        v-if="isRail"
        class="d-flex justify-center py-4"
      >
        <v-btn
          flat
          icon
          color="error"
          size="small"
          title="Log out"
          aria-label="Log out"
          @click="logout"
        >
          <v-icon
            color="white"
            size="24"
          >
            md:exit_to_app
          </v-icon>
        </v-btn>
      </div>
      <div
        v-else
        class="d-flex justify-space-between align-center ga-3 px-4 py-4"
      >
        <div class="d-flex align-center ga-1">
          <v-avatar
            v-if="user && user.avatarUri"
            :image="user.avatarUri"
            size="30"
            class="border-image"
          />
          <v-avatar
            v-else
            size="30"
            color="white"
          >
            <span
              v-if="user"
              class="text-body-1 text-inverseSurfaceStrong"
            >{{
              user?.firstName ? user.firstName[0].toUpperCase() : "A"
            }}</span>
          </v-avatar>
          <div class="d-flex flex-column align-start justify-start">
            <span
              v-if="user"
              class="text-body-1 font-weight-medium text-white text-truncate name-user-span"
            >
              {{ !user.firstName && !user.lastName ? (isAdmin ? `Admin` : user.userName) : (user.firstName ? user.firstName : "") + " "+ (user.lastName ? user.lastName : "") }}
            </span>
            <span class="text-caption font-weight-medium text-onInverseSurfaceMuted text-truncate name-user-span">
              {{ isAdmin ? 'Admin@Gamatrain' : (user?.email || user?.userName) }}
            </span>
          </div>
        </div>
        <v-btn
          flat
          icon
          color="error"
          size="small"
          @click="logout"
        >
          <v-icon
            color="white"
            size="24"
          >
            md:exit_to_app
          </v-icon>
        </v-btn>
      </div>
    </template>
  </v-navigation-drawer>
</template>

<script setup>
import { ref } from 'vue'
import { useUser } from '~/composables/useUser'
import { useDisplay } from 'vuetify'
import { useRoute } from 'vue-router'
import { useAuth } from '~/composables/useAuth'

const props = defineProps({
  showDrawer: { type: Boolean, default: true },
})
const emit = defineEmits(['update:showDrawer'])

const drawerModel = computed({
  get: () => props.showDrawer,
  set: value => emit('update:showDrawer', value),
})

const { user } = useUser()
const { mdAndDown } = useDisplay()
const route = useRoute()
const auth = useAuth()

// "Needs attention" counts on the menu (backend admin/dashboard/summary, shared with the dashboard page, refreshed every 2
// minutes): an admin gets every queue, delegated staff only the queues of the lists they were granted.
const { attentionCount, startSummaryRefresh, stopSummaryRefresh } = useAdminDashboard()
const { isAdmin, canOpenPage, loadPermissions } = useAdminAccess()
const formatBadge = count => (count > 99 ? '99+' : String(count))
const groupCount = item => (item.subMenuList ?? []).reduce((sum, sub) => sum + (sub.badgeKey ? attentionCount(sub.badgeKey) : 0), 0)
onMounted(async () => {
  startSummaryRefresh()
  if (!isAdmin.value) await loadPermissions()
})
onBeforeUnmount(stopSummaryRefresh)

const items = computed(() => [
  {
    title: 'Users',
    icon: 'md:user_attributes_outlined',
    value: 'users',
    subMenuList: [
      {
        title: 'Contact Us',
        link: '/admin/contact-us', badgeKey: 'ContactUs',
        icon: 'md:archive_outlined',
      },
      {
        title: 'Problem reports',
        link: '/admin/reports', badgeKey: 'Reports',
        icon: 'md:report_outlined',
      },
      {
        title: 'User Managment ',
        link: '/admin/users',
        icon: 'md:groups_3_outlined',
      },
      { title: 'Tags ', link: '/admin/tags', icon: 'md:sell_outlined' },
    ],
  },
  {
    title: 'Billing',
    icon: 'md:add_card_outlined',
    value: 'billing',
    subMenuList: [
      {
        title: 'Transactions ',
        link: '/admin/transactions',
        icon: 'md:price_change_outlined',
      },
      {
        title: 'Payments ',
        link: '/admin/payments',
        icon: 'md:payments_outlined',
      },
      {
        title: 'Purchase funnel',
        link: '/admin/purchase-funnel',
        icon: 'md:filter_alt_outlined',
      },
      {
        title: 'Commission ',
        link: '/admin/commission',
        icon: 'md:percent_outlined',
      },
      {
        title: 'Payouts',
        link: '/admin/commission/payouts', badgeKey: 'Payouts',
        icon: 'md:account_balance_wallet_outlined',
      },
    ],
  },
  {
    title: 'Subscription',
    icon: 'md:card_membership_outlined',
    value: 'subscription',
    subMenuList: [
      {
        title: 'Users',
        link: '/admin/subscription/users',
        icon: 'md:manage_accounts_outlined',
      },
      {
        title: 'Usage',
        link: '/admin/subscription/usage',
        icon: 'md:query_stats',
      },
      {
        title: 'Campaigns',
        link: '/admin/campaigns',
        icon: 'md:celebration_outlined',
      },
    ],
  },
  {
    title: 'Post',
    icon: 'md:article_outlined',
    value: 'post',
    subMenuList: [
      { title: 'Posts ', link: '/admin/posts', icon: 'md:post_outlined', badgeKey: 'Posts' },
      { title: 'Comments ', link: '/admin/posts/comments', icon: 'md:comment_outlined', badgeKey: 'PostComments' },
      { title: 'Reading stats', link: '/admin/activities', icon: 'md:insights_outlined' },
    ],
  },
  {
    title: 'Type Managment',
    icon: 'md:ballot_outlined',
    value: 'typeManagment',
    subMenuList: [
      { title: 'Location', link: '/admin/Locations', icon: 'md:location_on_outlined' },
      { title: 'Curriculum (boards)', link: '/admin/curriculum', icon: 'md:account_tree_outlined' },
    ],
  },
  {
    title: 'Past Papers',
    icon: 'md:description_outlined',
    value: 'pastPapers',
    subMenuList: [
      { title: 'Review', link: '/admin/past-papers', icon: 'md:fact_check_outlined', badgeKey: 'PastPapers' },
      { title: 'Sales and Download Reports', link: '/admin/past-papers/download-reports', icon: 'md:download' },
      // Prices are each document type's base price and multiplier, on the curriculum's Document Types tab.
      { title: 'Prices', link: '/admin/curriculum?tab=documents', icon: 'md:sell_outlined' },
    ],
  },
  {
    title: 'Exams',
    icon: 'md:quiz_outlined',
    value: 'exams',
    subMenuList: [
      { title: 'Exams', link: '/admin/exams', icon: 'md:assignment_outlined', badgeKey: 'Exams' },
      { title: 'Participants', link: '/admin/exam-participations', icon: 'md:groups_outlined' },
      { title: 'Question bank', link: '/admin/exam-questions', icon: 'md:help_outline', badgeKey: 'ExamQuestions' },
      { title: 'Reviews', link: '/admin/exam-reviews', icon: 'md:star_outline' },
    ],
  },
  {
    title: 'Practice game',
    icon: 'md:sports_esports_outlined',
    value: 'practice',
    subMenuList: [
      // Stats are Admin-only; Scenarios also opens with the practice-scenario permission (see admin-access).
      { title: 'Stats', link: '/admin/practice', icon: 'md:insights_outlined' },
      { title: 'Scenarios', link: '/admin/practice/scenarios', icon: 'md:auto_stories_outlined' },
    ],
  },
  {
    title: 'Tutorials',
    icon: 'md:menu_book_outlined',
    value: 'tutorials',
    subMenuList: [
      { title: 'Tutorials', link: '/admin/tutorials', icon: 'md:library_books_outlined', badgeKey: 'Tutorials' },
      { title: 'Videos', link: '/admin/tutorial-videos', icon: 'md:smart_display_outlined' },
      { title: 'Topic matching', link: '/admin/topic-matches', icon: 'md:link_outlined' },
    ],
  },
  {
    title: 'School',
    icon: 'md:school_outlined',
    value: 'school',
    subMenuList: [
      {
        title: 'All schools',
        link: '/admin/schools',
        icon: 'md:list_alt_outlined',
      },
      {
        title: 'General ',
        link: '/admin/schools/contributions', badgeKey: 'SchoolContributions',
        icon: 'md:account_balance_outlined',
      },
      {
        title: 'Issues',
        link: '/admin/schools/issues', badgeKey: 'SchoolIssues',
        icon: 'md:bug_report_outlined',
      },
      {
        title: 'Images ',
        link: '/admin/schools/images', badgeKey: 'SchoolImages',
        icon: 'md:image_outlined',
      },
      {
        title: 'Image Issues',
        link: '/admin/schools/image-issues', badgeKey: 'SchoolImageRemovals',
        icon: 'md:reset_image_outlined',
      },
      {
        title: 'Comments ',
        link: '/admin/schools/comments', badgeKey: 'SchoolComments',
        icon: 'md:comment_outlined',
      },
      {
        title: 'Members',
        link: '/admin/schools/members',
        icon: 'md:groups_outlined',
      },
    ],
  },
  {
    title: 'Setting',
    icon: 'md:settings_outlined',
    value: 'setting',
    subMenuList: [
      {
        title: 'General',
        link: '/admin/settings',
        icon: 'md:settings_outlined',
      },
      {
        title: 'Two-Factor',
        link: '/admin/two-factor',
        icon: 'md:shield_outlined',
      },
      {
        title: 'Languages',
        link: '/admin/languages',
        icon: 'md:language_outlined',
      },
      {
        title: 'Subscription',
        link: '/admin/subscription',
        icon: 'md:subscriptions_outlined',
      },
      {
        title: 'Nudge Email',
        link: '/admin/nudge-email',
        icon: 'md:mark_email_read_outlined',
      },
      {
        title: 'Weekly Report',
        link: '/admin/weekly-report',
        icon: 'md:summarize_outlined',
      },
    ],
  },
  {
    title: 'Home',
    icon: 'md:home_outlined',
    value: 'home',
    link: '/',
  },
  {
    title: 'Dashboard',
    icon: 'md:dashboard_outlined',
    value: 'dashboard',
    link: '/admin',
  },
])

// A non-admin sees only the pages they were granted; a group with none of them left is hidden, title included.
const visibleItems = computed(() => {
  if (isAdmin.value) return items.value
  return items.value
    .map(item => (item.subMenuList
      ? { ...item, subMenuList: item.subMenuList.filter(sub => canOpenPage(sub.link)) }
      : item))
    .filter(item => (item.subMenuList ? item.subMenuList.length > 0 : canOpenPage(item.link)))
})

const openedGroups = ref([])

// On a desktop the menu starts as a narrow strip of icons (rail) and the admin widens it with its button; the choice is
// kept in a cookie so the server renders the same width. On a phone or tablet it is a full-width overlay as before.
const collapsed = useCookie('admin-menu-collapsed', { default: () => true, maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
const isRail = computed(() => !mdAndDown.value && collapsed.value)

// Opening a group from the icon strip (the list itself opens it) also widens the menu so its pages can be read.
const expandFromRail = () => {
  if (isRail.value) collapsed.value = false
}

const isParentActive = (item) => {
  if (!item.subMenuList) return false
  return item.subMenuList.some(sub => route.path.toLowerCase() === sub.link.toLowerCase())
}

const logout = () => {
  auth.logout()
}

const closeNavigation = () => {
  emit('update:showDrawer', false)
}
</script>

<style scoped>
.v-navigation-drawer__scrim{
  min-height: 100vh;
}
.main-list {
  min-height: 100%;
}
:deep(.v-list-item__prepend .v-list-item__spacer) {
  width: 16px !important;
}

/* The drawer is dark in both themes, so the row states are white overlays rather than greys that flip. */
:deep(.main-list .v-list-item--active){
  background-color: rgba(var(--v-theme-white), 0.24);
}
:deep(.main-list .v-list-item:hover) {
  background-color: rgba(var(--v-theme-white), 0.16) !important;
}
.text-item-height {
  line-height: 26px !important;
}
.custom-list-item {
  background-color: rgba(var(--v-theme-white), 0.24);
}
.name-user-span{
  max-width : 150px;
}
.border-image {
  border: 2px solid rgb(var(--v-theme-white));
}
</style>
