// SQLite через встроенный модуль node:sqlite (Node ≥ 22.13): без нативной компиляции.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { gradeAnswers, isLevel, type AssignmentContent } from '../../shared/domain'
import { SEED_LESSONS, SEED_STUDENTS } from './seed-data'

export type Db = DatabaseSync

const SCHEMA = `
CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  seed_key TEXT,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  lecture TEXT NOT NULL DEFAULT '',
  goals TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft',
  test_approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  options TEXT NOT NULL,
  correct_index INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  topic TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  seed_key TEXT,
  nickname TEXT NOT NULL UNIQUE,
  bio TEXT NOT NULL DEFAULT '',
  interests TEXT NOT NULL DEFAULT '{"ids":[],"custom":""}',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  answers TEXT NOT NULL,
  question_snapshot TEXT NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  percent REAL NOT NULL,
  level TEXT NOT NULL,
  weak_topics TEXT NOT NULL,
  interests TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL UNIQUE REFERENCES attempts(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  source TEXT NOT NULL,
  model TEXT,
  notice TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  edited_by_teacher INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS demo_templates (
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  interest TEXT NOT NULL,
  content TEXT NOT NULL,
  PRIMARY KEY (lesson_id, level)
);
`

export function openDb(file: string): Db {
  if (file !== ':memory:') mkdirSync(dirname(resolve(file)), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')
  db.exec(SCHEMA)
  if (!db.prepare("SELECT 1 FROM pragma_table_info('attempts') WHERE name = 'submission_id'").get()) {
    db.exec('ALTER TABLE attempts ADD COLUMN submission_id TEXT')
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS attempts_submission ON attempts(student_id, lesson_id, submission_id)')
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM lessons').get() as { n: number }
  if (n === 0) seed(db)
  else refreshDemoTemplates(db)
  return db
}

function refreshDemoTemplates(db: Db) {
  const templates = db.prepare(`SELECT t.lesson_id, t.level, t.content, l.seed_key
    FROM demo_templates t JOIN lessons l ON l.id = t.lesson_id
    WHERE l.seed_key IS NOT NULL AND json_valid(t.content)`).all() as {
    lesson_id: number; level: string; content: string; seed_key: string
  }[]
  const getAssignments = db.prepare(`SELECT a.id, a.content FROM assignments a
    JOIN attempts t ON t.id = a.attempt_id
    WHERE t.lesson_id = ? AND a.level = ? AND a.source = 'demo' AND a.edited_by_teacher = 0
    AND json_valid(a.content)
    AND json_remove(a.content, '$.personalization') = json_remove(?, '$.personalization')`)
  const updateAssignment = db.prepare('UPDATE assignments SET content = ? WHERE id = ?')
  const updateTemplate = db.prepare('UPDATE demo_templates SET content = ? WHERE lesson_id = ? AND level = ?')
  tx(db, () => {
    for (const row of templates) {
      if (!isLevel(row.level)) continue
      const lesson = SEED_LESSONS.find((item) => item.key === row.seed_key)
      const content = lesson?.demoAssignments[row.level]?.content
      if (!content || row.content === JSON.stringify(content)) continue
      const previous = JSON.parse(row.content) as AssignmentContent
      const assignments = getAssignments.all(row.lesson_id, row.level, row.content) as { id: number; content: string }[]
      for (const assignment of assignments) {
        const saved = JSON.parse(assignment.content) as AssignmentContent
        const personalization = saved.personalization === previous.personalization ? content.personalization : saved.personalization
        updateAssignment.run(JSON.stringify({ ...content, personalization }), assignment.id)
      }
      updateTemplate.run(JSON.stringify(content), row.lesson_id, row.level)
    }
  })
}

export function tx<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN')
  try {
    const r = fn()
    db.exec('COMMIT')
    return r
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}

function seed(db: Db) {
  tx(db, () => {
    const insLesson = db.prepare(
      `INSERT INTO lessons (seed_key, title, subject, lecture, goals, status, test_approved) VALUES (?, ?, ?, ?, ?, 'published', 1)`,
    )
    const insQ = db.prepare(
      `INSERT INTO questions (lesson_id, position, text, options, correct_index, explanation, topic) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    const insTpl = db.prepare(`INSERT INTO demo_templates (lesson_id, level, interest, content) VALUES (?, ?, ?, ?)`)
    const insStudent = db.prepare(
      `INSERT INTO students (seed_key, nickname, bio, interests, is_demo) VALUES (?, ?, ?, ?, 1)`,
    )
    const insAttempt = db.prepare(
      `INSERT INTO attempts (lesson_id, student_id, answers, question_snapshot, correct, total, percent, level, weak_topics, interests) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    const insAssignment = db.prepare(
      `INSERT INTO assignments (attempt_id, level, source, notice, content) VALUES (?, ?, 'demo', ?, ?)`,
    )

    const studentIds = new Map<string, number>()
    for (const s of SEED_STUDENTS) {
      const r = insStudent.run(s.key, s.nickname, s.bio, JSON.stringify({ ids: s.interests, custom: '' }))
      studentIds.set(s.key, Number(r.lastInsertRowid))
    }

    for (const l of SEED_LESSONS) {
      const lessonId = Number(insLesson.run(l.key, l.title, l.subject, l.lecture, JSON.stringify(l.goals)).lastInsertRowid)
      const qIds: number[] = []
      l.questions.forEach((qq, i) => {
        const r = insQ.run(lessonId, i, qq.text, JSON.stringify(qq.options), qq.correctIndex, qq.explanation, qq.topic)
        qIds.push(Number(r.lastInsertRowid))
      })
      for (const [level, tpl] of Object.entries(l.demoAssignments)) {
        insTpl.run(lessonId, level, tpl.interest, JSON.stringify(tpl.content))
      }
      const snapshot = l.questions.map((qq, i) => ({ id: qIds[i], ...qq }))
      // Демо-попытки трёх профилей с заранее заданными ошибками.
      for (const s of SEED_STUDENTS) {
        const answers: Record<number, number> = {}
        l.questions.forEach((qq, i) => {
          answers[qIds[i]!] = s.wrongIndexes.includes(i) ? (qq.correctIndex + 1) % 4 : qq.correctIndex
        })
        const g = gradeAnswers(snapshot.map((x) => ({ id: x.id!, correctIndex: x.correctIndex, topic: x.topic })), answers)
        if (g.level !== s.level) throw new Error(`Seed: уровень ${s.key} не совпал (${g.level})`)
        const attemptId = Number(
          insAttempt.run(
            lessonId, studentIds.get(s.key)!, JSON.stringify(answers), JSON.stringify(snapshot),
            g.correct, g.total, g.percent, g.level, JSON.stringify(g.weakTopics),
            JSON.stringify({ ids: s.interests, custom: '' }),
          ).lastInsertRowid,
        )
        insAssignment.run(
          attemptId, g.level,
          'Подготовленный пример из демонстрационного набора. Языковая модель не использовалась.',
          JSON.stringify(l.demoAssignments[s.level].content),
        )
      }
    }
  })
}
