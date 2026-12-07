// Общая предметная логика EduPath: используется и сервером, и интерфейсом.
// Здесь нет зависимостей от БД и ИИ — всё детерминировано и покрыто тестами.

export type Level = 'basic' | 'intermediate' | 'advanced'
export type LessonStatus = 'draft' | 'published'
export type AssignmentSource = 'openai' | 'anthropic' | 'demo' | 'teacher'

export const LEVELS: Level[] = ['basic', 'intermediate', 'advanced']

export const LEVEL_INFO: Record<Level, { label: string; short: string; description: string }> = {
  basic: {
    label: 'Базовый уровень',
    short: 'Базовый',
    description: 'Пошаговое задание с подсказками: укрепляем основу и закрываем пробелы.',
  },
  intermediate: {
    label: 'Средний уровень',
    short: 'Средний',
    description: 'Самостоятельное решение с ограниченными подсказками: закрепляем материал.',
  },
  advanced: {
    label: 'Продвинутый уровень',
    short: 'Продвинутый',
    description: 'Комплексная задача с дополнительными условиями: переносим знания в новую ситуацию.',
  },
}

/** Пороги: < 50 — базовый, 50…< 80 — средний, ≥ 80 — продвинутый. */
export const LEVEL_THRESHOLDS = { intermediate: 50, advanced: 80 } as const

export function levelForPercent(percent: number): Level {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError(`Процент должен быть в диапазоне 0–100, получено: ${percent}`)
  }
  if (percent < LEVEL_THRESHOLDS.intermediate) return 'basic'
  if (percent < LEVEL_THRESHOLDS.advanced) return 'intermediate'
  return 'advanced'
}

export function isLevel(value: unknown): value is Level {
  return typeof value === 'string' && (LEVELS as string[]).includes(value)
}

// ---------- Интересы ----------

export const INTERESTS = [
  { id: 'music', label: 'Музыка' },
  { id: 'sport', label: 'Спорт' },
  { id: 'games', label: 'Компьютерные игры' },
  { id: 'cinema', label: 'Кино' },
  { id: 'travel', label: 'Путешествия' },
  { id: 'art', label: 'Искусство' },
  { id: 'tech', label: 'Технологии' },
] as const

export type InterestId = (typeof INTERESTS)[number]['id']

export interface InterestSelection {
  /** Пустой массив и пустой custom — «без персонализации». */
  ids: InterestId[]
  custom: string
}

export function isInterestId(v: unknown): v is InterestId {
  return typeof v === 'string' && INTERESTS.some((i) => i.id === v)
}

/** Очищает собственный вариант интереса: это недоверенный ввод. */
export function sanitizeCustomInterest(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/[<>{}`\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

export function normalizeInterests(input: { ids?: unknown; custom?: unknown } | undefined | null): InterestSelection {
  const ids = Array.isArray(input?.ids) ? [...new Set(input!.ids.filter(isInterestId))].slice(0, 3) : []
  return { ids, custom: sanitizeCustomInterest(input?.custom) }
}

export function interestLabels(sel: InterestSelection): string[] {
  const labels: string[] = sel.ids.map((id) => INTERESTS.find((i) => i.id === id)!.label)
  if (sel.custom) labels.push(sel.custom)
  return labels
}

// ---------- Тестирование ----------

export interface GradableQuestion {
  id: number
  correctIndex: number
  topic: string
}

export interface GradeResult {
  correct: number
  total: number
  /** Точный процент без округления — именно он определяет уровень. */
  percent: number
  level: Level
  wrongQuestionIds: number[]
  /** Темы, требующие закрепления, в порядке вопросов, без повторов. */
  weakTopics: string[]
}

/**
 * Детерминированная проверка ответов. answers: questionId -> индекс варианта (0–3).
 * Неотвеченный вопрос считается неверным.
 */
export function gradeAnswers(questions: GradableQuestion[], answers: Record<string | number, unknown>): GradeResult {
  if (questions.length === 0) throw new Error('В тесте нет вопросов')
  let correct = 0
  const wrongQuestionIds: number[] = []
  const weakTopics: string[] = []
  for (const q of questions) {
    const given = answers[q.id]
    if (typeof given === 'number' && given === q.correctIndex) {
      correct++
    } else {
      wrongQuestionIds.push(q.id)
      const topic = q.topic.trim()
      if (topic && !weakTopics.includes(topic)) weakTopics.push(topic)
    }
  }
  const percent = (correct / questions.length) * 100
  return { correct, total: questions.length, percent, level: levelForPercent(percent), wrongQuestionIds, weakTopics }
}

// ---------- Структуры данных ----------

export interface QuestionDraft {
  text: string
  options: [string, string, string, string]
  correctIndex: number
  explanation: string
  topic: string
}

export interface AssignmentContent {
  title: string
  personalization: string
  context: string
  task: string
  steps: string[]
  requirements: string[]
  criteria: string[]
  hints: string[]
  extraConditions: string[]
  estimatedMinutes: number
}

/** Ограничения подсказок по уровню — применяются сервером к любому ответу модели. */
export const HINT_LIMITS: Record<Level, { maxHints: number; stepsRequired: boolean }> = {
  basic: { maxHints: 5, stepsRequired: true },
  intermediate: { maxHints: 2, stepsRequired: false },
  advanced: { maxHints: 1, stepsRequired: false },
}

/** Список проблем вопроса, пригодный для показа преподавателю. Пустой — вопрос готов. */
export function questionProblems(q: Partial<QuestionDraft>): string[] {
  const p: string[] = []
  if (!q.text?.trim()) p.push('нет формулировки')
  if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some((o) => !o?.trim())) p.push('нужны четыре заполненных варианта')
  else if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4) p.push('варианты ответа повторяются')
  if (typeof q.correctIndex !== 'number' || !Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) p.push('не отмечен правильный вариант')
  if (!q.explanation?.trim()) p.push('нет объяснения')
  if (!q.topic?.trim()) p.push('не указана тема')
  return p
}

export const SOURCE_LABEL: Record<AssignmentSource, string> = {
  openai: 'Сгенерировано ИИ (OpenAI)',
  anthropic: 'Сгенерировано ИИ (Anthropic)',
  demo: 'Демонстрационное задание (без ИИ)',
  teacher: 'Отредактировано преподавателем',
}
