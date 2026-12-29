import type { PaymentGateway, PaymentKind, StatusPayment } from '@/types'

export type BillingInterval = 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual'
export type SubscriptionCurrency = 'SOL' | 'USDC' | 'GET' | 'USDT' | 'USD'

export interface SubscriptionPolygonPointDTO {
  latitude: number
  longitude: number
}

export interface AdminSubscriptionPlanPriceDTO {
  id: number
  subscriptionPlanId: number
  countryCode: string | null
  currency: SubscriptionCurrency
  currencySymbol: string
  price: number
  billingInterval: BillingInterval
}

export interface AdminSubscriptionPlanFeatureDTO {
  featureId: number
  featureCode: string
  featureName: string
}

export interface AdminSubscriptionPlanFeatureLimitDTO {
  billingInterval: BillingInterval
  limit: number | null
}

export interface AdminSubscriptionPlanFeatureGroupDTO {
  features: AdminSubscriptionPlanFeatureDTO[]
  limits: AdminSubscriptionPlanFeatureLimitDTO[]
  description: string
}

export interface AdminSubscriptionPlanDTO {
  id: number
  title: string
  polygon: SubscriptionPolygonPointDTO[]
  isActive: boolean
  highlight: boolean
  prices: AdminSubscriptionPlanPriceDTO[]
  featureGroups: AdminSubscriptionPlanFeatureGroupDTO[]
}

export interface AddAdminSubscriptionPlanDTO {
  title: string
  polygon: SubscriptionPolygonPointDTO[]
  isActive: boolean
  highlight: boolean
}

export interface GetAdminSubscriptionPlanParams {
  page: number
  pageSize: number
}

export interface EditAdminSubscriptionPlanFeaturesDTO {
  featureGroups: {
    featureIds: number[]
    limits: AdminSubscriptionPlanFeatureLimitDTO[]
    description: string
  }[]
}

/** POST admin/subscriptions/plans/{id}/sync-features: what syncing the plan's features to its active subscribers changed. */
export interface SyncAdminSubscriptionPlanFeaturesDTO {
  subscriptionCount: number
  featureCount: number
  quotaCount: number
}

export interface AdminSubscriptionFeatureDTO {
  id: number
  code: string
  name: string
  description: string
  isActive: boolean
}

export interface AddAdminSubscriptionFeatureDTO {
  code: string
  name: string
  description: string
  isActive: boolean
}

export interface GetAdminSubscriptionFeatureParams {
  page: number
  pageSize: number
}

export interface AdminSubscriptionPriceDTO {
  id: number
  subscriptionPlanId: number
  countryCode: string | null
  currency: SubscriptionCurrency
  currencySymbol: string
  price: number
  billingInterval: BillingInterval
}

export interface AddAdminSubscriptionPriceDTO {
  subscriptionPlanId: number
  countryCode: string | null
  currency: SubscriptionCurrency
  price: number
  billingInterval: BillingInterval
}

export interface GetAdminSubscriptionPriceParams {
  page: number
  pageSize: number
}

export interface AdminSubscriptionGatewayMappingDTO {
  id: number
  subscriptionPlanPriceId: number
  gateway: string
  externalProductId: string
  externalPlanId: string
}

export interface AddAdminSubscriptionGatewayMappingDTO {
  subscriptionPlanPriceId: number
  gateway: string
  externalProductId: string
  externalPlanId: string
}

export interface GetAdminSubscriptionGatewayMappingParams {
  page: number
  pageSize: number
}

export interface ResponseGetPlanDTO {
  plans: SubscriptionPlanDTO[]
  availableBillingIntervals: BillingInterval[]
}

export interface ActiveSubscriptionPlanPriceDTO {
  billingInterval: BillingInterval
  currency: SubscriptionCurrency
  currencySymbol: string
  price: number
  /** The first payment during a live sale campaign, when the caller's purchase would get it (no active subscription);
   *  null otherwise. Renewals are `price`. The backend charges exactly this (gamatrain-back#1104). */
  campaignPrice?: number | null
}

export interface SubscriptionPlanDTO {
  id: number
  title: string
  highlight: boolean
  prices: ActiveSubscriptionPlanPriceDTO[]
  featureGroups: AdminSubscriptionPlanFeatureGroupDTO[]
}

/** Where a checkout is opened from (utils/visitSource.ts), for the admin's purchase funnel. */
export interface CheckoutSourceDTO {
  device: 'Desktop' | 'Mobile' | 'Tablet'
  platform: 'Website' | 'Pwa' | 'AndroidApp'
  path: string
  referrer: string | null
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
}

