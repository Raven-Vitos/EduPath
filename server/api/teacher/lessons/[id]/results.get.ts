import { getLesson, listLessonResults } from '../../../../lib/repo'
export default api((event) => {
  const id = idParam(event)
  const l = getLesson(useDb(), id)
  return { lesson: { id: l.id, title: l.title, subject: l.subject, status: l.status }, results: listLessonResults(useDb(), id) }
})
