// SQLite через встроенный модуль node:sqlite (Node ≥ 22.13): без нативной компиляции.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { gradeAnswers } from '../../shared/domain'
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
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM lessons').get() as { n: number }
  if (n === 0) seed(db)
  return db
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
