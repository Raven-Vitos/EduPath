<script setup lang="ts">
import { ArrowDown, Sparkles, Target, Heart, Gauge, BookOpen, RotateCcw } from 'lucide-vue-next'
import { LEVEL_INFO, interestLabels, type AssignmentContent, type AssignmentSource, type InterestSelection, type Level } from '~~/shared/domain'

useHead({ title: 'Демонстрация персонализации — EduPath' })

interface ShowStudent {
  key: string
  nickname: string
  bio: string
  interests: InterestSelection
  attempt: { correct: number; total: number; percent: number; level: Level; weakTopics: string[]; answers: { topic: string; isCorrect: boolean }[] }
  assignment: { content: AssignmentContent; source: AssignmentSource; model: string | null; notice: string; level: Level } | null
}
interface Showcase {
  lesson: { id: number; title: string; subject: string; goals: string[]; questionCount: number }
  students: ShowStudent[]
}
interface Live { content: AssignmentContent; source: AssignmentSource; model: string; notice: string; level: Level }

const { data, error } = await useFetch<Showcase>('/api/showcase')
const { data: ai } = useAiStatus()

const selected = ref(0)
const live = reactive<Record<string, Live | undefined>>({})
const liveBusy = ref<string | null>(null)
const liveError = ref<string | null>(null)
const showLive = reactive<Record<string, boolean>>({})

const current = computed(() => data.value?.students[selected.value])
const shown = computed(() => {
  const s = current.value
  if (!s) return null
  if (showLive[s.key] && live[s.key]) return live[s.key]!
  return s.assignment
})

async function generateLive(s: ShowStudent) {
  liveBusy.value = s.key
  liveError.value = null
  try {
    live[s.key] = await $fetch<Live>('/api/showcase-generate', { method: 'POST', body: { studentKey: s.key } })
    showLive[s.key] = true
  } catch (e) {
    liveError.value = apiError(e)
  } finally {
    liveBusy.value = null
  }
}

const accents = ['border-ochre', 'border-forest', 'border-forest-dark']
</script>

