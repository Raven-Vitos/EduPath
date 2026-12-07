# Архитектура

```
app/            Nuxt-интерфейс (страницы, компоненты, composables)
shared/         domain.ts — чистые бизнес-правила, общие для клиента и сервера
server/
  api/          тонкие HTTP-обработчики (h3), обёрнуты в api()
  utils/app.ts  useDb(), idParam(), api() — перевод ошибок в HTTP
  lib/
    db.ts           схема SQLite, автосоздание и сид
    seed-data.ts    демо-занятия, вопросы, задания, профили
    repo.ts         доступ к данным и доменные правила
    assignments.ts  создание заданий, данные для /demo
    ai/             config (выбор провайдера), openai, anthropic, errors, generation
tests/          Vitest: domain, repo (интеграция с SQLite), ai
data/           edupath.sqlite (не в git)
```

## Данные (SQLite)
`lessons` · `questions` · `students` · `attempts` (ответы, снимок вопросов, результат, уровень, темы, интересы) · `assignments` (1:1 с попыткой; источник, модель, пометка, JSON содержимого, флаг правки преподавателем) · `demo_templates` (готовые задания по уровням).

## Поток «тест → задание»
1. `POST /api/student/attempts` — сервер берёт вопросы из БД, `gradeAnswers` считает процент, уровень и темы ошибок, сохраняет попытку со снимком вопросов.
2. `POST /api/student/attempts/:id/assignment` — если задания нет: `resolveAi()` → при наличии провайдера `generateAssignmentWithAi` (структурированный JSON → zod → правила уровня; максимум 2 обращения) → иначе/при ошибке демо-шаблон с честной пометкой. Результат сохраняется.
3. Преподаватель: `PUT /api/teacher/assignments/:id` (правка текста и уровня) или `POST …/regenerate` (новое задание для выбранного уровня).

## API
| Метод | Путь | Назначение |
|---|---|---|
| GET | `/api/ai-status` | режим ИИ (без ключей) |
| GET/POST | `/api/teacher/lessons` | список / создание |
| GET/PUT | `/api/teacher/lessons/:id` | занятие с ответами и чек-листом / правка |
| PUT | `/api/teacher/lessons/:id/questions` | замена вопросов (снимает утверждение) |
| POST | `/api/teacher/lessons/:id/generate-test` | черновик теста от ИИ |
| POST | `/api/teacher/lessons/:id/approve` · `/publish` | утверждение / публикация (`{published:false}` — снять) |
| GET | `/api/teacher/lessons/:id/results` | попытки и задания |
| GET/PUT | `/api/teacher/assignments/:id` · POST `…/regenerate` | просмотр, правка, пересоздание |
| GET/POST | `/api/students` · GET `/api/students/:id` · PUT `…/interests` | профили |
| GET | `/api/student/lessons` · `/api/student/lessons/:id` | опубликованные занятия без ответов |
| POST | `/api/student/attempts` · GET `/api/student/attempts/:id` · POST `…/assignment` | тест, результат, задание |
| GET | `/api/showcase` · POST `/api/showcase-generate` | данные `/demo`, живая генерация (не сохраняется) |
