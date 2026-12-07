import { getLesson, setPublished } from '../../../../lib/repo'
export default api(async (event) => {
  const id = idParam(event)
  const b = (await readBody(event)) ?? {}
  setPublished(useDb(), id, b.published !== false)
  return getLesson(useDb(), id)
})
