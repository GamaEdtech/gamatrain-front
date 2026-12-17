<template>
  <div class="main-balance-card-div w-100 d-flex flex-column align-center justify-center ga-2">
    <span
      class="text-body-1 font-weight-regular text-grey400 cursor-pointer"
      @click="toggleBalanceVisibility"
    >
      {{ commission ? 'Total commission' : 'Your XP' }}
      <v-icon
        color="grey400"
        size="14"
        class="ml-1"
      >{{ showBalance ? `md:visibility`:`md:visibility_off` }}</v-icon>
    </span>

    <div
      v-if="commission ? loadingCommission : loadingXp"
      class="d-flex align-center my-3"
    >
      <v-skeleton-loader
        width="160"
        height="30"
        class="rounded-lg"
        color="grey400"
      />
    </div>

    <div
      v-else-if="!showBalance"
      class="d-flex align-center my-3 container-dot"
    >
      <span
        v-for="i in 4"
        :key="i"
        class="dot mx-1 rounded-circle bg-grey400"
      />
    </div>
    <div
      v-else-if="commission"
      class="d-flex align-end my-3"
    >
      <span class="text-caption font-weight-semibold text-primary mr-1">$</span>
      <span class="text-h4 font-weight-bold text-white">{{ $numberFormat(commission.totalAmountUsd) }}</span>
    </div>
    <div
      v-else
      class="d-flex flex-column align-center my-2"
    >
      <span class="text-h4 font-weight-bold text-white">{{ $numberFormat(me?.xp ?? 0) }} <span class="text-body-1 text-primary">XP</span></span>
      <span
        v-if="me"
        class="text-caption text-grey400"
      >Level {{ me.level }} · {{ me.levelTitle }}</span>
    </div>

    <!-- Commission is money and can be paid out. XP is a score: it is never bought, spent or withdrawn. -->
    <div
      v-if="commission"
      class="d-flex flex-column align-center justify-center ga-1 cursor-pointer"
      @click="showPayoutModal = true"
    >
      <v-icon
        color="grey400"
        size="20"
      >
        md:download
      </v-icon>
      <span class="text-caption font-weight-regular text-primary">Withdraw</span>
    </div>
    <nuxt-link
      v-else
      to="/leader-board"
      class="d-flex flex-column align-center justify-center ga-1 text-decoration-none"
    >
      <v-icon
        color="grey400"
        size="20"
      >
        md:leaderboard
      </v-icon>
      <span class="text-caption font-weight-regular text-primary">Leaderboard</span>
    </nuxt-link>

    <user-commission-payout-modal
      v-if="commission"
      v-model:show-dialog="showPayoutModal"
      @requested="emit('payoutRequested')"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { LeaderboardMeDTO } from '@/types'

interface IBalanceCard {
  commission?: { totalAmountUsd: number } | null
  loadingCommission?: boolean
}

const props = withDefaults(defineProps<IBalanceCard>(), {
  commission: null,
  loadingCommission: false,
})

const emit = defineEmits(['payoutRequested'])

const { $numberFormat } = useNuxtApp()
const { getMe } = useLeaderboard()
const me = ref<LeaderboardMeDTO | null>(null)
const loadingXp = ref(false)
const showBalance = ref(true)
const showPayoutModal = ref(false)

const toggleBalanceVisibility = () => {
  showBalance.value = !showBalance.value
}

const route = useRoute()
const router = useRouter()

onMounted(async () => {
  // Stripe onboarding sends the owner back here with ?stripe=return (finished or left) or ?stripe=refresh (link
  // expired): reopen the withdraw dialog, which re-reads the Stripe status, and drop the query so a reload doesn't.
  if (props.commission && route.query.stripe) {
    showPayoutModal.value = true
    const { stripe: _stripe, ...query } = route.query
    router.replace({ query })
  }
  if (!props.commission) {
    loadingXp.value = true
    const response = await getMe()
    if (response.succeeded && response.data) me.value = response.data
    loadingXp.value = false
  }
})
</script>

<style scoped>
.main-balance-card-div{
   background-image: url("@/assets/images/wallet/wallet-background.png");
   background-size: 100% 100%;
   height: 190px;
   max-width : 340px;
   border-radius: 16px;
}
.dot {
  width: 10px;
  height: 10px;
}
.container-dot{
  height : 32px
}
</style>
