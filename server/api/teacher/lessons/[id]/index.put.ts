import { DomainError, getLesson, updateLesson } from '../../../../lib/repo'
export default api(async (event) => {
  const id = idParam(event)
  const b = (await readBody(event)) ?? {}
  if (typeof b !== 'object' || Array.isArray(b) ||
      ['title', 'subject', 'lecture'].some((key) => key in b && typeof b[key] !== 'string') ||
      ('goals' in b && (!Array.isArray(b.goals) || b.goals.some((goal: unknown) => typeof goal !== 'string')))) {
    throw new DomainError(400, 'Проверьте название, дисциплину, лекцию и список целей')
  }
  const publicationNotice = updateLesson(useDb(), id, {
    title: b.title, subject: b.subject, lecture: b.lecture, goals: b.goals,
  })
  return { ...getLesson(useDb(), id), publicationNotice }
})
