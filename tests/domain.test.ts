import { describe, expect, it } from 'vitest'
import { gradeAnswers, levelForPercent, normalizeInterests, questionProblems, sanitizeCustomInterest } from '../shared/domain'

describe('Границы уровней сложности', () => {
  it.each([
    [0, 'basic'], [49, 'basic'], [49.99, 'basic'],
    [50, 'intermediate'], [79, 'intermediate'], [79.99, 'intermediate'],
    [80, 'advanced'], [100, 'advanced'],
  ])('%s%% → %s', (p, level) => expect(levelForPercent(p)).toBe(level))

  it('отклоняет недопустимые значения', () => {
    expect(() => levelForPercent(-1)).toThrow()
    expect(() => levelForPercent(101)).toThrow()
    expect(() => levelForPercent(NaN)).toThrow()
  })
})

describe('Проверка ответов', () => {
  const qs = [
    { id: 1, correctIndex: 0, topic: 'Циклы' },
    { id: 2, correctIndex: 1, topic: 'Условия' },
    { id: 3, correctIndex: 2, topic: 'Циклы' },
    { id: 4, correctIndex: 3, topic: 'Накопители' },
  ]
  it('считает правильные ответы и процент', () => {
    const r = gradeAnswers(qs, { 1: 0, 2: 1, 3: 2, 4: 3 })
    expect(r).toMatchObject({ correct: 4, total: 4, percent: 100, level: 'advanced', weakTopics: [] })
  })
  it('определяет темы для закрепления без повторов, в порядке вопросов', () => {
    const r = gradeAnswers(qs, { 1: 1, 2: 1, 3: 0, 4: 0 })
    expect(r.correct).toBe(1)
    expect(r.percent).toBe(25)
    expect(r.level).toBe('basic')
    expect(r.weakTopics).toEqual(['Циклы', 'Накопители'])
    expect(r.wrongQuestionIds).toEqual([1, 3, 4])
  })
  it('неотвеченные и некорректные ответы считаются неверными', () => {
    const r = gradeAnswers(qs, { 1: '0', 2: 1 } as any)
    expect(r.correct).toBe(1)
    expect(r.percent).toBe(25)
  })
  it('ровно 50% — средний уровень, 8 из 10 — продвинутый', () => {
    expect(gradeAnswers(qs, { 1: 0, 2: 1 }).level).toBe('intermediate')
    const ten = Array.from({ length: 10 }, (_, i) => ({ id: i, correctIndex: 0, topic: 't' }))
    const eight = Object.fromEntries(ten.map((q, i) => [q.id, i < 8 ? 0 : 1]))
    expect(gradeAnswers(ten, eight)).toMatchObject({ percent: 80, level: 'advanced' })
    const seven = Object.fromEntries(ten.map((q, i) => [q.id, i < 7 ? 0 : 1]))
    expect(gradeAnswers(ten, seven).level).toBe('intermediate')
  })
  it('пустой тест — ошибка', () => expect(() => gradeAnswers([], {})).toThrow())
})

describe('Интересы и вопросы', () => {
  it('нормализует интересы и очищает собственный вариант', () => {
    expect(normalizeInterests({ ids: ['music', 'hack', 'music', 'sport'], custom: '<b>Шахматы</b>' }))
      .toEqual({ ids: ['music', 'sport'], custom: 'b Шахматы /b' })
    expect(normalizeInterests(null)).toEqual({ ids: [], custom: '' })
    expect(sanitizeCustomInterest('x'.repeat(100))).toHaveLength(60)
  })
  it('находит проблемы вопроса', () => {
    expect(questionProblems({ text: 'Q', options: ['a', 'b', 'c', 'd'], correctIndex: 0, explanation: 'e', topic: 't' })).toEqual([])
    expect(questionProblems({ text: '', options: ['a', 'a', 'c', 'd'], correctIndex: 5, explanation: '', topic: '' })).toHaveLength(5)
  })
})
