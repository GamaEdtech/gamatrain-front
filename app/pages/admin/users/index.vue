<template>
  <div class="w-100 h-100 d-flex flex-column align-start justify-start">
    <div class="w-100 d-flex justify-space-between align-center">
      <div class="d-flex align-center justify-start position-relative flex-wrap ga-2">
        <div class="btn-filter-container d-none d-md-flex align-center justify-center ga-1 bg-grey100 pa-1 rounded-pill">
          <v-btn
            v-for="status in statusList"
            :key="status"
            rounded="pill"
            :color="status == statusSelect ? `primary`:`transparent`"
            flat
            height="40"
            @click="changeFilterStatus(status)"
          >
            <span :class="`${status == statusSelect ? `text-grey900`:`text-grey500`} font-weight-bold text-body-1`">{{ status }}</span>
          </v-btn>
        </div>

        <div class="filter-mobile-container d-flex d-md-none align-center justify-start">
          <common-gombo-box
            v-model="statusSelect"
            label="Status"
            :items="statusList.map((item) => ({
              id: item,
              title: item,
            }))"
            @update:model-value="changeFilterStatus"
          />
        </div>
      </div>
    </div>

    <div class="w-100 d-flex align-center justify-start ga-2 mt-4">
      <v-btn
        rounded="pill"
        color="primary"
        flat
        variant="outlined"
        height="40"
        @click="showAddUserModal = true"
      >
        <span class="text-primary font-weight-bold text-body-1">Add User</span>
      </v-btn>

      <admin-common-clear-filter-btn
        v-if="isShowClearFilter"
        @click="clearFilter"
      />
    </div>

    <common-data-table
      v-model:page="page"
      v-model:page-size="pageSize"
      :headers="headers"
      :items="list || []"
      :page-count="pageCount"
      :total-count="totalCount"
      :page-size-options="allPageSize"
      :loading="loading"
      item-label="Users"
      class="mt-4"
      @update:page="changePageNumber"
      @update:page-size="changePageSize"
    >
      <template #actions>
        <v-btn
          variant="plain"
          max-width="20"
          @click="showSearchModal = true"
        >
          <v-icon
            size="26"
            class="grey500"
          >
            md:search
          </v-icon>
        </v-btn>
        <v-btn
          size="small"
          flat
          icon
          color="info"
          :loading="loading"
          class="mr-1"
          @click="refreshData"
        >
          <v-icon
            color="white"
            size="20"
          >
            md:refresh
          </v-icon>
          <v-tooltip
            activator="parent"
            location="top"
          >
            Refresh Data
          </v-tooltip>
        </v-btn>
      </template>
    </common-data-table>

    <admin-common-delete-modal
      v-model="showDeleteModal"
      :loading="loadingDeleteItem"
      require-code
      @confirm="confirmDelete"
    />

    <admin-common-confirm-modal
      v-model="showToggleStatusModal"
      text="Are you sure you want to change status this user?"
      :loading="loadingToggleStatus"
      require-code
      @confirm="confirmToggleStatus"
    />

    <admin-common-confirm-modal
      v-model="showLeaderboardModal"
      :text="leaderboardTarget?.excluded
        ? 'Take this account off every leaderboard? It also leaves this week\'s group.'
        : 'Put this account back on the leaderboards?'"
      :loading="loadingLeaderboardExcluded"
      @confirm="confirmLeaderboard"
    />

    <admin-common-modal
      v-model:show-dialog="showAddUserModal"
      title="Add"
    >
      <admin-usermanagement-add-user-modal @add-user-success-full="addUserSuccessfull" />
    </admin-common-modal>

    <admin-common-modal
      v-model:show-dialog="showSearchModal"
      title="Search"
    >
      <admin-usermanagement-search-modal
        :data="searchFilter"
        @search="startSearch"
      />
    </admin-common-modal>

    <admin-usermanagement-more-action-modal
      :id="selectedItemIdForMoreAction"
      v-model:show-dialog="moreActionModal"
      @refresh-data="refreshData"
    />
  </div>
