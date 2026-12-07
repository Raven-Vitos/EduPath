import { getAssignment, getAttempt } from '../../../../lib/repo'
export default api((event) => {
  const assignment = getAssignment(useDb(), idParam(event))
  return { assignment, attempt: getAttempt(useDb(), assignment.attemptId) }
})
