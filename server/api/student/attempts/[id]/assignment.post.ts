import { getAssignmentByAttempt, getAttempt } from '../../../../lib/repo'
import { createAssignmentForAttempt } from '../../../../lib/assignments'
// Создаёт задание один раз; повторный вызов возвращает сохранённое.
export default api(async (event) => {
  const id = idParam(event)
  const existing = getAssignmentByAttempt(useDb(), id)
  if (existing) return existing
  return await createAssignmentForAttempt(useDb(), id, getAttempt(useDb(), id).level)
})
