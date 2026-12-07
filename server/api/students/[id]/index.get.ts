import { getStudent, listStudentAttempts } from '../../../lib/repo'
export default api((event) => {
  const id = idParam(event)
  return { student: getStudent(useDb(), id), attempts: listStudentAttempts(useDb(), id) }
})