</template>

<script setup lang="ts">
import type {
  AdminUserDTO,
  DataTableHeader,
  SearchFilterUser,
} from '@/types'

definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'admin'],
})

const { loadingGetData: loading, data: list, getData, totalCount, pageCount, deleteItem, loadingDeleteItem, toggleStatus, loadingToggleStatus, setLeaderboardExcluded, loadingLeaderboardExcluded } = useUserManagerAdmin()

const headers: DataTableHeader<AdminUserDTO>[] = [
  { title: 'ID', key: 'id', sortable: false, width: '5vw', align: 'start' },
  { title: 'Username', key: 'username', sortable: false, width: '10vw', emptyText: 'unknown' },
  {
    title: 'Name',
    key: 'firstName',
    sortable: false,
    width: '10vw',
    emptyText: 'unknown',
    getText: (item: AdminUserDTO) => getFullName(item),
  },
  { title: 'Email', key: 'email', sortable: false, width: '15vw' },
  {
    title: 'Roles',
    key: 'roles',
    sortable: false,
    width: '10vw',
    emptyText: '-',
    getText: (item: AdminUserDTO) => item.roles?.join(', ') ?? '',
  },
  { title: 'Phone Number', key: 'phoneNumber', sortable: false, width: '10vw' },
  {
    title: 'Status',
    key: 'enabled',
    sortable: false,
    width: '10vw',
    type: 'chip',
    getText: (item: AdminUserDTO) => item.enabled ? 'Enable' : 'Disable',
    getChipColor: (item: AdminUserDTO) => item.enabled ? 'success' : 'error',
  },
  {
    title: 'Leaderboard',
    key: 'excludedFromLeaderboards',
    sortable: false,
    width: '8vw',
    type: 'chip',
    getText: (item: AdminUserDTO) => item.excludedFromLeaderboards ? 'Off' : 'On',
    getChipColor: (item: AdminUserDTO) => item.excludedFromLeaderboards ? 'warning' : 'success',
  },
  {
    title: 'Registration Date',
    key: 'registrationDate',
    sortable: false,
    width: '10vw',
    type: 'date',
    dateFormat: 'DD/MM/YYYY HH:mm:ss',
  },
  { title: 'ReferralId', key: 'referralId', sortable: false, width: '10vw' },
  {
    title: 'Action',
    key: 'Action',
    sortable: false,
    width: '20vw',
    type: 'actions',
    actions: [
      {
        icon: 'md:person',
        tooltip: 'Toggle status',
        onClick: (item: AdminUserDTO) => openModalToggleStatus(item),
      },
      {
        icon: 'md:leaderboard',
        tooltip: 'Leaderboard on/off',
        onClick: (item: AdminUserDTO) => openModalLeaderboard(item),
      },
      {
        icon: 'md:delete',
        tooltip: 'delete',
        onClick: (item: AdminUserDTO) => openModalDelete(item),
      },
      {
        icon: 'md:settings',
        tooltip: 'More',
        onClick: (item: AdminUserDTO) => openModalMoreAction(item),
      },
    ],
  },
]
const pageSize = ref(10)
const page = ref(1)
const allPageSize = [
  { label: '10 Rows', value: 10 },
  { label: '20 Rows', value: 20 },
  { label: '50 Rows', value: 50 },
]
const statusSelect = ref('All')
const statusList = ['All', 'With Referral', 'Without Referral', 'Off Leaderboards']
const showDeleteModal = ref(false)
const selectedItemIdForDelete = ref('')
const showToggleStatusModal = ref(false)
const selectedItemIdForToggleStatus = ref('')
const showAddUserModal = ref(false)
const moreActionModal = ref(false)
const selectedItemIdForMoreAction = ref('')
const showSearchModal = ref(false)
const showLeaderboardModal = ref(false)
const leaderboardTarget = ref<{ id: string, excluded: boolean } | null>(null)
const searchFilter = reactive<SearchFilterUser>({
  firstName: '',
  lastName: '',
  email: '',
  referralId: '',
  role: '',
})

