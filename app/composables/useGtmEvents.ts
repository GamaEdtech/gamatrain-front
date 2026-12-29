import type { BillingInterval } from '@/types'

interface FileDownloadEvent {
  file_type: 'multimedia' | 'past_paper' | 'quiz' | 'exam'
  file_name: string
  file_url: string
  subject_name?: string
  subject_code?: string
}

interface PaymentEvent {
  route: string
}

interface PaymentVerifyEvent {
  status: string
}

// GA4's recommended event names, so they can be marked as key events (conversions) in GA4 as they are.
interface SignUpEvent {
  method: 'email' | 'google'
}

interface PlanItem {
  planId: number
  planTitle: string
  billingInterval: BillingInterval
  /** What the first payment costs, with any sale taken off. */
  price: number
}

interface Checkout {
  item: PlanItem
  currency: string
}

const CHECKOUT_KEY = 'gama-checkout'
const PLAN_LIST = { item_list_id: 'subscription_plans', item_list_name: 'Subscription plans' }

const toItem = (item: PlanItem, index?: number) => ({
  item_id: `plan-${item.planId}-${item.billingInterval.toLowerCase()}`,
  item_name: item.planTitle,
  item_category: 'Subscription',
  item_variant: item.billingInterval,
  price: item.price,
  quantity: 1,
  ...(index === undefined ? {} : { index }),
})

export const useGtmEvents = () => {
  const { $gtm } = useNuxtApp()

  const trackFileDownload = (payload: FileDownloadEvent) => {
    if (!$gtm) {
      console.warn('[GTM] Not initialized')
      return
    }

    $gtm.push('file_download_click', payload)
    console.log('[GTM] file_download_click', payload)
  }

  const trackPayment = (payload: PaymentEvent) => {
    if (!$gtm) {
      console.warn('[GTM] Not initialized')
      return
    }

    $gtm.push('payment', payload)
    console.log('[GTM] payment', payload)
  }

  const trackVerifyPayment = (payload: PaymentVerifyEvent) => {
    if (!$gtm) {
      console.warn('[GTM] Not initialized')
      return
    }

    $gtm.push('stripe_payment_complete', payload)
    console.log('[GTM] verify payment', payload)
  }

  const trackSignUp = (payload: SignUpEvent) => {
    if (!$gtm) {
      console.warn('[GTM] Not initialized')
      return
    }

    $gtm.push('sign_up', payload)
  }

  // GA4's built-in ecommerce events: view_item_list -> select_item -> begin_checkout -> purchase give its own purchase
  // funnel. app_platform tells the installed app from the website, which GA4 doesn't know by itself.
  const trackEcommerce = (event: string, ecommerce: Record<string, unknown>) => {
    if (!$gtm) {
      console.warn('[GTM] Not initialized')
      return
    }

    $gtm.pushEcommerce(event, ecommerce, { app_platform: visitorPlatform() })
  }

  const trackPlansShown = (items: PlanItem[]) =>
    trackEcommerce('view_item_list', { ...PLAN_LIST, items: items.map(toItem) })

  const trackPlanSelected = (item: PlanItem) =>
    trackEcommerce('select_item', { ...PLAN_LIST, items: [toItem(item)] })

  /** Call right before leaving for the payment page: the purchase event is sent when the visitor is back. */
  const trackCheckoutStarted = (paymentId: number, checkout: Checkout) => {
    try {
      localStorage.setItem(CHECKOUT_KEY, JSON.stringify({ paymentId, ...checkout }))
    }
    catch {
      // Blocked: the purchase is then sent without its value.
    }
    trackEcommerce('begin_checkout', { currency: checkout.currency, value: checkout.item.price, items: [toItem(checkout.item)] })
  }

  const readCheckout = (paymentId: string): Checkout | null => {
    try {
      const stored = JSON.parse(localStorage.getItem(CHECKOUT_KEY) ?? 'null')
      return String(stored?.paymentId) === paymentId ? stored : null
    }
    catch {
      return null
    }
  }

  // Our payment id is the transaction_id: GA4 counts one purchase per id, so a reload of the verify page isn't a second sale.
  const trackPurchase = (paymentId: string) => {
    const checkout = readCheckout(paymentId)
    trackEcommerce('purchase', {
      transaction_id: paymentId,
      ...(checkout ? { currency: checkout.currency, value: checkout.item.price, items: [toItem(checkout.item)] } : {}),
    })
  }

  return {
    trackFileDownload,
    trackPayment,
    trackVerifyPayment,
    trackSignUp,
    trackPlansShown,
    trackPlanSelected,
    trackCheckoutStarted,
    trackPurchase,
  }
}
