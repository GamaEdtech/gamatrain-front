import type {
  ApiResult,
  AppError,
  ProfileDTO,
  EditProfileDTO,
  DeleteProfileDTO,
  ChangePasswordDTO,
  GetDashboardDataDTO,
  AuthTokenDTO,
} from '@/types'
import { UserGroup } from '@/types'

const loadingGetItemById = ref(false)
const loadingEditItem = ref(false)
const loadingDeleteItem = ref(false)
const loadingCancelDeleteItem = ref(false)
const loadingSendDeleteCode = ref(false)
const loadingChangeGroup = ref(false)
const loadingChangePassword = ref(false)
const loadingSendChangePasswordCode = ref(false)
const loadingGetDashboardData = ref(false)
const NAME = 'Profile'

export const useProfile = () => {
  const { $toast } = useNuxtApp()
  const auth = useAuth()
  const { handleApiResponseError, handleApiCatchError, createApiFailure } = useApiErrorHandler()

  const getItemById = async (id: string) => {
    loadingGetItemById.value = true
    try {
      const response = await useApiService.get<
        ApiResult<ProfileDTO>
      >(`/api/v2/identities/profiles/${id}`, {}, {
        headers: {
          Authorization: `Bearer ${auth.getUserToken()}`,
        },
      })

      return response
    }
    catch (err: unknown) {
      const error = err as AppError
      if (error.response?.status === 400) {
        $toast.error(error.response.data?.message || '')
      }
      return {
        succeeded: false,
        message: 'The operation failed. Please try again later.',
        data: {},
      }
    }
    finally {
      loadingGetItemById.value = false
    }
  }

  const editItem = async (item: EditProfileDTO) => {
    loadingEditItem.value = true

    try {
      const formData = new FormData()

      if (item.cityId !== undefined) {
        formData.append(
          'CityId',
          item.cityId ? String(item.cityId) : '',
        )
      }

      if (item.schoolId !== undefined) {
        formData.append(
          'SchoolId',
          item.schoolId ? String(item.schoolId) : '',
        )
      }

      if (item.board !== undefined) {
        formData.append(
          'Board',
          item.board ? String(item.board) : '',
        )
      }

      if (item.grade !== undefined) {
        formData.append(
          'Grade',
          item.grade ? String(item.grade) : '',
        )
      }

      if (item.walletId !== undefined) {
        formData.append(
          'WalletId',
          item.walletId || '',
        )
      }

      if (item.biography !== undefined) {
        formData.append(
          'Biography',
          item.biography || '',
        )
      }

      if (item.currentStatusSentence !== undefined) {
        formData.append(
          'CurrentStatusSentence',
          item.currentStatusSentence || '',
        )
      }

      if (item.skills !== undefined) {
        if (item.skills.length) {
          item.skills.forEach((skill) => {
            formData.append('Skills', skill)
          })
        }
        else {
          formData.append('Skills', '')
        }
      }

      if (item.firstName) {
        formData.append('FirstName', item.firstName)
      }

      if (item.lastName) {
        formData.append('LastName', item.lastName)
      }

      if (item.group) {
        formData.append('Group', String(item.group))
      }

      if (item.handle) {
        formData.append('Handle', item.handle)
      }

      if (item.gender) {
        formData.append('Gender', item.gender)
      }

      if (item.profileVisibility) {
        formData.append(
          'ProfileVisibility',
          item.profileVisibility,
        )
      }

      if (item.avatar) {
        formData.append('Avatar', item.avatar)
      }

      const response = await useApiService.put<
        ApiResult<boolean>
      >(
        '/api/v2/identities/profiles',
        formData,
      )

      if (response.succeeded) {
        $toast.success(`${NAME} edited successfully!`)
      }
      else {
        $toast.error(
          'The operation failed. Please try again later.',
        )
      }

      return response
    }
    catch (err: unknown) {
      const error = err as AppError

      if (error.response?.status === 400) {
        $toast.error(
          error.response.data?.message || '',
        )
      }
      else {
        $toast.error(
          'The operation failed. Please try again later.',
        )
      }

      return {
        succeeded: false,
        message:
        'The operation failed. Please try again later.',
      }
    }
    finally {
      loadingEditItem.value = false
    }
  }

  /** Emails the user a one-time code to confirm deleting the account. Data is the masked address it went to. */
  const sendDeleteCode = async () => {
    try {
      loadingSendDeleteCode.value = true
      const response = await useApiService.post<
        ApiResult<string>
      >(
        '/api/v2/identities/profiles/delete-code',
      )
      if (!response.succeeded) {
        handleApiResponseError(response)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<string>(err, '')
    }
    finally {
      loadingSendDeleteCode.value = false
    }
  }

  const deleteItem = async (item: DeleteProfileDTO) => {
    try {
      loadingDeleteItem.value = true
      const response = await useApiService.remove<
        ApiResult<boolean>
      >(
        '/api/v2/identities/profiles',
        { ...item },
      )
      if (response.succeeded) {
        $toast.success('Permanently delete your account and related data. You’ll have 7 days to cancel this request before your account is permanently deleted.')
      }
      else {
        if (response.errors && response.errors.length > 0) {
          $toast.error(response.errors[0].message || '')
        }
        else {
          $toast.error('The operation failed. Please try again later.')
        }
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
        message: 'The operation failed. Please try again later.',
        data: {},
      }
    }
    finally {
      loadingDeleteItem.value = false
    }
  }

  const cancelDeleteItem = async () => {
    try {
      loadingCancelDeleteItem.value = true
      const response = await useApiService.patch<
        ApiResult<boolean>
      >(
        '/api/v2/identities/profiles/recover',
        {},
      )
      if (response.succeeded) {
        $toast.success('Canceling profile deletion was successful.')
      }
      else {
        if (response.errors && response.errors.length > 0) {
          $toast.error(response.errors[0].message || '')
        }
        else {
          $toast.error('The operation failed. Please try again later.')
        }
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
        message: 'The operation failed. Please try again later.',
        data: {},
      }
    }
    finally {
      loadingCancelDeleteItem.value = false
    }
  }

  // Sets the user type and its role on the new backend only (the legacy-auth route also told the old backend).
  const changeGroup = async (group: UserGroup) => {
    try {
      loadingChangeGroup.value = true
      const response = await useApiService.put<
        ApiResult<boolean>
      >(
        '/api/v2/identities/profiles/role',
        { role: group === UserGroup.Teacher ? 'Teacher' : 'Student' },
      )
      if (response.succeeded) {
        $toast.success('Update group was successful.')
      }
      else {
        handleApiResponseError(response)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<boolean>(err, false)
    }
    finally {
      loadingChangeGroup.value = false
    }
  }

  // Emails the signed-in user a code to change their password, to the account's own address. Answers it, masked.
  const sendChangePasswordCode = async () => {
    try {
      loadingSendChangePasswordCode.value = true
      const response = await useApiService.post<
        ApiResult<string>
      >(
        '/api/v2/identities/password/code',
      )
      if (!response.succeeded) {
        handleApiResponseError(response)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<string>(err, '')
    }
    finally {
      loadingSendChangePasswordCode.value = false
    }
  }

  // The code from sendChangePasswordCode and the new password; no old password needed.
  // A new password ends every session of the user, this one included, so the backend answers a new token for this
  // device: keep it, or the next call is refused and the user is signed out.
  const changePassword = async (item: ChangePasswordDTO) => {
    try {
      loadingChangePassword.value = true
      const response = await useApiService.put<
        ApiResult<AuthTokenDTO>
      >('/api/v2/identities/password', { ...item })

      if (response.succeeded && response.data?.token) {
        auth.setUserToken(response.data.token)
        $toast.success('Password changed. You\'ve been signed out on your other devices.')
      }
      else if (response.succeeded) {
        // A backend that answers no token has ended this session too: ask for the new password instead of failing later.
        auth.clearAuth()
        useUser().cleanUser()
        $toast.info('Password changed. Sign in again with your new password.')
      }
      else {
        handleApiResponseError(response)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<AuthTokenDTO>(err, null)
    }
    finally {
      loadingChangePassword.value = false
    }
  }

  const getDashboardData = async () => {
    loadingGetDashboardData.value = true
    try {
      const response = await useApiService.get<
        ApiResult<GetDashboardDataDTO>
      >('/api/v2/identities/dashboard')

      if (response.succeeded && response.data) {
        return response
      }

      handleApiResponseError(response)
      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<GetDashboardDataDTO>(err)
    }
    finally {
      loadingGetDashboardData.value = false
    }
  }

  return {
    getItemById, loadingGetItemById, editItem, loadingEditItem, deleteItem, loadingDeleteItem, sendDeleteCode, loadingSendDeleteCode, cancelDeleteItem, loadingCancelDeleteItem, changeGroup, loadingChangeGroup, changePassword, loadingChangePassword, sendChangePasswordCode, loadingSendChangePasswordCode, getDashboardData, loadingGetDashboardData,
  }
}
