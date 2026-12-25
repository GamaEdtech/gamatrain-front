export const useUserPermissions = () => {
  const { user } = useUser()

  const canAddEducationalContent = computed(() => user.value?.roles?.includes('Teacher') ?? false)

  const hasChosenUserType = computed(() =>
    (user.value?.roles?.includes('Teacher') || user.value?.roles?.includes('Student')) ?? false,
  )

  const isAdmin = computed(() => user.value?.roles?.includes('Admin') ?? false)

  const canAddExam = computed(() =>
    (user.value?.roles?.includes('Teacher') || user.value?.roles?.includes('Admin')) ?? false,
  )

  return {
    canAddEducationalContent,
    hasChosenUserType,
    isAdmin,
    canAddExam,
  }
}
