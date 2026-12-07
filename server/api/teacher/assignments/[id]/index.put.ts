import { DomainError, getAssignment, teacherUpdateAssignment } from '../../../../lib/repo'
import { validateTeacherAssignment } from '../../../../lib/ai/generation'
export default api(async (event) => {
  const id = idParam(event)
  const b = (await readBody(event)) ?? {}
  let content
  try {
    content = validateTeacherAssignment(b.content)
  } catch (e: any) {
    throw new DomainError(400, e.message)
  }
  teacherUpdateAssignment(useDb(), id, content, b.level)
  return getAssignment(useDb(), id)
})
