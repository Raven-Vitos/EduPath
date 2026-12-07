# Технологический стек

| Компонент | Версия | Примечание |
|---|---|---|
| Node.js | `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0` (проверено 26.14.0) | ограничение установленного Nuxt 4.7.1 и встроенный `node:sqlite` |
| Nuxt | 4.7 | Nitro-сервер внутри, отдельного backend нет |
| Vue | 3.5 | |
| TypeScript | 5.9 | |
| Tailwind CSS | 4.3 (`@tailwindcss/vite`) | токены в `@theme` |
| SQLite | встроенный `node:sqlite` (SQLite 3.54) | без нативной компиляции |
| OpenAI SDK | 7.x | Chat Completions + `json_schema` |
| Anthropic SDK | 1.x | Messages API + `output_config.format` |
| zod | 4.x | проверка ответов модели |
| lucide-vue-next | 1.x | иконки |
| @fontsource (Lora, Golos Text) | 5.x | локальные шрифты с кириллицей |
| Vitest | 5.x | автотесты |

## Принятые решения
- **SQLite-драйвер:** `node:sqlite` вместо `better-sqlite3` — не требует компиляции и Visual Studio Build Tools на Windows.
- **Скрипты npm через `node node_modules/...`:** путь проекта содержит `&`, что ломает `.cmd`-шимы npm в Windows.
- **Модели по умолчанию:** `gpt-4.1-mini` (OpenAI) и `claude-opus-5-5` (Anthropic); обе переопределяются переменными окружения.
