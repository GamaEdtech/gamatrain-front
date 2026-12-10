import type { ApiResult } from '@/types'

/**
 * The test maker's exams and questions, through the backend's exam builder (`examBuilder`). gama-api, which the test
 * maker called until 2026-12-09, is shut down.
 *
 * The test maker's pages were written for gama-api's answers, so each call here answers in that shape:
 * `{ status: 1 | 0, succeeded, data, message }`, with gama-api's field names (section, base, lesson, q_file, answer_a,
 * true_answer...). Ids, levels and the correct option stay numbers; the pages compare them with `==`.
 */

const BASE = '/api/v2/examBuilder'

type Id = number | string

/** A test maker answer in gama-api's shape. */
export interface LegacyResult<T> {
  status: 0 | 1
  succeeded: boolean
  data: T
  message: string
}

interface BuilderExam {
  id: number
  title?: string | null
  boardId?: number | null
  gradeId?: number | null
  subjectId?: number | null
  paperId?: number | null
  durationMinutes?: number | null
  level?: number | null
  year?: number | null
  sessionMonth?: number | null
  negativeMarking?: boolean
  pastPaperId?: number | null
  questionIds?: number[]
  topics?: { id: number, title?: string | null }[]
  status?: number
}

interface DraftQuestion {
  id: number
  type?: string | null
  html?: string | null
  image?: string | null
  options?: (string | null)[]
  optionImages?: (string | null)[]
  correct?: number
  answerHtml?: string | null
  answerImage?: string | null
  owner?: boolean
}

interface BankQuestion {
  id: number
  type?: string | null
  questionHtml?: string | null
  optionsHtml?: (string | null)[]
  correctOption?: number | null
  answerHtml?: string | null
  questionImage?: string | null
  optionImages?: (string | null)[]
  answerImage?: string | null
  level?: number | null
  subject?: string | null
  topicTitles?: string[]
  owner?: boolean
  status?: number
}

interface EditableQuestion {
  id: number
  boardId?: number | null
  gradeId?: number | null
  subjectId?: number | null
  topicId?: number | null
  level?: number | null
  type?: string | null
  questionHtml?: string | null
  optionsHtml?: (string | null)[]
  correctOption?: number | null
  answerHtml?: string | null
  resource?: string | null
  imageOptions?: boolean
  questionFile?: string | null
  optionFiles?: (string | null)[]
  answerFile?: string | null
  questionImage?: string | null
  optionImages?: (string | null)[]
  answerImage?: string | null
}

/** The test maker's exam form, in gama-api's field names. */
export interface LegacyExamForm {
  section?: Id | null
  base?: Id | null
  lesson?: Id | null
  topics?: Id[]
  exam_type?: Id | null
  title?: string
  duration?: Id | null
  level?: Id | null
  negative_point?: boolean | string | number
  edu_year?: Id | null
  edu_month?: Id | null
  paperID?: Id | null
}

/** The test maker's question form, in gama-api's field names; the `*_file` fields hold upload keys. */
export interface LegacyQuestionForm {
  section?: Id | null
  base?: Id | null
  lesson?: Id | null
  topic?: Id | null
  level?: Id | null
  type?: string
  question?: string
  true_answer?: Id | null
  answer_a?: string
  answer_b?: string
  answer_c?: string
  answer_d?: string
  answer_full?: string
  testImgAnswers?: boolean | string | number
  q_file?: string | null
  a_file?: string | null
  b_file?: string | null
  c_file?: string | null
  d_file?: string | null
  answer_full_file?: string | null
}

const number = (value: unknown): number | null => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

const truthy = (value: unknown) => value === true || value === 1 || value === '1' || value === 'true'

const firstError = (response: ApiResult<unknown> | undefined) =>
  response?.errors?.[0]?.message || 'The operation failed. Please try again later.'

const legacy = <T>(response: ApiResult<unknown> | undefined, data: T): LegacyResult<T> => ({
  status: response?.succeeded ? 1 : 0,
  succeeded: !!response?.succeeded,
  data,
  message: response?.succeeded ? 'done' : firstError(response),
})

const failed = <T>(data: T, error: unknown): LegacyResult<T> => ({
  status: 0,
  succeeded: false,
  data,
  message: (error as { message?: string })?.message || 'The operation failed. Please try again later.',
})

