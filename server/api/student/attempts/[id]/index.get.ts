import { getAssignmentByAttempt, getAttempt } from '../../../../lib/repo'
export default api((event) => {
  const id = idParam(event)
  return { attempt: getAttempt(useDb(), id), assignment: getAssignmentByAttempt(useDb(), id) }
})
