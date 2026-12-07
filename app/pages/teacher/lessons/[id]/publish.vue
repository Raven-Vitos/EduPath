<script setup lang="ts">
import { CircleCheck, CircleDashed, Send, Undo2, Users } from 'lucide-vue-next'
const { id, data: lesson, error, refresh } = await useTeacherLesson()
useHead({ title: () => `Публикация: ${lesson.value?.title ?? ''} — EduPath` })
const busy = ref(false)
const err = ref<string | null>(null)
const ready = computed(() => lesson.value?.checklist.every((c) => c.ok))
const letters = ['А', 'Б', 'В', 'Г']

async function setPublished(published: boolean) {
  busy.value = true
  err.value = null
  try {
    await $fetch(`/api/teacher/lessons/${id.value}/publish`, { method: 'POST', body: { published } })
    await refresh()
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="container-page pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="lesson">
      <LessonStepper :lesson-id="id" current="publish" :title="lesson.title" :status="lesson.status" />
      <div class="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div class="space-y-8">
          <section class="card p-6 md:p-9">
            <p class="eyebrow">Предварительный просмотр · {{ lesson.subject }}</p>
            <h2 class="mt-2 text-[2rem]">{{ lesson.title }}</h2>
            <ul class="mt-4 space-y-1 text-ink-soft"><li v-for="g in lesson.goals" :key="g">— {{ g }}</li></ul>
            <details class="mt-6 rounded-xl border border-line px-5 py-3">
              <summary class="cursor-pointer font-semibold text-forest">Текст лекции</summary>
              <div class="pt-4"><LectureText :text="lesson.lecture" /></div>
            </details>
          </section>
          <section class="card p-6 md:p-9">
            <h2 class="text-[1.6rem]">Тест · {{ lesson.questions.length }} вопр.</h2>
            <p class="field-hint">Правильные ответы видны только вам. Обучающийся увидит их после завершения теста.</p>
            <ol class="mt-5 space-y-5">
              <li v-for="(q, i) in lesson.questions" :key="q.id" class="border-t border-line pt-4">
                <p class="text-[0.9rem] text-ink-soft">{{ i + 1 }} · {{ q.topic }}</p>
                <p class="whitespace-pre-line font-semibold">{{ q.text }}</p>
                <ul class="mt-2 grid gap-1 sm:grid-cols-2">
                  <li v-for="(o, j) in q.options" :key="j" :class="j === q.correctIndex ? 'font-semibold text-forest' : 'text-ink-soft'">{{ letters[j] }}) {{ o }}<span v-if="j === q.correctIndex"> ✓</span></li>
                </ul>
              </li>
            </ol>
          </section>
        </div>
        <aside class="lg:sticky lg:top-24 lg:self-start">
          <section class="card p-6">
            <h2 class="text-[1.4rem]">Готовность к публикации</h2>
            <ul class="mt-4 space-y-2.5">
              <li v-for="c in lesson.checklist" :key="c.label" class="flex gap-2.5">
                <CircleCheck v-if="c.ok" class="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <CircleDashed v-else class="mt-0.5 h-5 w-5 shrink-0 text-ochre" aria-hidden="true" />
                <span :class="c.ok ? '' : 'text-ink-soft'">{{ c.label }}<span class="sr-only">{{ c.ok ? ' — выполнено' : ' — не выполнено' }}</span></span>
              </li>
            </ul>
            <div class="mt-6 space-y-3">
              <ErrorNote :message="err" />
              <template v-if="lesson.status === 'published'">
                <p class="rounded-xl bg-sage px-4 py-3 text-forest" role="status">Занятие опубликовано и доступно обучающимся.</p>
                <NuxtLink :to="`/teacher/lessons/${id}/results`" class="btn btn-primary w-full"><Users class="h-5 w-5" aria-hidden="true" /> Результаты обучающихся</NuxtLink>
                <button type="button" class="btn btn-danger w-full" :disabled="busy" @click="setPublished(false)"><Undo2 class="h-5 w-5" aria-hidden="true" /> Снять с публикации</button>
              </template>
              <button v-else type="button" class="btn btn-primary w-full" :disabled="busy || !ready" @click="setPublished(true)"><Send class="h-5 w-5" aria-hidden="true" /> Опубликовать занятие</button>
            </div>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>
