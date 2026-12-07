import { getLesson, replaceQuestions } from '../../../../lib/repo'
export default api(async (event) => {
  const id = idParam(event)
  const b = await readBody(event)
  replaceQuestions(useDb(), id, b?.questions)
  return getLesson(useDb(), id)
})
