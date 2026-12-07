<script setup lang="ts">
import { Plus, Sparkles, Save, BadgeCheck, CircleCheck } from 'lucide-vue-next'
import { questionProblems } from '~~/shared/domain'
import type { TeacherQuestion } from '~/composables/teacher'

const { id, data: lesson, error, refresh } = await useTeacherLesson()
const { data: ai } = useAiStatus()
useHead({ title: () => `Тест: ${lesson.value?.title ?? ''} — EduPath` })

const clone = (qs: TeacherQuestion[]) => qs.map((q) => ({ ...q, options: [...q.options] as TeacherQuestion['options'] }))
const questions = ref<TeacherQuestion[]>(clone(lesson.value?.questions ?? []))
const strip = (qs: TeacherQuestion[]) => JSON.stringify(qs.map(({ id: _id, ...q }) => q))
const dirty = computed(() => strip(questions.value) !== strip(lesson.value?.questions ?? []))
const invalid = computed(() => questions.value.filter((q) => questionProblems(q).length).length)

const busy = ref<'save' | 'gen' | 'approve' | null>(null)
const err = ref<string | null>(null)
const info = ref<string | null>(null)
const genCount = ref(10)

const blank = (): TeacherQuestion => ({ text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '', topic: '' })
function move(i: number, d: -1 | 1) {
  const arr = questions.value
  ;[arr[i], arr[i + d]] = [arr[i + d]!, arr[i]!]
}

async function save() {
  busy.value = 'save'
  err.value = info.value = null
  try {
    await $fetch(`/api/teacher/lessons/${id.value}/questions`, { method: 'PUT', body: { questions: questions.value } })
    await refresh()
    questions.value = clone(lesson.value!.questions)
    info.value = 'Тест сохранён. Проверьте вопросы и утвердите тест.'
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = null
  }
}

async function generate() {
  busy.value = 'gen'
  err.value = info.value = null
  try {
    const r = await $fetch<{ questions: TeacherQuestion[]; model: string }>(`/api/teacher/lessons/${id.value}/generate-test`, { method: 'POST', body: { count: genCount.value } })
    questions.value = r.questions
    info.value = `ИИ (${r.model}) предложил ${r.questions.length} вопросов. Это черновик: проверьте, исправьте и нажмите «Сохранить тест».`
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = null
  }
}

async function approve() {
  busy.value = 'approve'
  err.value = info.value = null
  try {
    await $fetch(`/api/teacher/lessons/${id.value}/approve`, { method: 'POST' })
    await refresh()
    await navigateTo(`/teacher/lessons/${id.value}/publish`)
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="container-page pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="lesson">
      <LessonStepper :lesson-id="id" current="test" :title="lesson.title" :status="lesson.status" />

      <section class="card mb-8 flex flex-col gap-4 p-6 md:flex-row md:items-center">
        <div class="flex-1">
          <h2 class="flex items-center gap-2 text-[1.4rem]"><Sparkles class="h-5 w-5 text-forest" aria-hidden="true" /> Генерация теста по лекции</h2>
          <p v-if="ai?.mode === 'ai'" class="text-ink-soft">ИИ предложит вопросы по тексту лекции. Ничего не сохранится без вашей проверки.</p>
          <p v-else class="text-ink-soft">Демо-режим: генерация теста требует ключа API. Вопросы можно создать вручную ниже.</p>
        </div>
        <div v-if="ai?.mode === 'ai'" class="flex flex-wrap items-end gap-3">
          <div>
            <label for="gen-count" class="field-label text-[0.95rem]">Вопросов</label>
            <select id="gen-count" v-model.number="genCount" class="input !w-24 !py-2.5"><option v-for="n in [5, 8, 10, 12]" :key="n" :value="n">{{ n }}</option></select>
          </div>
          <button type="button" class="btn btn-accent" :disabled="!!busy" @click="generate"><Sparkles class="h-5 w-5" aria-hidden="true" /> {{ questions.length ? 'Заменить вопросы ИИ-черновиком' : 'Сгенерировать' }}</button>
        </div>
      </section>
      <WaitingDots v-if="busy === 'gen'" class="mb-6" label="ИИ читает лекцию и составляет вопросы…" />

      <div class="space-y-5">
        <TransitionGroup name="fade">
          <QuestionEditor v-for="(q, i) in questions" :key="q.id ?? `n${i}`" v-model="questions[i]!" :index="i" :total="questions.length" @remove="questions.splice(i, 1)" @move="(d) => move(i, d)" />
        </TransitionGroup>
        <button type="button" class="btn btn-ghost" @click="questions.push(blank())"><Plus class="h-5 w-5" aria-hidden="true" /> Добавить вопрос</button>
      </div>

      <div class="sticky bottom-0 z-20 mt-8 border-t border-line bg-paper/95 py-4 backdrop-blur">
        <div class="flex flex-wrap items-center gap-3">
          <p class="mr-auto text-ink-soft" aria-live="polite">
            {{ questions.length }} вопр.<template v-if="invalid"> · требуют заполнения: {{ invalid }}</template>
            <template v-if="dirty"> · <strong class="text-ink">есть несохранённые изменения</strong></template>
            <template v-else-if="lesson.testApproved"> · <span class="inline-flex items-center gap-1 text-forest"><CircleCheck class="h-4 w-4" aria-hidden="true" /> тест утверждён</span></template>
          </p>
          <button type="button" class="btn btn-ghost" :disabled="!!busy || !dirty" @click="save"><Save class="h-5 w-5" aria-hidden="true" /> Сохранить тест</button>
          <button type="button" class="btn btn-primary" :disabled="!!busy || dirty || !questions.length" :title="dirty ? 'Сначала сохраните изменения' : ''" @click="approve">
            <BadgeCheck class="h-5 w-5" aria-hidden="true" /> {{ lesson.testApproved ? 'Далее: публикация' : 'Утвердить тест' }}
          </button>
        </div>
        <div class="mt-3 space-y-2">
          <ErrorNote :message="err" />
          <p v-if="info" role="status" class="text-forest">{{ info }}</p>
          <p v-if="lesson.status === 'published' && dirty" class="text-[0.95rem] text-ink-soft">После сохранения изменений занятие вернётся в черновик — тест нужно будет утвердить и опубликовать снова.</p>
        </div>
      </div>
    </template>
  </div>
</template>
