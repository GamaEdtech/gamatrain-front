// Pages for teachers and students ask a new account to pick one of the two first. An admin's account is a staff account
// and never picks one, so it goes straight in (the backend still checks each action).
export default defineNuxtRouteMiddleware(() => {
  const { hasChosenUserType, isAdmin } = useUserPermissions()

  if (hasChosenUserType.value || isAdmin.value)
    return
  return navigateTo('/user/type')
})
