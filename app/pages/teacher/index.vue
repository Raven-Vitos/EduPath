<script setup lang="ts">
import { Plus, FileText, ChartColumn, PenLine } from 'lucide-vue-next'
import type { LessonStatus } from '~~/shared/domain'
useHead({ title: 'Кабинет преподавателя — EduPath' })
interface Summary { id: number; title: string; subject: string; status: LessonStatus; testApproved: boolean; questionCount: number; attemptCount: number; updatedAt: string; isDemo: boolean }
const { data: lessons, error } = await useFetch<Summary[]>('/api/teacher/lessons')
</script>

<template>
  <div class="container-page pt-10">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Кабинет преподавателя</p>
        <h1 class="mt-2 text-[2.3rem] md:text-[2.8rem]">Мои занятия</h1>
        <p class="mt-2 max-w-xl text-ink-soft">Создайте занятие, проверьте тест и опубликуйте — обучающиеся получат персональные задания автоматически.</p>
      </div>
      <NuxtLink to="/teacher/lessons/new" class="btn btn-primary"><Plus class="h-5 w-5" aria-hidden="true" /> Создать занятие</NuxtLink>
    </div>
    <ErrorNote class="mt-6" :message="error ? apiError(error) : null" />

    <ul v-if="lessons" class="mt-8 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]">
      <li v-for="l in lessons" :key="l.id" class="flex flex-col gap-4 p-5 md:flex-row md:items-center md:px-7">
        <div class="min-w-0 flex-1">
          <p class="text-[0.95rem] text-ink-soft">{{ l.subject }}<template v-if="l.isDemo"> · демо-занятие</template></p>
          <h2 class="text-[1.4rem]">
            <NuxtLink :to="`/teacher/lessons/${l.id}/${l.status === 'published' ? 'results' : 'material'}`" class="hover:text-forest">{{ l.title }}</NuxtLink>
          </h2>
          <div class="mt-2 flex flex-wrap gap-2 text-[0.9rem]">
            <span class="chip" :class="l.status === 'published' ? 'bg-forest text-white' : 'bg-ochre-soft'">{{ l.status === 'published' ? 'Опубликовано' : 'Черновик' }}</span>
            <span class="chip bg-paper ring-1 ring-line">{{ l.questionCount }} вопр. · {{ l.testApproved ? 'тест утверждён' : 'тест не утверждён' }}</span>
            <span class="chip bg-paper ring-1 ring-line">Попыток: {{ l.attemptCount }}</span>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <NuxtLink :to="`/teacher/lessons/${l.id}/info`" class="btn btn-ghost btn-sm"><PenLine class="h-4 w-4" aria-hidden="true" /> Редактировать</NuxtLink>
          <NuxtLink :to="`/teacher/lessons/${l.id}/results`" class="btn btn-quiet btn-sm"><ChartColumn class="h-4 w-4" aria-hidden="true" /> Результаты</NuxtLink>
        </div>
      </li>
      <li v-if="!lessons.length" class="flex items-center gap-3 p-8 text-ink-soft"><FileText class="h-6 w-6" aria-hidden="true" /> Занятий пока нет.</li>
    </ul>
  </div>
</template>
