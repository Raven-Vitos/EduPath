<script setup lang="ts">
import { CircleCheck, CircleX, RotateCcw } from 'lucide-vue-next'
import { LEVEL_INFO, interestLabels, type AssignmentContent, type AssignmentSource, type InterestSelection, type Level } from '~~/shared/domain'

interface Review { id: number; text: string; options: string[]; chosen: number | null; correctIndex: number; isCorrect: boolean; explanation: string; topic: string }
interface Attempt { id: number; lessonId: number; lessonTitle: string; lessonSubject: string; correct: number; total: number; percent: number; level: Level; weakTopics: string[]; interests: InterestSelection; review: Review[] }
interface Assignment { id: number; level: Level; source: AssignmentSource; model: string | null; notice: string; content: AssignmentContent; editedByTeacher: boolean }

const route = useRoute()
const sid = computed(() => Number(route.params.sid))
const aid = computed(() => Number(route.params.aid))
const { data, error } = await useFetch<{ attempt: Attempt; assignment: Assignment | null }>(() => `/api/student/attempts/${aid.value}`)
useHead({ title: () => `Результат: ${data.value?.attempt.lessonTitle ?? ''} — EduPath` })

const assignment = ref<Assignment | null>(data.value?.assignment ?? null)
const generating = ref(false)
const genErr = ref<string | null>(null)
const letters = ['А', 'Б', 'В', 'Г']

async function generate() {
  generating.value = true
  genErr.value = null
  try {
    assignment.value = await $fetch<Assignment>(`/api/student/attempts/${aid.value}/assignment`, { method: 'POST' })
  } catch (e) {
    genErr.value = apiError(e)
  } finally {
    generating.value = false
  }
}
onMounted(() => {
  if (!assignment.value && data.value) generate()
})

const ring = computed(() => {
  const p = data.value?.attempt.percent ?? 0
  const c = 2 * Math.PI * 52
  return { c, offset: c * (1 - p / 100) }
})
</script>

<template>
  <div class="container-page pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="data">
      <NuxtLink :to="`/student/${sid}`" class="link text-[0.95rem]">← К занятиям</NuxtLink>
      <section class="mt-5 grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <div class="relative mx-auto h-40 w-40 rise">
          <svg viewBox="0 0 120 120" class="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#E3EBDD" stroke-width="12" />
            <circle cx="60" cy="60" r="52" fill="none" stroke="#316B55" stroke-width="12" stroke-linecap="round" :stroke-dasharray="ring.c" :stroke-dashoffset="ring.offset" class="transition-[stroke-dashoffset] duration-1000 ease-out" />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="font-display text-[2.3rem] font-semibold leading-none">{{ formatPercent(data.attempt.percent) }}</span>
            <span class="text-[0.9rem] text-ink-soft">{{ data.attempt.correct }} из {{ data.attempt.total }}</span>
          </div>
        </div>
        <div class="rise rise-1">
          <p class="eyebrow">{{ data.attempt.lessonSubject }} · {{ data.attempt.lessonTitle }}</p>
          <h1 class="mt-2 text-[2.2rem] md:text-[2.6rem]">Результат теста</h1>
          <div class="mt-3 flex flex-wrap items-center gap-2"><span>Уровень по тесту</span><LevelBadge :level="data.attempt.level" /></div>
          <p class="mt-3 max-w-2xl text-ink-soft">{{ LEVEL_INFO[data.attempt.level].description }}</p>
          <p v-if="data.attempt.weakTopics.length" class="mt-2">
            <span class="text-ink-soft">Стоит закрепить:</span>
            <span v-for="t in data.attempt.weakTopics" :key="t" class="chip ml-1.5 mt-1 bg-ochre-soft text-[0.88rem]">{{ t }}</span>
          </p>
          <p v-else class="mt-2 text-forest">Все ответы верные — отличная работа!</p>
        </div>
      </section>

      <section class="mt-12" aria-labelledby="task-h">
        <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2 id="task-h" class="text-[1.9rem]">Твоё персональное задание</h2>
          <p class="text-ink-soft">Интересы: {{ interestLabels(data.attempt.interests).join(', ') || 'без персонализации' }}</p>
        </div>
        <div v-if="generating" class="card flex min-h-48 flex-col items-center justify-center gap-4 p-8 text-center">
          <WaitingDots label="Составляем задание: учитываем уровень, ошибки и интересы…" />
          <p class="text-[0.95rem] text-ink-soft">Обычно это занимает до минуты.</p>
        </div>
        <template v-else-if="assignment">
          <AssignmentView :content="assignment.content" :level="assignment.level" :source="assignment.source" :model="assignment.model" :notice="assignment.notice" :edited="assignment.editedByTeacher" />
        </template>
        <div v-else class="space-y-3">
          <ErrorNote :message="genErr" />
          <button type="button" class="btn btn-primary" @click="generate"><RotateCcw class="h-5 w-5" aria-hidden="true" /> Попробовать ещё раз</button>
        </div>
      </section>

      <section class="mt-12" aria-labelledby="review-h">
        <details class="card p-6 md:p-8">
          <summary id="review-h" class="cursor-pointer font-display text-[1.5rem] font-semibold">Разбор ответов</summary>
          <ol class="mt-6 space-y-6">
            <li v-for="(r, i) in data.attempt.review" :key="r.id" class="border-t border-line pt-5">
              <p class="flex items-center gap-2 text-[0.92rem] text-ink-soft">
                <CircleCheck v-if="r.isCorrect" class="h-5 w-5 text-forest" aria-hidden="true" /><CircleX v-else class="h-5 w-5 text-danger" aria-hidden="true" />
                {{ i + 1 }} · {{ r.topic }} · {{ r.isCorrect ? 'верно' : 'ошибка' }}
              </p>
              <p class="mt-1 whitespace-pre-line font-semibold">{{ r.text }}</p>
              <p v-if="!r.isCorrect" class="mt-2 text-danger">Твой ответ: {{ r.chosen === null ? 'нет ответа' : `${letters[r.chosen]}) ${r.options[r.chosen]}` }}</p>
              <p class="mt-1 text-forest">Правильно: {{ letters[r.correctIndex] }}) {{ r.options[r.correctIndex] }}</p>
              <p class="mt-1 text-ink-soft">{{ r.explanation }}</p>
            </li>
          </ol>
        </details>
      </section>
    </template>
  </div>
</template>
