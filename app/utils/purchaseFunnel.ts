/** Words and numbers of the admin's purchase funnel page. */
const LABELS: Record<string, string> = {
  Pwa: 'Installed web app',
  AndroidApp: 'Android app',
  AiAssistant: 'AI assistants',
  Direct: 'Direct (no referrer)',
  Referral: 'Other websites',
}

export const NOT_RECORDED = 'Not recorded'

export const funnelLabel = (key: string | null) => key === null ? NOT_RECORDED : LABELS[key] ?? key

const countryNames = new Intl.DisplayNames('en', { type: 'region' })

export const countryLabel = (code: string | null) => {
  if (!code) return 'Unknown country'
  try {
    return countryNames.of(code) ?? code
  }
  catch {
    return code
  }
}

// The gateway's own codes. A code not listed is shown in plain words made from itself.
const DECLINES: Record<string, { label: string, hint: string }> = {
  insufficient_funds: { label: 'Not enough money on the card', hint: 'A cheaper plan or a shorter period may work.' },
  authentication_incomplete: { label: 'Bank confirmation not finished', hint: 'The bank asked for a code (3-D Secure) and it failed or was left.' },
  authentication_required: { label: 'Bank wants a confirmation', hint: 'The bank asks for a code (3-D Secure) for this payment.' },
  generic_decline: { label: 'Refused by the bank, no reason given', hint: 'Often a block on online or foreign payments.' },
  do_not_honor: { label: 'Refused by the bank, no reason given', hint: 'Often a block on online or foreign payments.' },
  transaction_not_allowed: { label: 'Card not allowed for this payment', hint: 'Often a local card that can\'t pay abroad.' },
  card_not_supported: { label: 'Card type not supported', hint: 'Another payment method may help in these countries.' },
  currency_not_supported: { label: 'Card can\'t pay in this currency', hint: 'A local currency price may help.' },
  incorrect_cvc: { label: 'Wrong security code', hint: 'A typing mistake.' },
  invalid_cvc: { label: 'Wrong security code', hint: 'A typing mistake.' },
  incorrect_number: { label: 'Wrong card number', hint: 'A typing mistake.' },
  invalid_number: { label: 'Wrong card number', hint: 'A typing mistake.' },
  expired_card: { label: 'Expired card', hint: '' },
  card_velocity_exceeded: { label: 'Card limit reached', hint: 'Too many payments or too much spent on the card.' },
  withdrawal_count_limit_exceeded: { label: 'Card limit reached', hint: 'Too many payments or too much spent on the card.' },
  processing_error: { label: 'Error while processing', hint: 'Not the customer\'s fault; trying again may work.' },
  highest_risk_level: { label: 'Blocked as risky', hint: 'Our payment provider blocked it, not the bank.' },
  fraudulent: { label: 'Blocked as risky', hint: 'The bank or our payment provider suspects fraud.' },
}

export const declineReason = (code: string) => {
  const known = DECLINES[code]
  if (known) return known
  const words = code.replaceAll('_', ' ')
  return { label: words.charAt(0).toUpperCase() + words.slice(1), hint: '' }
}

export const percentOf = (part: number, whole: number) => whole > 0 ? (part / whole) * 100 : 0

export const formatPercent = (value: number) => `${value > 0 && value < 10 ? value.toFixed(1) : Math.round(value)}%`

export const formatUsd = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
