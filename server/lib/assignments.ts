import type { Db } from './db'
import {
  DomainError, getAssignment, getAssignmentByAttempt, getAttempt, getDemoTemplate, getLesson,
  getSeedLessonId, getSeedStudents, saveAssignment,
} from './repo'
import { resolveAi } from './ai/config'
import { buildAssignmentInput, generateAssignmentWithAi, produceAssignment } from './ai/generation'
import type { AiProvider } from './ai/provider'
import { SHOWCASE_LESSON_KEY } from './seed-data'
import type { Level } from '../../shared/domain'

/** Генерирует (ИИ или демо) и сохраняет задание для попытки с заданным уровнем. */
export async function createAssignmentForAttempt(db: Db, attemptId: number, level: Level, provider?: AiProvider | null) {
  const attempt = getAttempt(db, attemptId)
  const lesson = getLesson(db, attempt.lessonId)
  const p = provider === undefined ? resolveAi().provider : provider
  const result = await produceAssignment({
    provider: p,
    input: buildAssignmentInput(lesson, attempt, level),
    template: getDemoTemplate(db, lesson.id, level),
  })
  const id = saveAssignment(db, { attemptId, level, ...result })
  return getAssignment(db, id)
}

function firstAttempt(db: Db, lessonId: number, studentId: number): number | null {
  const r = db.prepare('SELECT id FROM attempts WHERE lesson_id = ? AND student_id = ? ORDER BY id ASC LIMIT 1').get(lessonId, studentId) as any
  return r?.id ?? null
}

export function getShowcase(db: Db) {
  const lessonId = getSeedLessonId(db, SHOWCASE_LESSON_KEY)
  if (!lessonId) throw new DomainError(404, 'Демонстрационное занятие не найдено. Выполните npm run db:reset.')
  const lesson = getLesson(db, lessonId)
  const students = getSeedStudents(db).map((s) => {
    const attemptId = firstAttempt(db, lessonId, s.id)
    if (!attemptId) return null
    const attempt = getAttempt(db, attemptId)
    return {
      key: s.seedKey, nickname: s.nickname, bio: s.bio, interests: s.interests,
      attempt: {
        correct: attempt.correct, total: attempt.total, percent: attempt.percent, level: attempt.level,
        weakTopics: attempt.weakTopics,
        answers: attempt.review.map((r) => ({ topic: r.topic, isCorrect: r.isCorrect })),
      },
      assignment: getAssignmentByAttempt(db, attemptId),
    }
  }).filter(Boolean)
  return {
    lesson: { id: lesson.id, title: lesson.title, subject: lesson.subject, goals: lesson.goals, questionCount: lesson.questions.length },
    students,
  }
}

export async function generateShowcaseLive(db: Db, provider: AiProvider, studentKey: string) {
  const lessonId = getSeedLessonId(db, SHOWCASE_LESSON_KEY)
  const student = getSeedStudents(db).find((s) => s.seedKey === studentKey)
  if (!lessonId || !student) throw new DomainError(404, 'Демонстрационный профиль не найден')
  const attemptId = firstAttempt(db, lessonId, student.id)
  if (!attemptId) throw new DomainError(404, 'Нет демонстрационной попытки')
  const attempt = getAttempt(db, attemptId)
  const content = await generateAssignmentWithAi(provider, buildAssignmentInput(getLesson(db, lessonId), attempt, attempt.level))
  return {
    source: provider.id, model: provider.model, content, level: attempt.level,
    notice: `Сгенерировано моделью ${provider.model} прямо сейчас. Уровень назначен алгоритмом приложения.`,
  }
}
