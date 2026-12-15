import { defineNuxtRouteMiddleware } from 'nuxt/app'

export default defineNuxtRouteMiddleware(() => {
  const { canAddExam } = useUserPermissions()

  if (!canAddExam) {
    return showError({
      statusCode: 403,
      statusMessage: 'Access Denied!',
    })
  }
})
