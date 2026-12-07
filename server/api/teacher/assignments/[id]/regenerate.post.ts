import { DomainError, getAssignment } from '../../../../lib/repo'
import { isLevel } from '../../../../../shared/domain'
import { createAssignmentForAttempt } from '../../../../lib/assignments'
export default api(async (event) => {
  const current = getAssignment(useDb(), idParam(event))
  const b = (await readBody(event)) ?? {}
  if (!isLevel(b.level)) throw new DomainError(400, 'Укажите уровень сложности')
  return await createAssignmentForAttempt(useDb(), current.attemptId, b.level)
})
