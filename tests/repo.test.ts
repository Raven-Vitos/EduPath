import { afterAll, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openDb as rawOpen, type Db } from '../server/lib/db'
import * as repo from '../server/lib/repo'
import { createAssignmentForAttempt } from '../server/lib/assignments'
import { getShowcase } from '../server/lib/assignments'
import type { AiProvider } from '../server/lib/ai/provider'

const dir = mkdtempSync(join(tmpdir(), 'edupath-'))
const file = join(dir, 'test.sqlite')
const opened: Db[] = []
const openDb = (f: string) => {
  const d = rawOpen(f)
  opened.push(d)
  return d
}
afterAll(() => {
  for (const d of opened) {
    try { d.close() } catch {}
  }
  rmSync(dir, { recursive: true, force: true })
})

const LECTURE = 'Пропорция — это равенство двух отношений. '.repeat(10)
const question = (i: number) => ({
  text: `Вопрос ${i}`, options: [`А${i}`, `Б${i}`, `В${i}`, `Г${i}`], correctIndex: i % 4, explanation: 'Потому что', topic: `Тема ${i % 2}`,
})

describe('Демо-данные', () => {
  it('создаёт три опубликованных занятия по 10 вопросов и три профиля', () => {
    const db = openDb(file)
    const lessons = repo.listLessons(db, { publishedOnly: true })
    expect(lessons).toHaveLength(3)
    expect(lessons.every((l) => l.questionCount === 10)).toBe(true)
    expect(repo.listStudents(db).filter((s) => s.isDemo)).toHaveLength(3)
    const sc = getShowcase(db)
    expect(sc.students.map((s: any) => s.attempt.level)).toEqual(['basic', 'intermediate', 'advanced'])
    expect(sc.students.every((s: any) => s.assignment?.source === 'demo')).toBe(true)
  })
  it('версия для обучающегося не содержит правильных ответов', () => {
    const db = openDb(file)
    const l = repo.listLessons(db, { publishedOnly: true })[0]!
    const s = JSON.stringify(repo.getLessonForStudent(db, l.id))
    expect(s).not.toMatch(/correctIndex|explanation|correct_index/)
  })
})

describe('Сценарий преподавателя и обучающегося', () => {
  let lessonId = 0
  let attemptId = 0

  it('создание, редактирование, тест, утверждение, публикация', () => {
    const db = openDb(file)
    lessonId = repo.createLesson(db, { title: 'Пропорции', subject: 'Математика' })
    expect(() => repo.setPublished(db, lessonId, true)).toThrow(/Нельзя опубликовать/)
    repo.updateLesson(db, lessonId, { lecture: LECTURE, goals: ['Решать пропорции', ' '] })
    expect(repo.getLesson(db, lessonId).goals).toEqual(['Решать пропорции'])
    expect(() => repo.replaceQuestions(db, lessonId, [{ ...question(1), options: ['a', 'b'] }])).toThrow(/Вопрос 1/)
    repo.replaceQuestions(db, lessonId, [question(0), question(1), question(2), question(3)])
    expect(() => repo.setPublished(db, lessonId, true)).toThrow(/утверждён/)
    repo.approveTest(db, lessonId)
    repo.setPublished(db, lessonId, true)
    expect(repo.getLesson(db, lessonId).status).toBe('published')
    // Правка теста снимает утверждение и публикацию
    repo.replaceQuestions(db, lessonId, [question(0), question(1), question(2), { ...question(3), text: 'Изменён' }])
    const l = repo.getLesson(db, lessonId)
    expect(l.testApproved).toBe(false)
    expect(l.status).toBe('draft')
    expect(l.questions[3]!.text).toBe('Изменён')
    repo.approveTest(db, lessonId)
    repo.setPublished(db, lessonId, true)
  })

  it('прохождение теста: результат считается на сервере', () => {
    const db = openDb(file)
    const studentId = repo.createStudent(db, 'Тестовый Енот')
    expect(() => repo.createStudent(db, 'Тестовый Енот')).toThrow(/занят/)
    const qs = repo.getLesson(db, lessonId).questions
    // 2 из 4 верно → 50% → средний уровень
    const answers = { [qs[0]!.id]: qs[0]!.correctIndex, [qs[1]!.id]: qs[1]!.correctIndex, [qs[2]!.id]: (qs[2]!.correctIndex + 1) % 4 }
    attemptId = repo.submitAttempt(db, { lessonId, studentId, answers, interests: { ids: ['music'], custom: '' } })
    const a = repo.getAttempt(db, attemptId)
    expect(a).toMatchObject({ correct: 2, total: 4, percent: 50, level: 'intermediate' })
    expect(a.weakTopics).toEqual(['Тема 0', 'Тема 1'])
  })

  it('демо-генерация без ИИ и редактирование задания преподавателем', async () => {
    const db = openDb(file)
    const asg = await createAssignmentForAttempt(db, attemptId, 'intermediate', null)
    expect(asg.source).toBe('demo')
    expect(asg.notice).toMatch(/Демонстрационный режим/)
    expect(asg.content.steps).toEqual([])
    expect(asg.content.personalization).toMatch(/Тема 0/)
    repo.teacherUpdateAssignment(db, asg.id, { ...asg.content, title: 'Новое название' }, 'basic')
    const edited = repo.getAssignment(db, asg.id)
    expect(edited).toMatchObject({ level: 'basic', editedByTeacher: true })
    expect(edited.content.title).toBe('Новое название')
    expect(repo.listLessonResults(db, lessonId)[0]!.assignment?.editedByTeacher).toBe(true)
  })

  it('ИИ не может изменить назначенный уровень; при ошибке — честный демо-режим', async () => {
    const db = openDb(file)
    const good: AiProvider = {
      id: 'anthropic', model: 'test-model',
      generateJson: async () => ({
        title: 'Т', personalization: 'П', context: 'К', task: 'З', steps: ['1', '2', '3', '4'],
        requirements: ['Р'], criteria: ['К'], hints: ['a', 'b', 'c', 'd', 'e', 'f'], extraConditions: ['x'], estimatedMinutes: 500,
      }),
    }
    const a = await createAssignmentForAttempt(db, attemptId, 'intermediate', good)
    expect(a).toMatchObject({ level: 'intermediate', source: 'anthropic', model: 'test-model' })
    expect(a.content.steps).toEqual([])
    expect(a.content.hints).toHaveLength(2)
    expect(a.content.extraConditions).toEqual([])
    expect(a.content.estimatedMinutes).toBe(120)

    let calls = 0
    const broken: AiProvider = { id: 'openai', model: 'm', generateJson: async () => { calls++; return { nonsense: true } } }
    const b = await createAssignmentForAttempt(db, attemptId, 'basic', broken)
    expect(calls).toBe(2) // одна повторная попытка, не больше
    expect(b.source).toBe('demo')
    expect(b.notice).toMatch(/неожиданном формате/)
  })

  it('данные сохраняются после перезапуска (повторное открытие БД)', () => {
    const db = openDb(file)
    db.close()
    const reopened = openDb(file)
    expect(repo.getLesson(reopened, lessonId).status).toBe('published')
    expect(repo.getAssignmentByAttempt(reopened, attemptId)).not.toBeNull()
    expect(repo.listLessons(reopened)).toHaveLength(4)
  })
})