<template>
  <div class="container-page pb-6 pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="data">
      <header class="max-w-3xl">
        <p class="eyebrow rise">Демонстрация персонализации</p>
        <h1 class="rise rise-1 mt-3 text-[2.4rem] md:text-[3.1rem]">Одна лекция — три разных задания</h1>
        <p class="rise rise-2 mt-4 text-[1.15rem] text-ink-soft">
          Трое вымышленных обучающихся изучили одну и ту же лекцию и прошли один тест. Ниже видно, как алгоритм назначил каждому уровень, какие темы попали в фокус и как интересы изменили сюжет задания.
        </p>
      </header>

      <!-- Лекция -->
      <section class="card rise rise-2 mx-auto mt-10 max-w-3xl px-6 py-6 md:px-8">
        <div class="flex items-start gap-4">
          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest text-white"><BookOpen class="h-6 w-6" aria-hidden="true" /></span>
          <div>
            <p class="text-ink-soft">{{ data.lesson.subject }} · {{ data.lesson.questionCount }} вопросов в тесте</p>
            <h2 class="text-[1.7rem]">{{ data.lesson.title }}</h2>
            <ul class="mt-3 space-y-1 text-[0.98rem] text-ink-soft">
              <li v-for="g in data.lesson.goals" :key="g" class="flex gap-2"><Target class="mt-1 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />{{ g }}</li>
            </ul>
          </div>
        </div>
      </section>
      <div class="flex justify-center py-4 text-forest" aria-hidden="true"><ArrowDown class="h-8 w-8" /></div>

      <!-- Три обучающихся -->
      <div class="grid gap-5 md:grid-cols-3" role="tablist" aria-label="Демонстрационные обучающиеся">
        <button
          v-for="(s, i) in data.students" :key="s.key" type="button" role="tab"
          :aria-selected="selected === i" :aria-controls="'demo-panel'"
          class="card rise group flex flex-col border-t-[6px] p-5 text-left transition hover:-translate-y-0.5"
          :class="[accents[i], `rise-${i + 2}`, selected === i ? 'ring-2 ring-forest ring-offset-2 ring-offset-paper' : '']"
          @click="selected = i"
        >
          <div class="flex items-center gap-3">
            <span class="flex h-12 w-12 items-center justify-center rounded-full bg-sage font-display text-[1.4rem] text-forest">{{ s.nickname[0] }}</span>
            <div>
              <h3 class="text-[1.3rem]">{{ s.nickname }}</h3>
              <p class="text-[0.92rem] text-ink-soft">{{ s.bio }}</p>
            </div>
          </div>

          <dl class="mt-5 space-y-4">
            <div>
              <dt class="flex items-center gap-2 text-[0.92rem] font-semibold text-ink-soft"><Gauge class="h-4 w-4" aria-hidden="true" /> Тест: {{ s.attempt.correct }} из {{ s.attempt.total }} · {{ formatPercent(s.attempt.percent) }}</dt>
              <dd class="mt-2 flex gap-1" :aria-label="`Верных ответов: ${s.attempt.correct} из ${s.attempt.total}`">
                <span v-for="(a, j) in s.attempt.answers" :key="j" class="h-3 flex-1 rounded-full" :class="a.isCorrect ? 'bg-forest' : 'bg-ochre'" :title="`${a.topic}: ${a.isCorrect ? 'верно' : 'ошибка'}`" />
              </dd>
            </div>
            <div>
              <dt class="sr-only">Уровень</dt>
              <dd><LevelBadge :level="s.attempt.level" /></dd>
            </div>
            <div>
              <dt class="text-[0.92rem] font-semibold text-ink-soft">Темы для закрепления</dt>
              <dd class="mt-1.5 flex flex-wrap gap-1.5">
                <span v-for="t in s.attempt.weakTopics" :key="t" class="chip bg-ochre-soft text-[0.85rem]">{{ t }}</span>
                <span v-if="!s.attempt.weakTopics.length" class="text-ink-soft">нет</span>
              </dd>
            </div>
            <div>
              <dt class="flex items-center gap-2 text-[0.92rem] font-semibold text-ink-soft"><Heart class="h-4 w-4" aria-hidden="true" /> Интересы</dt>
              <dd class="mt-1.5 flex flex-wrap gap-1.5"><span v-for="l in interestLabels(s.interests)" :key="l" class="chip bg-sage text-[0.85rem] text-forest">{{ l }}</span></dd>
            </div>
          </dl>
          <p class="mt-5 border-t border-line pt-4 font-display text-[1.15rem] leading-snug">{{ s.assignment?.content.title }}</p>
          <span class="mt-3 text-[0.95rem] font-semibold text-forest">{{ selected === i ? 'Открыто ниже ↓' : 'Показать задание' }}</span>
        </button>
      </div>

      <!-- Почему -->
      <section v-if="current" id="demo-panel" role="tabpanel" class="mt-12" aria-live="polite">
        <h2 class="text-[1.9rem]">Почему {{ current.nickname }} получил(а) именно это задание</h2>
        <div class="mt-6 grid gap-4 md:grid-cols-3">
          <div class="rounded-2xl bg-surface p-5 ring-1 ring-line">
            <p class="eyebrow">1 · Уровень</p>
            <p class="mt-2"><strong>{{ formatPercent(current.attempt.percent) }}</strong> верных ответов →
              {{ current.attempt.percent < 50 ? 'меньше 50%' : current.attempt.percent < 80 ? 'от 50% до 80%' : '80% и выше' }} →
              <strong>{{ LEVEL_INFO[current.attempt.level].short.toLowerCase() }}</strong>.</p>
            <p class="mt-2 text-[0.95rem] text-ink-soft">{{ LEVEL_INFO[current.attempt.level].description }} Уровень назначает алгоритм, ИИ его не меняет.</p>
          </div>
          <div class="rounded-2xl bg-surface p-5 ring-1 ring-line">
            <p class="eyebrow">2 · Ошибки</p>
            <p class="mt-2">Задание тренирует темы, где были ошибки:</p>
            <p class="mt-2 text-[0.95rem] text-ink-soft">{{ current.attempt.weakTopics.join(', ') || 'ошибок нет' }}.</p>
          </div>
          <div class="rounded-2xl bg-surface p-5 ring-1 ring-line">
            <p class="eyebrow">3 · Интересы</p>
            <p class="mt-2">Сюжет задания взят из мира: <strong>{{ interestLabels(current.interests).join(', ').toLowerCase() }}</strong>.</p>
            <p class="mt-2 text-[0.95rem] text-ink-soft">Учебная цель та же, что у всех: цели занятия выше.</p>
          </div>
        </div>

        <div class="mt-8 flex flex-wrap items-center gap-3">
          <template v-if="ai?.mode === 'ai'">
            <button type="button" class="btn btn-primary" :disabled="!!liveBusy" @click="generateLive(current)">
              <Sparkles class="h-5 w-5" aria-hidden="true" /> {{ live[current.key] ? 'Сгенерировать ещё раз' : 'Сгенерировать с ИИ сейчас' }}
            </button>
            <button v-if="live[current.key]" type="button" class="btn btn-ghost" @click="showLive[current.key] = !showLive[current.key]">
              <RotateCcw class="h-5 w-5" aria-hidden="true" /> {{ showLive[current.key] ? 'Показать подготовленный пример' : 'Показать результат ИИ' }}
            </button>
          </template>
          <p v-else class="rounded-xl bg-ochre-soft px-4 py-3 text-[0.98rem]">
            Сейчас показаны подготовленные примеры. Чтобы сгенерировать задания вживую, добавьте ключ API в файл <code>.env</code> и перезапустите приложение.
          </p>
        </div>
        <div class="mt-4"><WaitingDots v-if="liveBusy" label="ИИ составляет задание по тем же данным: уровень, ошибки, интересы…" /></div>
        <ErrorNote class="mt-4" :message="liveError" />

        <div class="mt-6">
          <Transition name="fade" mode="out-in">
            <AssignmentView
              v-if="shown" :key="current.key + (showLive[current.key] ? '-live' : '')"
              :content="shown.content" :level="current.attempt.level" :source="shown.source" :model="shown.model" :notice="shown.notice"
            />
          </Transition>
        </div>
      </section>
    </template>
  </div>
</template>
