import type { LessonStatus, QuestionDraft } from '~~/shared/domain'

export interface TeacherQuestion extends QuestionDraft { id?: number }
export interface TeacherLesson {
  id: number
  title: string
  subject: string
  status: LessonStatus
  testApproved: boolean
  questionCount: number
  attemptCount: number
  isDemo: boolean
  lecture: string
  goals: string[]
  questions: TeacherQuestion[]
  checklist: { ok: boolean; label: string }[]
}

export async function useTeacherLesson() {
  const route = useRoute()
  const id = computed(() => Number(route.params.id))
  const res = await useFetch<TeacherLesson>(() => `/api/teacher/lessons/${id.value}`, { key: `t-lesson-${id.value}` })
  return { id, ...res }
}