/** A question of an exam (or of the bank), as the test maker's lists render it. */
const fromDraftQuestion = (q: DraftQuestion) => ({
  id: q.id,
  type: q.type ?? '',
  question: q.html ?? '',
  q_file: q.image ?? '',
  answer_a: q.options?.[0] ?? '',
  answer_b: q.options?.[1] ?? '',
  answer_c: q.options?.[2] ?? '',
  answer_d: q.options?.[3] ?? '',
  a_file: q.optionImages?.[0] ?? '',
  b_file: q.optionImages?.[1] ?? '',
  c_file: q.optionImages?.[2] ?? '',
  d_file: q.optionImages?.[3] ?? '',
  true_answer: q.correct || '',
  answer_full: q.answerHtml ?? '',
  answer_full_file: q.answerImage ?? '',
  owner: !!q.owner,
})

const fromBankQuestion = (q: BankQuestion) => ({
  id: q.id,
  type: q.type ?? '',
  question: q.questionHtml ?? '',
  q_file: q.questionImage ?? '',
  answer_a: q.optionsHtml?.[0] ?? '',
  answer_b: q.optionsHtml?.[1] ?? '',
  answer_c: q.optionsHtml?.[2] ?? '',
  answer_d: q.optionsHtml?.[3] ?? '',
  a_file: q.optionImages?.[0] ?? '',
  b_file: q.optionImages?.[1] ?? '',
  c_file: q.optionImages?.[2] ?? '',
  d_file: q.optionImages?.[3] ?? '',
  true_answer: q.correctOption || '',
  answer_full: q.answerHtml ?? '',
  answer_full_file: q.answerImage ?? '',
  // The lists compare the level with '1', '2' and '3'.
  level: q.level ? String(q.level) : '',
  lesson_title: q.subject ?? '',
  topics_title: (q.topicTitles ?? []).join(', '),
  owner: !!q.owner,
  status: q.status,
})

/** An exam as the test maker's forms read it (gama-api's `exams/info`). */
const fromExam = (exam: BuilderExam) => ({
  id: exam.id,
  title: exam.title ?? '',
  section: exam.boardId ?? null,
  base: exam.gradeId ?? null,
  lesson: exam.subjectId ?? null,
  topics: (exam.topics ?? []).map(t => t.id),
  exam_type: exam.paperId ?? null,
  duration: exam.durationMinutes ?? null,
  level: exam.level ? String(exam.level) : '',
  edu_year: exam.year ?? null,
  edu_month: exam.sessionMonth ?? null,
  negative_point: !!exam.negativeMarking,
  paperID: exam.pastPaperId ?? null,
  tests: (exam.questionIds ?? []).map(id => String(id)),
  status: exam.status,
})

const toExamRequest = (form: LegacyExamForm) => ({
  boardId: number(form.section) ?? 0,
  gradeId: number(form.base) ?? 0,
  subjectId: number(form.lesson) ?? 0,
  paperId: number(form.exam_type) ?? 0,
  durationMinutes: number(form.duration) ?? 0,
  title: form.title ?? '',
  negativeMarking: truthy(form.negative_point),
  level: number(form.level),
  year: number(form.edu_year),
  sessionMonth: number(form.edu_month),
  pastPaperId: number(form.paperID),
  topicIds: (form.topics ?? []).map(number).filter((t): t is number => t !== null),
})

const toQuestionRequest = (form: LegacyQuestionForm) => {
  const type = form.type || 'fourchoice'
  const choices = type === 'fourchoice' ? 4 : ['twochoice', 'tf'].includes(type) ? 2 : 0
  const options = [form.answer_a, form.answer_b, form.answer_c, form.answer_d].slice(0, choices).map(t => t ?? '')
  const optionFiles = [form.a_file, form.b_file, form.c_file, form.d_file].slice(0, choices).map(t => t || '')
  const imageOptions = truthy(form.testImgAnswers)
  return {
    boardId: number(form.section),
    gradeId: number(form.base),
    subjectId: number(form.lesson),
    topicId: number(form.topic),
    level: number(form.level),
    type,
    questionHtml: form.question ?? '',
    optionsHtml: options,
    correctOption: choices ? number(form.true_answer) : null,
    answerHtml: form.answer_full ?? '',
    imageOptions,
    // A key left out keeps the question's image (the backend's rule).
    questionFile: form.q_file || undefined,
    optionFiles: imageOptions ? optionFiles : [],
    answerFile: form.answer_full_file || undefined,
  }
}

