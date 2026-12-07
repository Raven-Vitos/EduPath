// Доступ к данным и бизнес-правила. Функции принимают db явно — так их легко тестировать.
import type { Db } from './db'
import { tx } from './db'
import {
  gradeAnswers, isLevel, normalizeInterests, questionProblems,
  type AssignmentContent, type AssignmentSource, type InterestSelection, type Level,
  type LessonStatus, type QuestionDraft,
} from '../../shared/domain'

export class DomainError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message)
  }
}

const json = <T>(s: unknown, fallback: T): T => {
  try {
    return typeof s === 'string' ? (JSON.parse(s) as T) : fallback
  } catch {
    return fallback
  }
}

// ---------------- Занятия ----------------

export interface LessonSummary {
  id: number
  title: string
  subject: string
  status: LessonStatus
  testApproved: boolean
  questionCount: number
  attemptCount: number
  updatedAt: string
  isDemo: boolean
}

export interface Question extends QuestionDraft {
  id: number
}

export interface Lesson extends LessonSummary {
  lecture: string
  goals: string[]
  questions: Question[]
}

export function listLessons(db: Db, opts: { publishedOnly?: boolean } = {}): LessonSummary[] {
  const rows = db
    .prepare(
      `SELECT l.*, (SELECT COUNT(*) FROM questions q WHERE q.lesson_id = l.id) AS qc,
              (SELECT COUNT(*) FROM attempts a WHERE a.lesson_id = l.id) AS ac
       FROM lessons l ${opts.publishedOnly ? "WHERE l.status = 'published'" : ''}
       ORDER BY l.updated_at DESC, l.id DESC`,
    )
    .all() as any[]
  return rows.map(toSummary).filter((lesson) => !opts.publishedOnly || lesson.status === 'published')
}

function publicationChecklist(l: Pick<Lesson, 'title' | 'subject' | 'lecture' | 'goals' | 'questionCount' | 'testApproved'>) {
  return [
    { ok: !!l.title.trim() && !!l.subject.trim(), label: 'Указаны название и дисциплина' },
    { ok: l.lecture.trim().length >= 200, label: 'Текст лекции не короче 200 символов' },
    { ok: l.goals.some((goal) => typeof goal === 'string' && !!goal.trim()), label: 'Сформулирована хотя бы одна образовательная цель' },
    { ok: l.questionCount >= MIN_QUESTIONS, label: `В тесте не меньше ${MIN_QUESTIONS} вопросов` },
    { ok: l.testApproved, label: 'Тест утверждён преподавателем' },
  ]
}

function toSummary(r: any): LessonSummary {
  const summary: LessonSummary = {
    id: r.id, title: r.title, subject: r.subject, status: r.status,
    testApproved: !!r.test_approved, questionCount: r.qc ?? 0, attemptCount: r.ac ?? 0,
    updatedAt: r.updated_at, isDemo: !!r.seed_key,
  }
  if (summary.status === 'published' && publicationChecklist({ ...summary, lecture: r.lecture, goals: json(r.goals, []) }).some((item) => !item.ok)) {
    summary.status = 'draft'
  }
  return summary
}

function rowToQuestion(r: any): Question {
  return {
    id: r.id, text: r.text, options: json(r.options, ['', '', '', '']) as Question['options'],
    correctIndex: r.correct_index, explanation: r.explanation, topic: r.topic,
  }
}

export function getLesson(db: Db, id: number): Lesson {
  const r = db
    .prepare(
      `SELECT l.*, (SELECT COUNT(*) FROM questions q WHERE q.lesson_id = l.id) AS qc,
              (SELECT COUNT(*) FROM attempts a WHERE a.lesson_id = l.id) AS ac
       FROM lessons l WHERE l.id = ?`,
    )
    .get(id) as any
  if (!r) throw new DomainError(404, 'Занятие не найдено')
  const questions = (db.prepare('SELECT * FROM questions WHERE lesson_id = ? ORDER BY position').all(id) as any[]).map(rowToQuestion)
  return { ...toSummary(r), lecture: r.lecture, goals: json(r.goals, []), questions }
}

