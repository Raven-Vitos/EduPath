import { getAttempt, submitAttempt } from '../../../lib/repo'
export default api(async (event) => {
  const b = (await readBody(event)) ?? {}
  const id = submitAttempt(useDb(), {
    lessonId: b.lessonId, studentId: b.studentId, answers: b.answers, interests: b.interests,
    submissionId: b.submissionId, questionIds: b.questionIds,
  })
  return getAttempt(useDb(), id)
})