/** A base64 data url (the cropper's output) as a file to upload. */
const dataUrlToFile = (dataUrl: string, name: string) => {
  const [head, body] = dataUrl.split(',')
  const type = /data:([^;]+)/.exec(head ?? '')?.[1] || 'image/png'
  const bytes = Uint8Array.from(atob(body ?? ''), c => c.charCodeAt(0))
  return new File([bytes], `${name}.${type.split('/')[1] || 'png'}`, { type })
}

export const useExamBuilder = () => {
  /** The caller's unpublished draft exam id (a teacher has one at a time), or null. */
  const getCurrentDraft = async (): Promise<number | null> => {
    try {
      const response = await useApiService.get<ApiResult<number | null>>(`${BASE}/current`)
      return response.succeeded ? (response.data ?? null) : null
    }
    catch {
      return null
    }
  }

  const getExam = async (examId: Id) => {
    try {
      const response = await useApiService.get<ApiResult<BuilderExam>>(`${BASE}/exams/${examId}`)
      return legacy(response, response.succeeded && response.data ? fromExam(response.data) : null)
    }
    catch (error) {
      return failed(null, error)
    }
  }

  /** Creates the caller's draft (no id) or changes their exam; `data.id` is the exam's id. */
  const saveExam = async (examId: Id | null | undefined, form: LegacyExamForm) => {
    try {
      const body = toExamRequest(form)
      const response = examId
        ? await useApiService.put<ApiResult<number>>(`${BASE}/exams/${examId}`, body)
        : await useApiService.post<ApiResult<number>>(`${BASE}/exams`, body)
      return legacy(response, { id: response.succeeded ? response.data : null })
    }
    catch (error) {
      return failed({ id: null }, error)
    }
  }

  const deleteExam = async (examId: Id) => {
    try {
      const response = await useApiService.remove<ApiResult<unknown>>(`${BASE}/exams/${examId}`)
      return legacy(response, { message: response.succeeded ? 'done' : firstError(response) })
    }
    catch (error) {
      return failed({ message: '' }, error)
    }
  }

  /** Replaces the exam's whole question list, in this order. */
  const setExamQuestions = async (examId: Id, questionIds: Id[]) => {
    try {
      const ids = questionIds.map(number).filter((t): t is number => t !== null)
      const response = await useApiService.put<ApiResult<unknown>>(`${BASE}/exams/${examId}/questions`, { questionIds: ids })
      return legacy(response, null)
    }
    catch (error) {
      return failed(null, error)
    }
  }

  /** Adds one question at the end of the exam's list (the list is read first, since a change replaces it whole). */
  const addExamQuestion = async (examId: Id, questionId: Id) => {
    const exam = await getExam(examId)
    if (!exam.succeeded || !exam.data) return failed(null, { message: exam.message })
    const ids = exam.data.tests.includes(String(questionId)) ? exam.data.tests : [...exam.data.tests, String(questionId)]
    return setExamQuestions(examId, ids)
  }

  const publishExam = async (examId: Id) => {
    try {
      const response = await useApiService.post<ApiResult<unknown>>(`${BASE}/exams/${examId}/publish`, {})
      return legacy(response, { id: number(examId) })
    }
    catch (error) {
      return failed({ id: null }, error)
    }
  }

  /** The exam's questions in order, as the test maker's preview lists them. */
  const getExamQuestions = async (examId: Id) => {
    try {
      const response = await useApiService.get<ApiResult<DraftQuestion[]>>(`${BASE}/exams/${examId}/questions`)
      return legacy(response, response.succeeded ? (response.data ?? []).map(fromDraftQuestion) : [])
    }
    catch (error) {
      return failed([], error)
    }
  }

  /** The question bank (published questions and the caller's own; `mine` only theirs), newest first. */
  const searchBank = async (filter: { section?: Id | null, base?: Id | null, lesson?: Id | null, topic?: Id | null, mine?: boolean, page?: number, perpage?: number }) => {
    try {
      const response = await useApiService.get<ApiResult<{ list?: BankQuestion[], totalRecordsCount?: number }>>(`${BASE}/questions`, {
        boardId: number(filter.section) ?? undefined,
        gradeId: number(filter.base) ?? undefined,
        subjectId: number(filter.lesson) ?? undefined,
        topicId: number(filter.topic) ?? undefined,
        mine: filter.mine ? true : undefined,
        page: filter.page ?? 1,
        pageSize: filter.perpage ?? 20,
      })
      const list = response.succeeded ? (response.data?.list ?? []).map(fromBankQuestion) : []
      return legacy(response, { list, num: response.data?.totalRecordsCount ?? list.length })
    }
    catch (error) {
      return failed({ list: [], num: 0 }, error)
    }
  }

  /**
   * One of the caller's own questions for the edit form: gama-api's field names, with each `*_file` holding the image's
   * stored key (what a change sends back) and `*_file_url` its link (for the preview).
   */
  const getQuestion = async (questionId: Id) => {
    try {
      const response = await useApiService.get<ApiResult<EditableQuestion>>(`${BASE}/questions/${questionId}`)
      const q = response.succeeded ? response.data : null
      return legacy(response, q
        ? {
            id: q.id,
            section: q.boardId ?? null,
            base: q.gradeId ?? null,
            lesson: q.subjectId ?? null,
            topic: q.topicId ?? null,
            level: q.level ? String(q.level) : '',
            type: q.type ?? 'fourchoice',
            question: q.questionHtml ?? '',
            true_answer: q.correctOption ? String(q.correctOption) : '',
            answer_a: q.optionsHtml?.[0] ?? '',
            answer_b: q.optionsHtml?.[1] ?? '',
            answer_c: q.optionsHtml?.[2] ?? '',
            answer_d: q.optionsHtml?.[3] ?? '',
            answer_full: q.answerHtml ?? '',
            testImgAnswers: !!q.imageOptions,
            q_file: q.questionFile ?? '',
            a_file: q.optionFiles?.[0] ?? '',
            b_file: q.optionFiles?.[1] ?? '',
            c_file: q.optionFiles?.[2] ?? '',
            d_file: q.optionFiles?.[3] ?? '',
            answer_full_file: q.answerFile ?? '',
            q_file_url: q.questionImage ?? '',
            a_file_url: q.optionImages?.[0] ?? '',
            b_file_url: q.optionImages?.[1] ?? '',
            c_file_url: q.optionImages?.[2] ?? '',
            d_file_url: q.optionImages?.[3] ?? '',
            answer_full_file_url: q.answerImage ?? '',
          }
        : null)
    }
    catch (error) {
      return failed(null, error)
    }
  }

  /** Adds a question (no id) or changes one of the caller's; `data.id` is its id. */
  const saveQuestion = async (questionId: Id | null | undefined, form: LegacyQuestionForm) => {
    try {
      const body = toQuestionRequest(form)
      const response = questionId
        ? await useApiService.put<ApiResult<number>>(`${BASE}/questions/${questionId}`, body)
        : await useApiService.post<ApiResult<number>>(`${BASE}/questions`, body)
      return legacy(response, { id: response.succeeded ? response.data : null })
    }
    catch (error) {
      return failed({ id: null }, error)
    }
  }

  const deleteQuestion = async (questionId: Id) => {
    try {
      const response = await useApiService.remove<ApiResult<unknown>>(`${BASE}/questions/${questionId}`)
      return legacy(response, null)
    }
    catch (error) {
      return failed(null, error)
    }
  }

  /** Stores a question image (a file, or the cropper's base64 data url); `data` is the key a question's image field takes. */
  const uploadImage = async (image: File | Blob | string, name = 'image') => {
    try {
      const file = typeof image === 'string' ? dataUrlToFile(image, name) : image
      const formData = new FormData()
      formData.append('file', file)
      const response = await useApiService.post<ApiResult<string>>(`${BASE}/uploads`, formData)
      return legacy(response, response.succeeded ? response.data : '')
    }
    catch (error) {
      return failed('', error)
    }
  }

  return {
    getCurrentDraft,
    getExam,
    saveExam,
    deleteExam,
    setExamQuestions,
    addExamQuestion,
    publishExam,
    getExamQuestions,
    searchBank,
    getQuestion,
    saveQuestion,
    deleteQuestion,
    uploadImage,
  }
}
