import { getLesson, updateLesson } from '../../../../lib/repo'
export default api(async (event) => {
  const id = idParam(event)
  const b = (await readBody(event)) ?? {}
  updateLesson(useDb(), id, {
    title: typeof b.title === 'string' ? b.title : undefined,
    subject: typeof b.subject === 'string' ? b.subject : undefined,
    lecture: typeof b.lecture === 'string' ? b.lecture : undefined,
    goals: Array.isArray(b.goals) ? b.goals.map(String) : undefined,
  })
  return getLesson(useDb(), id)
})