export interface PayloadPaymentSubscriptionDTO {
  gateway: PaymentGateway
  billingInterval: BillingInterval
  // Purchase now delegates to a switch internally when the caller already has an Active subscription
  // (gamatrain-back#577) - meaningless on a genuine first purchase. Defaults false server-side; only ever
  // sent true on the resubmit after the user has confirmed a previewed upgrade charge.
  confirm?: boolean
}
export interface PaymentSubscriptionResponseDTO {
  userSubscriptionId: number
  // 0 whenever `switched` - an immediate switch bills via Stripe's own proration invoice, not a Payment row.
  paymentId: number
  // Stripe Checkout redirect - set only for a genuine fresh purchase; null whenever `switched` or
  // `requiresConfirmation`.
  url: string | null
  // True when this call changed an already-existing subscription instead of starting a new one.
  switched: boolean
  // True when nothing was applied yet and this response is only a preview - resend the identical request
  // with `confirm: true` to actually apply it and charge `previewAmount`.
  requiresConfirmation: boolean
  /** Set only alongside requiresConfirmation - the exact amount a confirm:true resubmit will charge now. */
  previewAmount: number | null
  previewCurrency: SubscriptionCurrency | null
}

export type UserSubscriptionStatus = 'Pending' | 'Active' | 'Expired' | 'Cancelled'

export interface UserSubscriptionDTO {
  id: number
  subscriptionPlanId: number
  planTitle: string
  status: UserSubscriptionStatus
  startDate: string
  expirationDate: string
  pricePaid: number
  currency: SubscriptionCurrency
  billingInterval: BillingInterval
  featureGroups: FeatureGroupUserSubscriptionDTO[]
  autoRenews: boolean
  cancelAtPeriodEnd: boolean
  pendingSwitchPlanId: number | null
  pendingSwitchPlanTitle: string | null
  lastPaymentFailedDate: string
}

export interface GetUserSubscriptionHistoryParams {
  page: number
  pageSize: number
}

export interface UserSubscriptionHistoryDTO {
  id: number
  subscriptionPlanId: number
  planTitle: string
  status: UserSubscriptionStatus
  creationDate: string
  startDate: string
  expirationDate: string
  pricePaid: number
  currency: SubscriptionCurrency
  billingInterval: BillingInterval
  autoRenews: boolean
  // Set when the gateway reported a failed renewal charge before this subscription ended - lets us
  // tell "ended because a payment failed" apart from a user-requested cancellation or a plan that
  // simply ran its course, and offer a one-click resubscribe to the same plan/interval for that case.
  lastPaymentFailedDate: string | null
}

export interface FeatureGroupUserSubscriptionDTO {
  features: AdminSubscriptionPlanFeatureDTO[]
  limit: number | null
  used: number
  remaining: number | null
  description: string
}

export interface AdminUserSubscriptionListDTO {
  id: number
  userId: number
  userEmail: string
  subscriptionPlanId: number
  planTitle: string
  status: UserSubscriptionStatus
  creationDate: string
  startDate: string | null
  expirationDate: string | null
  pricePaid: number
  currency: SubscriptionCurrency
  billingInterval: BillingInterval
  autoRenews: boolean
  cancelAtPeriodEnd: boolean
  pendingSwitchPlanId: number | null
  pendingSwitchPlanTitle: string | null
  lastPaymentFailedDate: string | null
  externalSubscriptionId: string | null
  gateway: PaymentGateway
}

export interface AdminUserSubscriptionQuotaFeatureDTO {
  featureId: number
  featureCode: string
  featureName: string
}

export interface AdminUserSubscriptionQuotaStatusDTO {
  features: AdminUserSubscriptionQuotaFeatureDTO[]
  // null means unlimited.
  limit: number | null
  used: number
  // limit minus used, floored at 0; null when limit is null (unlimited).
  remaining: number | null
  description: string | null
}

export interface AdminUserSubscriptionDetailDTO {
  id: number
  userId: number
  userEmail: string
  subscriptionPlanId: number
  planTitle: string
  status: UserSubscriptionStatus
  creationDate: string
  startDate: string | null
  expirationDate: string | null
  pricePaid: number
  currency: SubscriptionCurrency
  billingInterval: BillingInterval
  autoRenews: boolean
  cancelAtPeriodEnd: boolean
  pendingSwitchPlanId: number | null
  pendingSwitchPlanTitle: string | null
  pendingSwitchBillingInterval: BillingInterval | null
  lastPaymentFailedDate: string | null
  externalSubscriptionId: string | null
  gateway: PaymentGateway
  // Live quota status (Used/Limit per feature group) - only present on the single-subscription
  // detail response, never on the paged list.
  featureGroups: AdminUserSubscriptionQuotaStatusDTO[] | null
}

export interface SearchFilterAdminUserSubscription {
  search: string
  userId: string
  status: UserSubscriptionStatus | ''
}

export interface GetAdminUserSubscriptionParams extends SearchFilterAdminUserSubscription {
  page: number
  pageSize: number
}

export interface GrantAdminUserSubscriptionDTO {
  userId: number
  subscriptionPlanId: number
  billingInterval: BillingInterval
}

export interface GrantAdminUserSubscriptionResponseDTO {
  id: number
}

/** GET admin/subscriptions/users/{id}/payments */
export interface AdminSubscriptionPaymentDTO {
  id: number
  amount: number
  currency: SubscriptionCurrency
  status: StatusPayment
  kind: PaymentKind | null
  date: string
  refundedAmount: number | null
  refundDate: string | null
  refundable: boolean
}