const fetchUsers = async () => {
  await getData({
    page: page.value,
    pageSize: pageSize.value,
    hasReferral: statusSelect.value == 'With Referral' ? true : statusSelect.value == 'Without Referral' ? false : null,
    excludedFromLeaderboards: statusSelect.value == 'Off Leaderboards' ? true : null,
    ...searchFilter,
    role: searchFilter.role || null,
  })
}

const changeFilterStatus = async (status: string | number) => {
  if (status == '') {
    statusSelect.value = 'All'
  }
  else {
    statusSelect.value = status as string
  }
  page.value = 1
  await fetchUsers()
}

const changePageNumber = async (pageNumber: number) => {
  page.value = pageNumber
  await fetchUsers()
}

const changePageSize = async (newPageSize: number) => {
  pageSize.value = newPageSize
  page.value = 1
  await fetchUsers()
}

onMounted(async () => {
  await fetchUsers()
})

const openModalDelete = (user: AdminUserDTO) => {
  selectedItemIdForDelete.value = user.id.toString()
  showDeleteModal.value = true
}
// The dialog stays open after a refused code (wrong, reused or 2FA not set up) so the admin can try the next one.
const confirmDelete = async (code: string) => {
  const response = await deleteItem(selectedItemIdForDelete.value, code)
  if (!response?.succeeded) return
  selectedItemIdForDelete.value = ''
  showDeleteModal.value = false
  await fetchUsers()
}

const openModalToggleStatus = (user: AdminUserDTO) => {
  selectedItemIdForToggleStatus.value = user.id.toString()
  showToggleStatusModal.value = true
}
const confirmToggleStatus = async (code: string) => {
  const response = await toggleStatus(selectedItemIdForToggleStatus.value, code)
  if (!response?.succeeded) return
  selectedItemIdForToggleStatus.value = ''
  showToggleStatusModal.value = false
  await fetchUsers()
}

// Content bots and staff earn far more XP than students; taking them off keeps the boards for learners.
const openModalLeaderboard = (user: AdminUserDTO) => {
  leaderboardTarget.value = { id: user.id.toString(), excluded: !user.excludedFromLeaderboards }
  showLeaderboardModal.value = true
}
const confirmLeaderboard = async () => {
  if (!leaderboardTarget.value) return
  const response = await setLeaderboardExcluded(leaderboardTarget.value.id, leaderboardTarget.value.excluded)
  if (!response?.succeeded) return
  leaderboardTarget.value = null
  showLeaderboardModal.value = false
  await fetchUsers()
}

const addUserSuccessfull = async () => {
  showAddUserModal.value = false
  await fetchUsers()
}

const openModalMoreAction = (user: AdminUserDTO) => {
  selectedItemIdForMoreAction.value = user.id.toString()
  moreActionModal.value = true
}

const refreshData = async () => {
  await fetchUsers()
}

const getFullName = (user: AdminUserDTO) => {
  return useFullName(user)
}

const isShowClearFilter = computed(() => {
  if (
    searchFilter.firstName.length > 0
    || searchFilter.lastName.length > 0
    || searchFilter.email.length > 0
    || searchFilter.referralId.length > 0
    || searchFilter.role !== ''
  ) {
    return true
  }
  return false
})

const clearFilter = async () => {
  searchFilter.firstName = ''
  searchFilter.lastName = ''
  searchFilter.email = ''
  searchFilter.referralId = ''
  searchFilter.role = ''
  page.value = 1
  await fetchUsers()
}

const startSearch = async (item: SearchFilterUser) => {
  searchFilter.firstName = item.firstName
  searchFilter.lastName = item.lastName
  searchFilter.email = item.email
  searchFilter.referralId = item.referralId
  searchFilter.role = item.role
  page.value = 1
  showSearchModal.value = false
  await fetchUsers()
}
</script>

<style scoped>
.reverse-icon {
  transform: rotateZ(180deg);
}
.btn-filter-container{
  height : 48px;
}
.filter-mobile-container{
  width: 170px;
}
</style>
