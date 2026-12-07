import { createLesson } from '../../../lib/repo'
export default api(async (event) => {
  const body = await readBody(event)
  return { id: createLesson(useDb(), { title: String(body?.title ?? ''), subject: String(body?.subject ?? '') }) }
})
