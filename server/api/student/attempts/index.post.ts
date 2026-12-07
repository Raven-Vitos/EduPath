import { getAttempt, submitAttempt } from '../../../lib/repo'
export default api(async (event) => {
  const b = (await readBody(event)) ?? {}
  const id = submitAttempt(useDb(), {
    lessonId: Number(b.lessonId), studentId: Number(b.studentId), answers: b.answers, interests: b.interests,
  })
  return getAttempt(useDb(), id)
})