export interface RefundAdminSubscriptionPaymentDTO {
  twoFactorCode: string
  cancelSubscription: boolean
}

export interface RefundAdminSubscriptionPaymentResponseDTO {
  refundedAmount: number
  /** False after asking for it: the refund worked, the cancellation didn't. */
  subscriptionCancelled: boolean
}

export interface ExtendAdminUserSubscriptionDTO {
  days: number
}

export type AdminSubscriptionUsageSortType = 'Asc' | 'Desc'

export interface AdminSubscriptionUsageSortFilter {
  sortType: AdminSubscriptionUsageSortType
  column: string
}

export interface AdminSubscriptionUsageSearchFilter {
  phrase: string
  column: string
}

export interface AdminSubscriptionUsageDTO {
  id: number
  userId: number
  userEmail: string
  userSubscriptionId: number
  subscriptionPlanId: number
  planTitle: string
  featureId: number
  featureCode: string
  featureName: string
  amount: number
  identifierId: number
  /** On a refund row: the charge it reverses. */
  refundOfLogId: number | null
  /** On a charge: its refund, once refunded. A charge can be refunded while this is null. */
  refundLogId: number | null
  creationDate: string
}

/** POST admin/subscriptions/usage/{id}/refund: the quota credited back (at most the bucket's current usage). */
export interface RefundAdminSubscriptionUsageDTO {
  refundedAmount: number
}

export interface SearchFilterAdminSubscriptionUsage {
  userId: string
  featureCode: string
  identifierId: string
  fromDate: string
  toDate: string
}

export interface GetAdminSubscriptionUsageParams extends SearchFilterAdminSubscriptionUsage {
  page: number
  pageSize: number
  sortFilter?: AdminSubscriptionUsageSortFilter[]
  searchFilter?: AdminSubscriptionUsageSearchFilter[]
}

export interface AdminSubscriptionUsageAggregateDTO {
  featureId: number
  featureCode: string
  featureName: string
  totalAmount: number
  eventCount: number
  distinctUserCount: number
}

export interface GetAdminSubscriptionUsageAggregateParams {
  userId?: number | string | null
  fromDate?: string | null
  toDate?: string | null
}

// POST subscriptions/me/switch (gamatrain-back#575/#577). Kept for a dedicated "manage my subscription"
// screen that already knows the caller has a plan; startPaymentSubscription (plans/{id}/purchase) now
// handles the same buy/upgrade/downgrade decision on its own for any generic "choose a plan" UI, so this
export interface SwitchSubscriptionPlanDTO {
  subscriptionPlanId: number
  // Omitted keeps the current interval; only a move to a bigger interval is supported (gamatrain-back#577).
  billingInterval?: BillingInterval
  // Defaults false; set true only on the resubmit after the user confirmed a previewed upgrade charge.
  confirm?: boolean
}

export interface SwitchSubscriptionPlanResponseDTO {
  success: boolean
  /** true when the switch applied right away (upgrade, prorated invoice); false when it's deferred to
   *  effectiveDate instead (downgrade). */
  immediate: boolean
  effectiveDate: string | null
  requiresConfirmation: boolean
  previewAmount: number | null
  previewCurrency: SubscriptionCurrency | null
  // Set (with succeeded: false) when an immediate upgrade's payment isn't paid yet but isn't a decline either
  // (gamatrain-back#777). paymentActionUrl: the bank wants the user to confirm it (3-D Secure / OTP) - send them
  // to this Stripe payment page. paymentProcessing: the bank is still processing it. Either way the plan switches
  // by itself once paid; don't offer a retry.
  paymentProcessing?: boolean
  paymentActionUrl?: string | null
}

// Checkout recovery offer (gamatrain-back, 2026-10-19): the one-time first-payment discount emailed after an
// abandoned checkout. The page reads it with the link's token and redeems it into a discounted Stripe checkout.
export interface CheckoutRecoveryOfferDTO {
  subscriptionPlanId: number
  planTitle: string | null
  billingInterval: BillingInterval
  discountPercent: number
  /** The plan's regular price; renewals are charged this. */
  price: number
  /** The first payment after the discount. */
  discountedPrice: number
  currency: SubscriptionCurrency
  expirationDate: string
}

// GET subscriptions/me/usage (gamatrain-back, 2026-10-27): the caller's own quota usage log, newest first.
// A negative amount is a refund (the download failed after the charge). identifierId is the content item's id.
export interface UserSubscriptionUsageDTO {
  id: number
  userSubscriptionId: number
  planTitle: string | null
  featureCode: string
  featureName: string | null
  amount: number
  identifierId: number | null
  creationDate: string
}

export interface GetUserSubscriptionUsageParams {
  page: number
  pageSize: number
  featureCode?: string | null
  fromDate?: string | null
  toDate?: string | null
}

// GET subscriptions/me/usage/summary: per-feature totals for a date range, refunds netted out.
export interface UserSubscriptionUsageSummaryDTO {
  featureCode: string
  featureName: string | null
  totalAmount: number
  useCount: number
}

export type UserSubscriptionUsagePeriod = 'billingPeriod' | 'last30Days' | 'allTime'
