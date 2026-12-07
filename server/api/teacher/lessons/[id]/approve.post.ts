import { approveTest, getLesson } from '../../../../lib/repo'
export default api((event) => {
  const id = idParam(event)
  approveTest(useDb(), id)
  return getLesson(useDb(), id)
})
