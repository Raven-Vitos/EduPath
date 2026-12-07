<script setup lang="ts">
import { Plus, X, Eye, PenLine } from 'lucide-vue-next'
const { id, data: lesson, error, refresh } = await useTeacherLesson()
useHead({ title: () => `Материал: ${lesson.value?.title ?? ''} — EduPath` })

const lecture = ref(lesson.value?.lecture ?? '')
const goals = ref<string[]>(lesson.value?.goals.length ? [...lesson.value.goals] : [''])
const preview = ref(false)
const busy = ref(false)
const err = ref<string | null>(null)
const saved = ref<string | null>(null)

const chars = computed(() => lecture.value.trim().length)

async function save(next: boolean) {
  busy.value = true
  err.value = null
  saved.value = null
  try {
    const result = await $fetch<{ publicationNotice: string | null }>(`/api/teacher/lessons/${id.value}`, {
      method: 'PUT', body: { lecture: lecture.value, goals: goals.value },
    })
    await refresh()
    if (next && !result.publicationNotice) await navigateTo(`/teacher/lessons/${id.value}/test`)
    else saved.value = result.publicationNotice ?? 'Сохранено.'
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
      <LessonStepper :lesson-id="id" current="material" :title="lesson.title" :status="lesson.status" />
      <div class="grid gap-8 lg:grid-cols-[1fr_340px]">
        <section class="card p-6 md:p-8">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label for="lecture" class="text-[1.4rem] font-display font-semibold">Текст лекции</label>
            <button type="button" class="btn btn-quiet btn-sm" :aria-pressed="preview" @click="preview = !preview">
              <component :is="preview ? PenLine : Eye" class="h-4 w-4" aria-hidden="true" /> {{ preview ? 'Редактировать' : 'Как увидит обучающийся' }}
            </button>
          </div>
          <div v-if="preview" class="min-h-80 rounded-xl border border-line bg-paper/50 p-5"><LectureText :text="lecture || 'Текст пока пуст.'" /></div>
          <template v-else>
            <textarea id="lecture" v-model="lecture" class="input min-h-[28rem] font-[inherit]" aria-describedby="lecture-hint" placeholder="Вставьте или напишите текст лекции…" />
            <p id="lecture-hint" class="field-hint">
              Оформление: строка «## Заголовок» — раздел, «- пункт» — список, блок между строками ``` — код или формула. Символов: {{ chars }} (нужно не меньше 200).
            </p>
          </template>
        </section>

        <aside class="space-y-6">
          <section class="card p-6">
            <h2 class="text-[1.4rem]">Образовательные цели</h2>
            <p class="field-hint mb-4">Что обучающийся должен уметь после занятия. Цели передаются ИИ и проверяются в задании.</p>
            <ol class="space-y-3">
              <li v-for="(g, i) in goals" :key="i" class="flex items-start gap-2">
                <label :for="`goal-${i}`" class="sr-only">Цель {{ i + 1 }}</label>
                <textarea :id="`goal-${i}`" v-model="goals[i]" rows="2" class="input py-2" placeholder="Например: применять формулу I = U / R" />
                <button type="button" class="btn btn-quiet btn-sm !px-2.5" :aria-label="`Удалить цель ${i + 1}`" @click="goals.splice(i, 1)"><X class="h-4 w-4" aria-hidden="true" /></button>
              </li>
            </ol>
            <button type="button" class="btn btn-ghost btn-sm mt-3" @click="goals.push('')"><Plus class="h-4 w-4" aria-hidden="true" /> Добавить цель</button>
          </section>
          <div class="space-y-3">
            <ErrorNote :message="err" />
            <p v-if="saved" role="status" class="text-forest">{{ saved }}</p>
            <button type="button" class="btn btn-primary w-full" :disabled="busy" @click="save(true)">Сохранить и перейти к тесту</button>
            <button type="button" class="btn btn-ghost w-full" :disabled="busy" @click="save(false)">Только сохранить</button>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>
