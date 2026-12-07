<script setup lang="ts">
import { ArrowLeft, ArrowRight, Flag } from 'lucide-vue-next'
const route = useRoute()
const sid = computed(() => Number(route.params.sid))
const lid = computed(() => Number(route.params.lid))
interface Q { id: number; text: string; options: string[] }
const { data: lesson, error } = await useFetch<{ title: string; questions: Q[] }>(() => `/api/student/lessons/${lid.value}`, { key: `s-lesson-${lid.value}` })
useHead({ title: () => `Тест: ${lesson.value?.title ?? ''} — EduPath` })

const storageKey = computed(() => `edupath-test-${sid.value}-${lid.value}`)
const index = ref(0)
const answers = ref<Record<number, number>>({})
const submissionId = ref('')
const dir = ref(1)
const busy = ref(false)
const err = ref<string | null>(null)
const letters = ['А', 'Б', 'В', 'Г']

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
onMounted(() => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey.value) || 'null')
    if (saved && JSON.stringify(saved.questionIds) === JSON.stringify(qs.value.map((question) => question.id))) {
      answers.value = saved.answers ?? {}
      submissionId.value = saved.submissionId ?? ''
      index.value = Math.min(saved.index ?? 0, (lesson.value?.questions.length ?? 1) - 1)
    }
  } catch {}
})
watch([answers, index, submissionId], () => {
  if (import.meta.client) sessionStorage.setItem(storageKey.value, JSON.stringify({
    answers: answers.value, index: index.value, submissionId: submissionId.value,
    questionIds: qs.value.map((question) => question.id),
  }))
}, { deep: true })

const qs = computed(() => lesson.value?.questions ?? [])
const q = computed(() => qs.value[index.value])
const answeredCount = computed(() => qs.value.filter((x) => typeof answers.value[x.id] === 'number').length)
const isLast = computed(() => index.value === qs.value.length - 1)
const unanswered = computed(() => qs.value.map((x, i) => (typeof answers.value[x.id] === 'number' ? -1 : i + 1)).filter((i) => i > 0))
const confirmFinish = ref(false)
const showUnanswered = computed(() => confirmFinish.value && unanswered.value.length > 0)

function go(d: 1 | -1) {
  dir.value = d
  index.value = Math.min(Math.max(index.value + d, 0), qs.value.length - 1)
  confirmFinish.value = false
}
function choose(i: number) {
  if (q.value) answers.value = { ...answers.value, [q.value.id]: i }
}
function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const t = e.target as HTMLElement
  if (t && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) && (t as HTMLInputElement).type !== 'radio') return
  const n = ['1', '2', '3', '4'].indexOf(e.key)
  if (n >= 0) choose(n)
}

async function finish() {
  if (busy.value) return
  if (unanswered.value.length && !confirmFinish.value) {
    confirmFinish.value = true
    return
  }
  busy.value = true
  err.value = null
  try {
    submissionId.value ||= crypto.randomUUID()
    const student = await $fetch<{ student: { interests: unknown } }>(`/api/students/${sid.value}`)
    const attempt = await $fetch<{ id: number }>('/api/student/attempts', {
      method: 'POST',
      body: {
        lessonId: lid.value, studentId: sid.value, answers: answers.value, interests: student.student.interests,
        submissionId: submissionId.value, questionIds: qs.value.map((question) => question.id),
      },
    })
    sessionStorage.removeItem(storageKey.value)
    await navigateTo(`/student/${sid.value}/attempts/${attempt.id}`)
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="container-read pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="lesson && q">
      <p class="eyebrow">Шаг 3 из 3 — тест · {{ lesson.title }}</p>
      <ProgressBar class="mt-4" :value="answeredCount" :max="qs.length" :label="`Вопрос ${index + 1} из ${qs.length} · отвечено ${answeredCount}`" />

      <div class="relative mt-8 min-h-[26rem]" :style="{ '--q-dir': dir > 0 ? '28px' : '-28px' }">
        <Transition name="q" mode="out-in">
          <fieldset :key="q.id" class="card p-6 md:p-9">
            <legend class="sr-only">Вопрос {{ index + 1 }}</legend>
            <p class="font-display text-[1.1rem] text-forest" aria-hidden="true">Вопрос {{ index + 1 }}</p>
            <h1 class="mt-2 whitespace-pre-line font-sans text-[1.3rem] font-semibold leading-snug md:text-[1.45rem]">{{ q.text }}</h1>
            <div class="mt-6 grid gap-3" role="radiogroup" :aria-label="`Варианты ответа на вопрос ${index + 1}`">
              <label
                v-for="(o, i) in q.options" :key="i"
                class="answer-option flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl border-2 px-4 py-3 transition active:scale-[0.99]"
                :class="answers[q.id] === i ? 'border-forest bg-sage' : 'border-line bg-surface hover:border-sage-deep'"
              >
                <input type="radio" class="sr-only" :name="`q-${q.id}`" :value="i" :checked="answers[q.id] === i" @change="choose(i)">
                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-semibold transition" :class="answers[q.id] === i ? 'bg-forest text-white' : 'bg-paper text-ink-soft'">{{ letters[i] }}</span>
                <span>{{ o }}</span>
              </label>
            </div>
            <p class="mt-4 hidden text-[0.9rem] text-ink-soft md:block">Подсказка: можно выбирать вариант клавишами 1–4.</p>
          </fieldset>
        </Transition>
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" class="btn btn-ghost" :disabled="index === 0" @click="go(-1)"><ArrowLeft class="h-5 w-5" aria-hidden="true" /> Назад</button>
        <button v-if="!isLast" type="button" class="btn btn-primary ml-auto" @click="go(1)">Далее <ArrowRight class="h-5 w-5" aria-hidden="true" /></button>
        <button v-else type="button" class="btn btn-accent ml-auto" :disabled="busy" @click="finish"><Flag class="h-5 w-5" aria-hidden="true" /> {{ showUnanswered ? 'Всё равно завершить' : 'Завершить тест' }}</button>
      </div>
      <p v-if="showUnanswered" role="alert" class="mt-4 rounded-xl bg-ochre-soft px-4 py-3">
        Без ответа: {{ unanswered.length === 1 ? 'вопрос' : 'вопросы' }} {{ unanswered.join(', ') }}. Неотвеченные вопросы засчитываются как неверные. Можно вернуться кнопкой «Назад».
      </p>
      <nav class="mt-8" aria-label="Переход к вопросу">
        <ol class="flex flex-wrap gap-2">
          <li v-for="(x, i) in qs" :key="x.id">
            <button
              type="button" class="h-11 w-11 rounded-full text-[0.95rem] font-semibold transition"
              :class="i === index ? 'bg-forest text-white' : typeof answers[x.id] === 'number' ? 'bg-sage text-forest' : 'bg-surface ring-1 ring-line'"
              :aria-label="`Вопрос ${i + 1}${typeof answers[x.id] === 'number' ? ', отвечен' : ''}`" :aria-current="i === index ? 'step' : undefined"
              @click="dir = i > index ? 1 : -1; index = i; confirmFinish = false"
            >{{ i + 1 }}</button>
          </li>
        </ol>
      </nav>
      <WaitingDots v-if="busy" class="mt-6" label="Проверяем ответы…" />
      <ErrorNote class="mt-4" :message="err" />
    </template>
  </div>
</template>
