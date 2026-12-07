<script setup lang="ts">
import { ArrowRight, Inbox } from 'lucide-vue-next'
import { interestLabels, type AssignmentSource, type InterestSelection, type Level } from '~~/shared/domain'
interface Row {
  attemptId: number; nickname: string; isDemoStudent: boolean; percent: number; correct: number; total: number; level: Level
  weakTopics: string[]; interests: InterestSelection; createdAt: string
  assignment: { id: number; level: Level; source: AssignmentSource; editedByTeacher: boolean; title: string } | null
}
const route = useRoute()
const id = computed(() => Number(route.params.id))
const { data, error } = await useFetch<{ lesson: { id: number; title: string; subject: string; status: string }; results: Row[] }>(() => `/api/teacher/lessons/${id.value}/results`)
useHead({ title: () => `Результаты: ${data.value?.lesson.title ?? ''} — EduPath` })
const counts = computed(() => {
  const c = { basic: 0, intermediate: 0, advanced: 0 } as Record<Level, number>
  for (const r of data.value?.results ?? []) c[r.level]++
  return c
})
</script>

<template>
  <div class="container-page pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="data">
      <LessonStepper :lesson-id="id" current="results" :title="data.lesson.title" :status="data.lesson.status" />
      <div v-if="data.results.length" class="mb-6 flex flex-wrap items-center gap-3 text-ink-soft">
        <span>Попыток: <strong class="text-ink">{{ data.results.length }}</strong></span>
        <LevelBadge level="basic" size="sm" /> {{ counts.basic }}
        <LevelBadge level="intermediate" size="sm" /> {{ counts.intermediate }}
        <LevelBadge level="advanced" size="sm" /> {{ counts.advanced }}
      </div>
      <div v-if="!data.results.length" class="card flex items-center gap-3 p-8 text-ink-soft"><Inbox class="h-6 w-6" aria-hidden="true" /> Пока никто не прошёл тест этого занятия.</div>
      <ul v-else class="space-y-4">
        <li v-for="r in data.results" :key="r.attemptId" class="card grid gap-4 p-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.3fr)] md:items-center md:px-7">
          <div>
            <p class="font-display text-[1.3rem] font-semibold">{{ r.nickname }}<span v-if="r.isDemoStudent" class="ml-2 align-middle text-[0.8rem] font-sans font-medium text-ink-soft">демо-профиль</span></p>
            <p class="text-[0.92rem] text-ink-soft">{{ formatDate(r.createdAt) }}</p>
            <p class="mt-1 text-[0.92rem] text-ink-soft">Интересы: {{ interestLabels(r.interests).join(', ') || 'без персонализации' }}</p>
          </div>
          <div>
            <p class="text-[1.5rem] font-semibold">{{ formatPercent(r.percent) }} <span class="text-[1rem] font-normal text-ink-soft">({{ r.correct }}/{{ r.total }})</span></p>
            <LevelBadge :level="r.level" size="sm" />
            <p v-if="r.weakTopics.length" class="mt-2 text-[0.92rem] text-ink-soft">Закрепить: {{ r.weakTopics.join(', ') }}</p>
          </div>
          <div>
            <template v-if="r.assignment">
              <p class="font-semibold">{{ r.assignment.title }}</p>
              <div class="mt-1.5 flex flex-wrap items-center gap-2">
                <LevelBadge v-if="r.assignment.level !== r.level" :level="r.assignment.level" size="sm" />
                <SourceBadge :source="r.assignment.source" :edited="r.assignment.editedByTeacher" />
              </div>
              <NuxtLink :to="`/teacher/assignments/${r.assignment.id}`" class="btn btn-ghost btn-sm mt-3">Открыть и скорректировать <ArrowRight class="h-4 w-4" aria-hidden="true" /></NuxtLink>
            </template>
            <p v-else class="text-ink-soft">Задание ещё не получено обучающимся.</p>
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>
