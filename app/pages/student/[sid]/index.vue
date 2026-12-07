<script setup lang="ts">
import { BookOpen, ArrowRight, NotebookPen } from 'lucide-vue-next'
const { sid, data, error } = await useStudentProfile()
const { data: lessons } = await useFetch<{ id: number; title: string; subject: string; questionCount: number }[]>('/api/student/lessons')
useHead({ title: () => `${data.value?.student.nickname ?? 'Обучающийся'} — EduPath` })
const withAssignments = computed(() => data.value?.attempts.filter((a) => a.assignmentId) ?? [])
const triedLessons = computed(() => new Set(data.value?.attempts.map((a) => a.lessonId)))
</script>

<template>
  <div class="container-page pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="data">
      <NuxtLink to="/student" class="link text-[0.95rem]">← Сменить профиль</NuxtLink>
      <h1 class="mt-3 text-[2.3rem] md:text-[2.8rem]">Привет, {{ data.student.nickname }}!</h1>
      <p class="mt-2 text-ink-soft">Выбери занятие: прочитай лекцию, пройди тест и получи задание, сделанное под тебя.</p>

      <section class="mt-8" aria-labelledby="lessons-h">
        <h2 id="lessons-h" class="mb-4 text-[1.6rem]">Доступные занятия</h2>
        <ul class="grid gap-5 md:grid-cols-3">
          <li v-for="(l, i) in lessons" :key="l.id" class="rise" :class="`rise-${Math.min(i + 1, 4)}`">
            <NuxtLink :to="`/student/${sid}/lessons/${l.id}`" class="card group flex h-full flex-col p-6 transition hover:-translate-y-0.5 hover:border-forest">
              <BookOpen class="h-7 w-7 text-forest" aria-hidden="true" />
              <span class="mt-4 text-ink-soft">{{ l.subject }}</span>
              <span class="font-display text-[1.4rem] font-semibold leading-tight">{{ l.title }}</span>
              <span class="mt-auto flex items-center justify-between pt-5 text-[0.95rem]">
                <span class="text-ink-soft">{{ l.questionCount }} вопросов<template v-if="triedLessons.has(l.id)"> · уже проходил(а)</template></span>
                <ArrowRight class="h-5 w-5 text-forest transition group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </NuxtLink>
          </li>
        </ul>
        <p v-if="lessons && !lessons.length" class="text-ink-soft">Опубликованных занятий пока нет.</p>
      </section>

      <section class="mt-12" aria-labelledby="my-h">
        <h2 id="my-h" class="mb-4 text-[1.6rem]">Мои задания</h2>
        <ul v-if="withAssignments.length" class="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
          <li v-for="a in withAssignments" :key="a.attemptId">
            <NuxtLink :to="`/student/${sid}/attempts/${a.attemptId}`" class="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-sage/30 md:px-7">
              <NotebookPen class="h-6 w-6 text-forest" aria-hidden="true" />
              <span class="min-w-0 flex-1">
                <span class="block font-semibold">{{ a.assignmentTitle }}</span>
                <span class="text-[0.92rem] text-ink-soft">{{ a.subject }} · {{ a.lessonTitle }} · {{ formatDate(a.createdAt) }}</span>
              </span>
              <span class="text-ink-soft">{{ formatPercent(a.percent) }}</span>
              <LevelBadge v-if="a.assignmentLevel" :level="a.assignmentLevel" size="sm" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="text-ink-soft">Здесь появятся сохранённые задания после прохождения теста.</p>
      </section>
    </template>
  </div>
</template>