/** Версия занятия для обучающегося: без правильных ответов и объяснений. */
export function getLessonForStudent(db: Db, id: number) {
  const l = getLesson(db, id)
  if (l.status !== 'published') throw new DomainError(404, 'Занятие пока не опубликовано')
  return {
    id: l.id, title: l.title, subject: l.subject, lecture: l.lecture, goals: l.goals,
    questions: l.questions.map((q) => ({ id: q.id, text: q.text, options: q.options })),
  }
}

export function createLesson(db: Db, input: { title: string; subject: string }): number {
  const title = input.title?.trim()
  const subject = input.subject?.trim()
  if (!title || !subject) throw new DomainError(400, 'Укажите название и учебную дисциплину')
  const r = db.prepare('INSERT INTO lessons (title, subject) VALUES (?, ?)').run(title.slice(0, 200), subject.slice(0, 100))
  return Number(r.lastInsertRowid)
}

export function updateLesson(
  db: Db, id: number,
  patch: { title?: string; subject?: string; lecture?: string; goals?: string[] },
) {
  const l = getLesson(db, id)
  const title = patch.title !== undefined ? patch.title.trim().slice(0, 200) : l.title
  const subject = patch.subject !== undefined ? patch.subject.trim().slice(0, 100) : l.subject
  if (!title || !subject) throw new DomainError(400, 'Название и дисциплина не могут быть пустыми')
  const lecture = patch.lecture !== undefined ? String(patch.lecture).slice(0, 60000) : l.lecture
  const goals = patch.goals !== undefined
    ? patch.goals.map((g) => String(g).trim()).filter(Boolean).slice(0, 12).map((g) => g.slice(0, 300))
    : l.goals
  const missing = publicationChecklist({ ...l, title, subject, lecture, goals }).filter((item) => !item.ok)
  const status = missing.length ? 'draft' : l.status
  db.prepare(`UPDATE lessons SET title = ?, subject = ?, lecture = ?, goals = ?, status = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(title, subject, lecture, JSON.stringify(goals), status, id)
  return l.status === 'published' && status === 'draft'
    ? `Занятие снято с публикации. Проверьте условия: ${missing.map((item) => item.label.toLowerCase()).join(', ')}. Результаты обучающихся сохранены.`
    : null
}

export function validateQuestions(input: unknown): QuestionDraft[] {
  if (!Array.isArray(input)) throw new DomainError(400, 'Ожидается список вопросов')
  if (input.length > 30) throw new DomainError(400, 'Не больше 30 вопросов в тесте')
  return input.map((raw: any, i) => {
    const qd: QuestionDraft = {
      text: String(raw?.text ?? '').trim().slice(0, 1000),
      options: (Array.isArray(raw?.options) ? raw.options : []).map((o: unknown) => typeof o === 'string' ? o.trim().slice(0, 300) : '') as QuestionDraft['options'],
      correctIndex: raw?.correctIndex,
      explanation: String(raw?.explanation ?? '').trim().slice(0, 1000),
      topic: String(raw?.topic ?? '').trim().slice(0, 120),
    }
    const problems = questionProblems(qd)
    if (problems.length) throw new DomainError(400, `Вопрос ${i + 1}: ${problems.join(', ')}`)
    return qd
  })
}

/** Заменяет вопросы теста. Любое изменение снимает утверждение и публикацию. */
export function replaceQuestions(db: Db, lessonId: number, input: unknown) {
  getLesson(db, lessonId)
  const questions = validateQuestions(input)
  tx(db, () => {
    db.prepare('DELETE FROM questions WHERE lesson_id = ?').run(lessonId)
    const ins = db.prepare(
      'INSERT INTO questions (lesson_id, position, text, options, correct_index, explanation, topic) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    questions.forEach((qq, i) => ins.run(lessonId, i, qq.text, JSON.stringify(qq.options), qq.correctIndex, qq.explanation, qq.topic))
    db.prepare(`UPDATE lessons SET test_approved = 0, status = 'draft', updated_at = datetime('now') WHERE id = ?`).run(lessonId)
  })
}

export const MIN_QUESTIONS = 3

export function approveTest(db: Db, lessonId: number) {
  const l = getLesson(db, lessonId)
  if (l.questions.length < MIN_QUESTIONS) throw new DomainError(400, `Для утверждения нужно не меньше ${MIN_QUESTIONS} вопросов`)
  l.questions.forEach((qq, i) => {
    const p = questionProblems(qq)
    if (p.length) throw new DomainError(400, `Вопрос ${i + 1}: ${p.join(', ')}`)
  })
  db.prepare(`UPDATE lessons SET test_approved = 1, updated_at = datetime('now') WHERE id = ?`).run(lessonId)
}

export function publishChecklist(l: Lesson) {
  return publicationChecklist(l)
}

export function setPublished(db: Db, lessonId: number, published: boolean) {
  const l = getLesson(db, lessonId)
  if (published) {
    const missing = publishChecklist(l).filter((c) => !c.ok)
    if (missing.length) throw new DomainError(400, `Нельзя опубликовать: ${missing.map((m) => m.label.toLowerCase()).join('; ')}`)
  }
  db.prepare(`UPDATE lessons SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(published ? 'published' : 'draft', lessonId)
}

// ---------------- Обучающиеся ----------------

export interface Student {
  id: number
  nickname: string
  bio: string
  interests: InterestSelection
  isDemo: boolean
}

const toStudent = (r: any): Student => ({
  id: r.id, nickname: r.nickname, bio: r.bio, interests: normalizeInterests(json(r.interests, {})), isDemo: !!r.is_demo,
})

export function listStudents(db: Db): Student[] {
  return (db.prepare('SELECT * FROM students ORDER BY is_demo DESC, id').all() as any[]).map(toStudent)
}

export function getStudent(db: Db, id: number): Student {
  const r = db.prepare('SELECT * FROM students WHERE id = ?').get(id)
  if (!r) throw new DomainError(404, 'Профиль не найден')
  return toStudent(r)
}

export function createStudent(db: Db, nicknameRaw: unknown): number {
  const nickname = typeof nicknameRaw === 'string' ? nicknameRaw.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim() : ''
  if (nickname.length < 2 || nickname.length > 30) throw new DomainError(400, 'Псевдоним должен содержать от 2 до 30 символов')
  const exists = db.prepare('SELECT id FROM students WHERE nickname = ?').get(nickname) as any
  if (exists) throw new DomainError(409, 'Такой псевдоним уже занят — выберите профиль из списка или придумайте другой')
  return Number(db.prepare('INSERT INTO students (nickname) VALUES (?)').run(nickname).lastInsertRowid)
}

export function setStudentInterests(db: Db, id: number, input: unknown): InterestSelection {
  getStudent(db, id)
  const sel = normalizeInterests(input as any)
  db.prepare('UPDATE students SET interests = ? WHERE id = ?').run(JSON.stringify(sel), id)
  return sel
}

// ---------------- Попытки ----------------

export interface AttemptReviewItem {
  id: number
  text: string
  options: string[]
  chosen: number | null
  correctIndex: number
  isCorrect: boolean
  explanation: string
  topic: string
}

export interface Attempt {
  id: number
  lessonId: number
  lessonTitle: string
  lessonSubject: string
  studentId: number
  studentNickname: string
  correct: number
  total: number
  percent: number
  level: Level
  weakTopics: string[]
  interests: InterestSelection
  createdAt: string
  review: AttemptReviewItem[]
}

export function submitAttempt(
  db: Db,
  input: { lessonId: number; studentId: number; answers: unknown; interests?: unknown; submissionId?: unknown; questionIds?: unknown },
): number {
  const { studentId, lessonId, submissionId, questionIds } = input
  if ([studentId, lessonId].some((id) => !Number.isSafeInteger(id) || id <= 0)) {
    throw new DomainError(400, 'Некорректный идентификатор профиля или занятия')
  }
  if (submissionId !== undefined) {
    if (typeof submissionId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(submissionId)) {
      throw new DomainError(400, 'Некорректный идентификатор отправки')
    }
    const saved = db.prepare('SELECT id FROM attempts WHERE student_id = ? AND lesson_id = ? AND submission_id = ?')
      .get(studentId, lessonId, submissionId) as { id: number } | undefined
    if (saved) return Number(saved.id)
  }
  const lesson = getLesson(db, input.lessonId)
  if (lesson.status !== 'published') throw new DomainError(400, 'Занятие не опубликовано')
  getStudent(db, input.studentId)
  if (questionIds !== undefined && (!Array.isArray(questionIds) || questionIds.length !== lesson.questions.length ||
      lesson.questions.some((q, i) => q.id !== questionIds[i]))) {
    throw new DomainError(409, 'Вопросы теста изменились. Обновите страницу и пройдите тест заново.')
  }
  if (!input.answers || typeof input.answers !== 'object' || Array.isArray(input.answers)) throw new DomainError(400, 'Нет ответов')
  const answers: Record<number, number> = {}
  for (const qq of lesson.questions) {
    const v = (input.answers as Record<string, unknown>)[qq.id]
    if (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 3) answers[qq.id] = v as number
  }
  const g = gradeAnswers(lesson.questions, answers)
  const interests = normalizeInterests(input.interests as any)
  const saved = db.prepare(
      `INSERT INTO attempts (lesson_id, student_id, answers, question_snapshot, correct, total, percent, level, weak_topics, interests, submission_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(student_id, lesson_id, submission_id) DO UPDATE SET submission_id = excluded.submission_id
       RETURNING id`,
    ).get(
      lesson.id, input.studentId, JSON.stringify(answers), JSON.stringify(lesson.questions),
      g.correct, g.total, g.percent, g.level, JSON.stringify(g.weakTopics), JSON.stringify(interests), submissionId ?? null,
    ) as { id: number }
  return saved.id
}

export function getAttempt(db: Db, id: number): Attempt {
  const r = db
    .prepare(
      `SELECT a.*, l.title AS lesson_title, l.subject AS lesson_subject, s.nickname
       FROM attempts a JOIN lessons l ON l.id = a.lesson_id JOIN students s ON s.id = a.student_id WHERE a.id = ?`,
    )
    .get(id) as any
  if (!r) throw new DomainError(404, 'Результат не найден')
  const snapshot = json<Question[]>(r.question_snapshot, [])
  const answers = json<Record<string, number>>(r.answers, {})
  return {
    id: r.id, lessonId: r.lesson_id, lessonTitle: r.lesson_title, lessonSubject: r.lesson_subject,
    studentId: r.student_id, studentNickname: r.nickname, correct: r.correct, total: r.total,
    percent: r.percent, level: r.level, weakTopics: json(r.weak_topics, []),
    interests: normalizeInterests(json(r.interests, {})), createdAt: r.created_at,
    review: snapshot.map((qq) => {
      const chosen = typeof answers[qq.id] === 'number' ? answers[qq.id]! : null
      return {
        id: qq.id, text: qq.text, options: qq.options, chosen, correctIndex: qq.correctIndex,
        isCorrect: chosen === qq.correctIndex, explanation: qq.explanation, topic: qq.topic,
      }
    }),
  }
}

// ---------------- Задания ----------------

export interface Assignment {
  id: number
  attemptId: number
  level: Level
  source: AssignmentSource
  model: string | null
  notice: string
  content: AssignmentContent
  editedByTeacher: boolean
  createdAt: string
  updatedAt: string
}

const toAssignment = (r: any): Assignment => ({
  id: r.id, attemptId: r.attempt_id, level: r.level, source: r.source, model: r.model,
  notice: String(r.notice).replace(' Уровень сложности назначен алгоритмом приложения.', ''),
  content: json(r.content, {} as AssignmentContent), editedByTeacher: !!r.edited_by_teacher,
  createdAt: r.created_at, updatedAt: r.updated_at,
})

export function getAssignmentByAttempt(db: Db, attemptId: number): Assignment | null {
  const r = db.prepare('SELECT * FROM assignments WHERE attempt_id = ?').get(attemptId)
  return r ? toAssignment(r) : null
}

export function getAssignment(db: Db, id: number): Assignment {
  const r = db.prepare('SELECT * FROM assignments WHERE id = ?').get(id)
  if (!r) throw new DomainError(404, 'Задание не найдено')
  return toAssignment(r)
}

/** Сохраняет (или заменяет) задание попытки. */
export function saveAssignment(
  db: Db,
  a: { attemptId: number; level: Level; source: AssignmentSource; model?: string | null; notice: string; content: AssignmentContent },
): number {
  db.prepare(
    `INSERT INTO assignments (attempt_id, level, source, model, notice, content) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(attempt_id) DO UPDATE SET level = excluded.level, source = excluded.source, model = excluded.model,
       notice = excluded.notice, content = excluded.content, edited_by_teacher = 0, updated_at = datetime('now')`,
  ).run(a.attemptId, a.level, a.source, a.model ?? null, a.notice, JSON.stringify(a.content))
  return getAssignmentByAttempt(db, a.attemptId)!.id
}

export function teacherUpdateAssignment(db: Db, id: number, content: AssignmentContent, level: unknown) {
  const cur = getAssignment(db, id)
  if (level !== undefined && !isLevel(level)) throw new DomainError(400, 'Неизвестный уровень сложности')
  if (level !== undefined && level !== cur.level && content.personalization === cur.content.personalization) {
    content = { ...content, personalization: 'Преподаватель скорректировал уровень практического задания после теста.' }
  }
  db.prepare(
    `UPDATE assignments SET content = ?, level = ?, edited_by_teacher = 1, updated_at = datetime('now') WHERE id = ?`,
  ).run(JSON.stringify(content), (level as Level) ?? cur.level, id)
}

export function listStudentAttempts(db: Db, studentId: number) {
  return (
    db.prepare(
      `SELECT a.id, a.lesson_id, a.percent, a.level, a.created_at, l.title, l.subject,
              asg.id AS assignment_id, asg.level AS assignment_level, asg.content AS assignment_content
       FROM attempts a JOIN lessons l ON l.id = a.lesson_id LEFT JOIN assignments asg ON asg.attempt_id = a.id
       WHERE a.student_id = ? ORDER BY a.id DESC`,
    ).all(studentId) as any[]
  ).map((r) => ({
    attemptId: r.id, lessonId: r.lesson_id, lessonTitle: r.title, subject: r.subject,
    percent: r.percent, level: r.level as Level, createdAt: r.created_at,
    assignmentId: r.assignment_id as number | null,
    assignmentLevel: r.assignment_level as Level | null,
    assignmentTitle: r.assignment_content ? json<AssignmentContent>(r.assignment_content, {} as any).title : null,
  }))
}

export function listLessonResults(db: Db, lessonId: number) {
  getLesson(db, lessonId)
  return (
    db.prepare(
      `SELECT a.id, a.percent, a.correct, a.total, a.level, a.weak_topics, a.interests, a.created_at,
              s.nickname, s.is_demo, asg.id AS assignment_id, asg.level AS assignment_level, asg.source,
              asg.edited_by_teacher, asg.content AS assignment_content
       FROM attempts a JOIN students s ON s.id = a.student_id LEFT JOIN assignments asg ON asg.attempt_id = a.id
       WHERE a.lesson_id = ? ORDER BY a.id DESC`,
    ).all(lessonId) as any[]
  ).map((r) => ({
    attemptId: r.id, nickname: r.nickname, isDemoStudent: !!r.is_demo, percent: r.percent,
    correct: r.correct, total: r.total, level: r.level as Level, weakTopics: json<string[]>(r.weak_topics, []),
    interests: normalizeInterests(json(r.interests, {})), createdAt: r.created_at,
    assignment: r.assignment_id
      ? {
          id: r.assignment_id as number, level: r.assignment_level as Level, source: r.source as AssignmentSource,
          editedByTeacher: !!r.edited_by_teacher, title: json<AssignmentContent>(r.assignment_content, {} as any).title,
        }
      : null,
  }))
}

export function getDemoTemplate(db: Db, lessonId: number, level: Level) {
  const r = db.prepare('SELECT * FROM demo_templates WHERE lesson_id = ? AND level = ?').get(lessonId, level) as any
  return r ? { interest: r.interest as string, content: json<AssignmentContent>(r.content, {} as any) } : null
}

export function getSeedLessonId(db: Db, key: string): number | null {
  const r = db.prepare('SELECT id FROM lessons WHERE seed_key = ?').get(key) as any
  return r?.id ?? null
}

export function getSeedStudents(db: Db) {
  return (db.prepare('SELECT * FROM students WHERE seed_key IS NOT NULL ORDER BY id').all() as any[]).map((r) => ({
    ...toStudent(r), seedKey: r.seed_key as string,
  }))
}

export function latestAttemptOf(db: Db, lessonId: number, studentId: number): number | null {
  const r = db.prepare('SELECT id FROM attempts WHERE lesson_id = ? AND student_id = ? ORDER BY id DESC LIMIT 1').get(lessonId, studentId) as any
  return r?.id ?? null
}
