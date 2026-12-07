<script setup lang="ts">
import { Target, ArrowRight } from 'lucide-vue-next'
const route = useRoute()
const sid = computed(() => Number(route.params.sid))
const lid = computed(() => Number(route.params.lid))
const { data: lesson, error } = await useFetch<{ id: number; title: string; subject: string; lecture: string; goals: string[]; questions: unknown[] }>(() => `/api/student/lessons/${lid.value}`, { key: `s-lesson-${lid.value}` })
useHead({ title: () => `${lesson.value?.title ?? 'Лекция'} — EduPath` })
</script>

<template>
  <div class="container-read pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <article v-if="lesson">
      <NuxtLink :to="`/student/${sid}`" class="link text-[0.95rem]">← К занятиям</NuxtLink>
      <p class="eyebrow mt-5">{{ lesson.subject }} · Шаг 1 из 3 — лекция</p>
      <h1 class="mt-2 text-[2.4rem] md:text-[3rem]">{{ lesson.title }}</h1>
      <section class="mt-6 rounded-2xl bg-sage/60 p-5" aria-labelledby="goals-h">
        <h2 id="goals-h" class="text-[1.2rem]">После занятия ты сможешь</h2>
        <ul class="mt-2 space-y-1.5"><li v-for="g in lesson.goals" :key="g" class="flex gap-2"><Target class="mt-1 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />{{ g }}</li></ul>
      </section>
      <div class="mt-8"><LectureText :text="lesson.lecture" /></div>
      <div class="mt-12 flex flex-wrap items-center gap-4 border-t border-line pt-8">
        <NuxtLink :to="`/student/${sid}/lessons/${lid}/interests`" class="btn btn-primary">Я изучил(а) лекцию — дальше <ArrowRight class="h-5 w-5" aria-hidden="true" /></NuxtLink>
        <span class="text-ink-soft">Тест: {{ lesson.questions.length }} вопросов</span>
      </div>
    </article>
  </div>
</template>
