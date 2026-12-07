import { DomainError, getLesson, setPublished } from '../../../../lib/repo'
export default api(async (event) => {
  const id = idParam(event)
  const b = (await readBody(event)) ?? {}
  if (b.published !== undefined && typeof b.published !== 'boolean') throw new DomainError(400, 'Укажите статус публикации')
  setPublished(useDb(), id, b.published !== false)
  return getLesson(useDb(), id)
})
