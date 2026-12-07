import { createStudent, getStudent } from '../../lib/repo'
export default api(async (event) => {
  const b = await readBody(event)
  return getStudent(useDb(), createStudent(useDb(), b?.nickname))
})
