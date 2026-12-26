<template>
  <div class="w-100 d-flex flex-column pa-2">
    <div class="w-100 d-flex flex-column ga-1 bg-grey100 rounded-lg pa-3">
      <span class="text-body-1 text-grey700 font-weight-bold text-break">
        {{ subscription.userEmail || `User ${subscription.userId}` }}
      </span>
      <span class="text-caption font-weight-medium text-grey600">
        {{ subscription.planTitle }} · {{ subscription.status }}
      </span>
    </div>

    <span class="text-body-1 text-grey600 mt-4 mb-1">Payment of the current period</span>
    <v-skeleton-loader
      v-if="loadingGetPayments"
      type="list-item-two-line@2"
    />
    <v-alert
      v-else-if="!payments.length"
      type="info"
      variant="tonal"
      density="compact"
      class="text-body-2"
    >
      Nothing to refund: no payment for the current period.
    </v-alert>
    <v-radio-group
      v-else
      v-model="paymentId"
      :disabled="loadingRefundPayment"
      hide-details
      class="payment-list"
    >
      <v-radio
        v-for="payment in payments"
        :key="payment.id"
        :value="payment.id"
        :disabled="!payment.refundable"
        color="primary"
      >
        <template #label>
          <span class="w-100 d-flex align-center justify-space-between ga-2 py-1">
            <span class="d-flex flex-column">
              <span class="text-body-2 font-weight-bold">{{ formatAmount(payment) }}</span>
              <span class="text-caption">{{ paymentCaption(payment) }}</span>
            </span>
            <v-chip
              v-if="payment.status === 'Refunded'"
              size="small"
              color="info"
            >
              Refunded
            </v-chip>
          </span>
        </template>
      </v-radio>
    </v-radio-group>

    <template v-if="selectedPayment">
      <template v-if="isActive">
        <v-checkbox
          v-model="cancelSubscription"
          label="Also cancel the subscription now"
          color="error"
          density="compact"
          hide-details
          :disabled="loadingRefundPayment"
          class="mt-2"
        />
        <span class="text-caption font-weight-medium text-grey600">{{ subscriptionHint }}</span>
      </template>

      <admin-common-two-factor-code-field
        v-model="code"
        :disabled="loadingRefundPayment"
      />

      <span class="text-caption font-weight-medium text-grey600 mt-4">
        This can't be undone. The customer gets an email about the refund and what happens to the subscription.
      </span>

      <v-btn
        :color="cancelSubscription && isActive ? 'error' : 'warning'"
        :disabled="!isValid"
        :loading="loadingRefundPayment"
        rounded="xl"
        height="40"
        flat
        class="text-body-1 text-none mt-3"
        @click="submit"
      >
        {{ submitLabel }}
      </v-btn>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { AdminSubscriptionPaymentDTO, AdminUserSubscriptionListDTO, PaymentKind } from '@/types'

const props = defineProps<{
  subscription: AdminUserSubscriptionListDTO
}>()

const emit = defineEmits<{
  refunded: []
}>()

const { formatLocal } = useDateTime()
const { getPayments, loadingGetPayments, refundPayment, loadingRefundPayment } = useUserSubscriptionAdmin()

const KIND_LABELS: Record<PaymentKind, string> = {
  NewSubscription: 'First payment',
  Renewal: 'Renewal',
  PlanSwitch: 'Plan change',
  PointsTopUp: 'Points top-up',
}

const payments = ref<AdminSubscriptionPaymentDTO[]>([])
const paymentId = ref<number | null>(null)
const cancelSubscription = ref(true)
const code = ref('')

const selectedPayment = computed(() => payments.value.find(payment => payment.id === paymentId.value && payment.refundable))
const isActive = computed(() => props.subscription.status === 'Active')
const isValid = computed(() => !!selectedPayment.value && /^\d{6}$/.test(code.value))

const formatAmount = (payment: AdminSubscriptionPaymentDTO) => `${payment.amount.toFixed(2)} ${payment.currency}`
const paymentCaption = (payment: AdminSubscriptionPaymentDTO) => [
  payment.kind ? KIND_LABELS[payment.kind] : 'Payment',
  formatLocal(payment.date, 'D MMM YYYY'),
].join(' · ')

const subscriptionHint = computed(() => {
  if (cancelSubscription.value) return 'Access ends immediately, and the customer is not charged again.'
  const date = props.subscription.expirationDate ? formatLocal(props.subscription.expirationDate, 'D MMM YYYY') : 'the end of the period'
  return props.subscription.autoRenews
    ? `The customer keeps access and is charged again on ${date}.`
    : `The customer keeps access until ${date}.`
})

const submitLabel = computed(() => {
  if (!selectedPayment.value) return 'Refund'
  const refund = `Refund ${formatAmount(selectedPayment.value)}`
  return cancelSubscription.value && isActive.value ? `${refund} and cancel` : refund
})

// The newest payment that can be refunded is the usual case, so it starts selected.
const loadPayments = async () => {
  const response = await getPayments(props.subscription.id)
  payments.value = response.data ?? []
  paymentId.value = payments.value.find(payment => payment.refundable)?.id ?? null
}

onMounted(loadPayments)

const submit = async () => {
  if (!isValid.value || !selectedPayment.value || loadingRefundPayment.value) return

  const response = await refundPayment(props.subscription.id, selectedPayment.value.id, {
    twoFactorCode: code.value,
    cancelSubscription: isActive.value && cancelSubscription.value,
  })
  if (response.succeeded) {
    emit('refunded')
    return
  }

  // A used or wrong code can't be retried.
  code.value = ''
}
</script>

<style scoped>
.payment-list {
  max-height: 260px;
  overflow-y: auto;
}

.payment-list :deep(.v-label) {
  width: 100%;
}
</style>
