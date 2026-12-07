import type { InterestSelection, Level } from '~~/shared/domain'

export interface StudentProfile { id: number; nickname: string; bio: string; interests: InterestSelection; isDemo: boolean }
export interface StudentAttemptRow {
  attemptId: number; lessonId: number; lessonTitle: string; subject: string; percent: number; level: Level
  assignmentLevel: Level | null
  createdAt: string; assignmentId: number | null; assignmentTitle: string | null
}

export async function useStudentProfile() {
  const route = useRoute()
  const sid = computed(() => Number(route.params.sid))
  const res = await useFetch<{ student: StudentProfile; attempts: StudentAttemptRow[] }>(() => `/api/students/${sid.value}`, { key: `student-${sid.value}` })
  return { sid, ...res }
}
