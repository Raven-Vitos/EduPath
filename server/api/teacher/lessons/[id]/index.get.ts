import { getLesson, publishChecklist } from '../../../../lib/repo'
export default api((event) => {
  const lesson = getLesson(useDb(), idParam(event))
  return { ...lesson, checklist: publishChecklist(lesson) }
})
