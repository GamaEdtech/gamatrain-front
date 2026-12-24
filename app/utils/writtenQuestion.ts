// Written questions (descriptive, short answer, fill in the blank) are typed by the student instead of picked from options.
// The backend marks a short answer equal to the worked answer itself; the rest the student marks against the mark points.
const WRITTEN_TYPES = new Set(['descriptive', 'shortanswer', 'blank'])

export const isWrittenQuestionType = (type?: string | null) => !!type && WRITTEN_TYPES.has(type)

/** "1 mark", "3 marks". */
export const marksText = (marks: number) => `${marks} ${marks === 1 ? 'mark' : 'marks'}`
