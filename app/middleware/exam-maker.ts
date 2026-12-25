import { defineNuxtRouteMiddleware, navigateTo } from 'nuxt/app'

// Teachers and admins make exams (the backend's exam builder allows only them). A user who hasn't picked Teacher or
// Student yet goes to the type picker first, as the user-type middleware did before, so they can become a teacher;
// a student gets the 403.
export default defineNuxtRouteMiddleware(() => {
  const { canAddExam, hasChosenUserType } = useUserPermissions()

  if (canAddExam.value) return

  if (!hasChosenUserType.value) return navigateTo('/user/type')

  return showError({
    statusCode: 403,
    statusMessage: 'Access Denied!',
  })
})
