/**
 * Backend endpoint keys ("Area.Controller.Action", from GET identities/permissions) that a non-admin can be granted
 * one by one in User Management -> Permissions. An Admin passes every check without them.
 */
export const ADMIN_PERMISSIONS = {
  posts: {
    list: 'Admin.Posts.GetPosts',
    detail: 'Admin.Posts.GetPost',
    update: 'Admin.Posts.UpdatePost',
    confirm: 'Admin.Posts.ConfirmPost',
    reject: 'Admin.Posts.RejectPost',
    featured: 'Admin.Posts.SetPostFeatured',
    remove: 'Admin.Posts.RemovePost',
  },
  postComments: {
    list: 'Admin.Posts.GetPostComments',
    confirm: 'Admin.Posts.ConfirmPostComment',
    reject: 'Admin.Posts.RejectPostComment',
  },
  pastPapers: {
    list: 'Admin.PastPapers.GetPapers',
    detail: 'Admin.PastPapers.GetPaper',
    review: 'Admin.PastPapers.Review',
    score: 'Admin.PastPapers.SetScore',
    remove: 'Admin.PastPapers.Delete',
  },
  tutorials: {
    list: 'Admin.Tutorials.GetTutorials',
    detail: 'Admin.Tutorials.GetTutorial',
    create: 'Admin.Tutorials.CreateTutorial',
    update: 'Admin.Tutorials.UpdateTutorial',
    status: 'Admin.Tutorials.ChangeStatus',
    remove: 'Admin.Tutorials.DeleteTutorial',
    keywords: 'Admin.Tutorials.GenerateKeywords',
  },
  tutorialVideos: {
    list: 'Admin.TutorialVideos.GetVideos',
    detail: 'Admin.TutorialVideos.GetVideo',
    update: 'Admin.TutorialVideos.UpdateVideo',
    approve: 'Admin.TutorialVideos.ApproveVideo',
    reject: 'Admin.TutorialVideos.RejectVideo',
    retry: 'Admin.TutorialVideos.RetryVideo',
    cover: 'Admin.TutorialVideos.UpdateThumbnail',
    remove: 'Admin.TutorialVideos.DeleteVideo',
  },
  exams: {
    list: 'Admin.Exams.GetExams',
    detail: 'Admin.Exams.GetExam',
    update: 'Admin.Exams.UpdateExam',
    status: 'Admin.Exams.SetExamStatus',
    questions: 'Admin.Exams.SetExamQuestions',
    remove: 'Admin.Exams.DeleteExam',
    reviews: 'Admin.Exams.GetReviews',
    moderateReview: 'Admin.Exams.ModerateReview',
  },
  reports: {
    list: 'Admin.Reports.GetReports',
    status: 'Admin.Reports.SetStatus',
  },
  // Admins only (not delegable): the list shows participants' emails.
  examParticipations: {
    list: 'Admin.ExamParticipations.GetParticipations',
  },
  examQuestions: {
    list: 'Admin.ExamQuestions.GetQuestions',
    detail: 'Admin.ExamQuestions.GetQuestion',
    create: 'Admin.ExamQuestions.CreateQuestion',
    update: 'Admin.ExamQuestions.UpdateQuestion',
    status: 'Admin.ExamQuestions.SetQuestionStatus',
    remove: 'Admin.ExamQuestions.DeleteQuestion',
  },
  // The practice game's scenarios (questions told as missions).
  practiceScenarios: {
    list: 'Admin.PracticeScenarios.GetList',
    candidates: 'Admin.PracticeScenarios.GetCandidates',
    save: 'Admin.PracticeScenarios.Save',
    review: 'Admin.PracticeScenarios.Review',
    feedback: 'Admin.PracticeScenarios.Feedback',
    remove: 'Admin.PracticeScenarios.Delete',
  },
  topicMatches: {
    list: 'Admin.TopicMatches.GetMatches',
    add: 'Admin.TopicMatches.AddMatch',
    approve: 'Admin.TopicMatches.ApproveMatch',
    unapprove: 'Admin.TopicMatches.UnapproveMatch',
    remove: 'Admin.TopicMatches.RemoveMatch',
    suggest: 'Admin.TopicMatches.SuggestMatches',
  },
  // The curriculum model: the boards list opens the screens, a board edit stands for the right to change them.
  curriculum: {
    list: 'Admin.Curriculum.GetBoards',
    edit: 'Admin.Curriculum.UpdateBoard',
  },
  // Keyed by the admin location type (the URL segment), so a page can look up the current tab's permissions.
  locations: {
    countries: {
      list: 'Admin.Locations.GetCountries',
      detail: 'Admin.Locations.GetCountry',
      create: 'Admin.Locations.CreateCountry',
      update: 'Admin.Locations.UpdateCountry',
      remove: 'Admin.Locations.RemoveCountry',
    },
    states: {
      list: 'Admin.Locations.GetStates',
      detail: 'Admin.Locations.GetState',
      create: 'Admin.Locations.CreateState',
      update: 'Admin.Locations.UpdateState',
      remove: 'Admin.Locations.RemoveState',
    },
    cities: {
      list: 'Admin.Locations.GetCities',
      detail: 'Admin.Locations.GetCity',
      create: 'Admin.Locations.CreateCity',
      update: 'Admin.Locations.UpdateCity',
      remove: 'Admin.Locations.RemoveCity',
    },
  },
} as const

