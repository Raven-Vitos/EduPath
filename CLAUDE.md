# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

EduPath — hackathon MVP (Nuxt 4 + Vue 3 + TypeScript + Tailwind 4 + SQLite). UI language is Russian. The original product brief (source of truth for requirements) is `docs/BRIEF.md`.

## Commands

```bash
npm install            # postinstall runs `nuxt prepare` (needed: vitest reads .nuxt/tsconfig.*)
npm run dev            # http://localhost:3000
npm run build          # production build -> .output/
npm start              # node --env-file-if-exists=.env .output/server/index.mjs (PORT env)
npm test               # vitest run (all)
node node_modules/vitest/vitest.mjs run tests/domain.test.ts      # single file
node node_modules/vitest/vitest.mjs run -t "Границы уровней"      # single test by name
npm run db:reset       # delete data/edupath.sqlite; re-seeded on next start (stop the server first on Windows)
```

The project path contains `&`, which breaks npm's `.bin/*.cmd` shims on Windows. That is why every npm script calls `node node_modules/<pkg>/...` directly — keep it that way; `npx nuxt` / `npx vitest` will fail here.

Node ≥ 22.13 is required: the DB uses the built-in `node:sqlite` (no native compilation). It is marked external in `nuxt.config.ts`.

## Architecture

- `shared/domain.ts` — pure, framework-free business rules used by both server and UI: level thresholds (`levelForPercent`: <50 basic, <80 intermediate, else advanced), deterministic grading (`gradeAnswers` → percent, level, weak topics), interest list/sanitising, question validation, `HINT_LIMITS` per level. Changing grading or thresholds = change here + `tests/domain.test.ts`.
- `server/lib/` — all server logic, written as plain functions that take a `Db` explicitly so tests can call them without Nitro:
  - `db.ts` — opens SQLite, creates schema, seeds on empty DB from `seed-data.ts` (3 lessons × 10 questions, 9 demo assignments stored in `demo_templates`, 3 fictional students with seeded attempts/assignments).
  - `repo.ts` — data access + domain rules (publish checklist, editing questions resets approval and unpublishes, `DomainError(status, message)` with user-facing Russian messages).
  - `ai/` — provider abstraction. `config.ts#resolveAi(env)` picks OpenAI/Anthropic/demo from env vars; `openai.ts`/`anthropic.ts` implement `AiProvider.generateJson` (structured JSON output); `errors.ts` maps SDK errors to `AiError` codes; `generation.ts` holds prompts, JSON schemas, zod validation and `produceAssignment` (AI → validate → on failure fall back to demo with an honest `notice`).
  - `assignments.ts` — orchestration: `createAssignmentForAttempt`, showcase data for `/demo`.
- `server/api/**` — thin h3 handlers wrapped in `api()` from `server/utils/app.ts` (auto-imported; also `useDb()`, `idParam()`), which converts `DomainError`/`AiError` into HTTP errors with `data.message`. Teacher routes live under `/api/teacher/*`, student routes under `/api/student/*` and `/api/students/*`.
- `app/` — Nuxt pages split one task per screen. Teacher lesson wizard: `pages/teacher/lessons/[id]/{info,material,test,publish,results}.vue` sharing `LessonStepper`. Student flow: `pages/student/[sid]/lessons/[lid]/{index,interests,test}.vue` → `attempts/[aid].vue`. Client errors are shown via `apiError()` from `composables/api.ts`.

## Invariants to preserve

- Correct answers/explanations never reach the client before submission: `/api/student/lessons/:id` uses `getLessonForStudent`. Grading happens only on the server. Attempts store a `question_snapshot` so later test edits don't change past results.
- The level is assigned by the algorithm; AI output never sets it. `validateAssignment` enforces per-level structure (basic needs steps; advanced needs extra conditions; hint counts are capped). Teachers may override the level manually.
- Demo content must always be labelled as demo (`source: 'demo'` + `notice`); never present it as AI output. Main scenarios must work with no API keys.
- AI calls are server-only, at most 2 attempts (one retry on invalid response), SDK `maxRetries: 1`. Lecture text and interests are wrapped in `<lesson_data>`/`<student_data>` and treated as untrusted data. Never log or return keys; `tests/ai.test.ts` scans `app/` and `.output/public` for key names.
- Env var names are fixed by the brief: `API_KEY_OPENAI_AI_AND_ROBOT_EDU`, `API_KEY_CLAUDE_AI_AND_ROBOT_EDU`, `OPENAI_MODEL`, `ANTHROPIC_MODEL`, `AI_PROVIDER` (+ optional `AI_TIMEOUT_MS`, `DATABASE_PATH`).

## Design

Palette and tokens are Tailwind 4 `@theme` variables in `app/assets/css/main.css` (`paper`, `forest`, `sage`, `ochre`, `ink`, `surface`…), plus shared component classes (`.btn-*`, `.card`, `.input`, `.chip`). Fonts are local via @fontsource (Lora for headings, Golos Text for body). Animations respect `prefers-reduced-motion`; inside SVG use `.appear` (opacity only) — `.rise` uses CSS `transform` and would override SVG `transform` attributes. See `docs/DESIGN_SYSTEM.md` and `docs/UX_GUIDELINES.md`.
