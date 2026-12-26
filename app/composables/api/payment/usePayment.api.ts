import type {
  ApiResult,
  AppError,
  PayloadPaymentDTO,
  PaymentDTO,
  PaymentSummaryDTO,
  PaymentSummaryGetParams,
} from '@/types'

const KEY = 'redirect_after_payment'
const loadingPayment = ref(false)
const loadingVerifyPayment = ref(false)
const loadingPaymentSummary = ref(false)
const paymentSummary = ref<PaymentSummaryDTO[]>([])
// The rows are paid payments with the refunds added beside them, so the per-kind amounts leave the refunds out.
const refundsBesidePaid = ref(false)

export const usePayment = () => {
  const { $toast } = useNuxtApp()
  const { localTimeZone } = useDateTime()

  const startPayment = async (payload: PayloadPaymentDTO) => {
    try {
      loadingPayment.value = true
      const response = await useApiService.post<
        ApiResult<PaymentDTO>
      >(
        '/api/v2/payments',
        { ...payload },
      )
      if (!response.succeeded) {
        $toast.error('The operation failed. Please try again later.')
      }

      return response
    }
    catch (err: unknown) {
      const error = err as AppError
      if (error.response?.status === 400) {
        $toast.error(error.response.data?.message || '')
      }
      return {
        succeeded: false,
        data: undefined,
        message: 'The operation failed. Please try again later.',
      }
    }
    finally {
      loadingPayment.value = false
    }
  }

  const verifyPayment = async (id: string, transactionId: string) => {
    try {
      loadingVerifyPayment.value = true
      const response = await useApiService.post<
        ApiResult<boolean>
      >(
        `/api/v2/payments/${id}/verify`,
        {
          transactionId: transactionId,
        },
      )
      return response
    }
    catch (err: unknown) {
      const error = err as AppError
      if (error.response?.status === 400) {
        $toast.error(error.response.data?.message || '')
      }
      return {
        succeeded: false,
        data: undefined,
        message: 'The operation failed. Please try again later.',
      }
    }
    finally {
      loadingVerifyPayment.value = false
    }
  }

  const savePathRedirect = (path: string) => {
    localStorage.setItem(KEY, path)
  }

  const getPathRedirect = () => {
    const val = localStorage.getItem(KEY)
    return val
  }

  const removePathRedirect = () => {
    localStorage.removeItem(KEY)
  }

  const getPaymentSummary = async (params?: PaymentSummaryGetParams) => {
    loadingPaymentSummary.value = true
    try {
      const query: Record<string, string | number | boolean | null> = {
        UserId: params?.userId ?? '',
        StartDate: params?.startDate ?? '',
        EndDate: params?.endDate ?? '',
        Gateway: params?.gateway ?? '',
        Status: params?.status ?? '',
        Currency: params?.currency ?? '',
        Kind: params?.kind ?? '',
        // The viewer's own zone, so StartDate/EndDate and the per-day buckets are their calendar days
        // rather than UTC days.
        TimeZone: localTimeZone(),
      }
      const fetchSummary = (extra?: Record<string, string>) => useApiService.get<
        ApiResult<PaymentSummaryDTO[]>
      >('/api/v2/finance/payments/summary', { ...query, ...extra })
      // A refund takes a payment out of "Paid", so the paid view also asks for the refunds and shows them beside it.
      // They are extra: without them (an older backend) the paid payments still show.
      const withRefunds = params?.status === 'Paid'
      const [response, refunds] = await Promise.all([
        fetchSummary(),
        withRefunds ? fetchSummary({ Status: 'Refunded' }).catch(() => null) : null,
      ])
      refundsBesidePaid.value = withRefunds
      if (response.succeeded && response.data) {
        const refundsByDate = new Map((refunds?.data ?? []).map(item => [item.date, item]))
        paymentSummary.value = withRefunds
          ? response.data.map((item) => {
              const refund = refundsByDate.get(item.date)
              return { ...item, refundedAmount: refund?.refundedAmount ?? 0, refundedCount: refund?.refundedCount ?? 0 }
            })
          : response.data
      }
      else {
        paymentSummary.value = []
      }
    }
    catch (err: unknown) {
      const error = err as AppError
      if (error.response?.status === 400) {
        $toast.error(error.response.data?.message || '')
      }
      paymentSummary.value = []
    }
    finally {
      loadingPaymentSummary.value = false
    }
  }

  return { startPayment, loadingPayment, savePathRedirect, getPathRedirect, removePathRedirect, verifyPayment, loadingVerifyPayment, getPaymentSummary, paymentSummary, refundsBesidePaid, loadingPaymentSummary }
}