/**
 * Admin pages a non-admin can open, with every permission the page needs. The most specific path comes first;
 * `landing` pages are where a non-admin who opens /admin is sent. Any admin page not listed here is Admin-only.
 */
export const ADMIN_PAGE_ACCESS: { path: string, permissions: string[] | null, landing?: boolean }[] = [
  { path: '/admin/posts/comments', permissions: [ADMIN_PERMISSIONS.postComments.list], landing: true },
  { path: '/admin/posts/edit', permissions: [ADMIN_PERMISSIONS.posts.detail, ADMIN_PERMISSIONS.posts.update] },
  { path: '/admin/posts', permissions: [ADMIN_PERMISSIONS.posts.list], landing: true },
  // The download report is Admin-only, including inside the delegated past papers section.
  { path: '/admin/past-papers/download-reports', permissions: null },
  { path: '/admin/past-papers', permissions: [ADMIN_PERMISSIONS.pastPapers.list], landing: true },
  { path: '/admin/curriculum', permissions: [ADMIN_PERMISSIONS.curriculum.list], landing: true },
  { path: '/admin/tutorial-videos', permissions: [ADMIN_PERMISSIONS.tutorialVideos.list, ADMIN_PERMISSIONS.tutorialVideos.detail], landing: true },
  { path: '/admin/tutorials/edit', permissions: [ADMIN_PERMISSIONS.tutorials.detail] },
  { path: '/admin/tutorials', permissions: [ADMIN_PERMISSIONS.tutorials.list], landing: true },
  { path: '/admin/exam-questions/edit', permissions: [ADMIN_PERMISSIONS.examQuestions.detail] },
  { path: '/admin/exam-questions', permissions: [ADMIN_PERMISSIONS.examQuestions.list], landing: true },
  { path: '/admin/exam-reviews', permissions: [ADMIN_PERMISSIONS.exams.reviews], landing: true },
  { path: '/admin/reports', permissions: [ADMIN_PERMISSIONS.reports.list], landing: true },
  { path: '/admin/exams', permissions: [ADMIN_PERMISSIONS.exams.list], landing: true },
  { path: '/admin/exam-participations', permissions: [ADMIN_PERMISSIONS.examParticipations.list] },
  { path: '/admin/topic-matches', permissions: [ADMIN_PERMISSIONS.topicMatches.list], landing: true },
  { path: '/admin/practice/scenarios', permissions: [ADMIN_PERMISSIONS.practiceScenarios.list], landing: true },
  // The country list also feeds the country picker when adding a state or city, so it opens the page.
  { path: '/admin/locations', permissions: [ADMIN_PERMISSIONS.locations.countries.list], landing: true },
]
