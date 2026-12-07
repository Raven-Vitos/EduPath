<script setup lang="ts">
import { PenLine, RefreshCw, Save, X } from 'lucide-vue-next'
import { LEVELS, LEVEL_INFO, interestLabels, type AssignmentContent, type AssignmentSource, type InterestSelection, type Level } from '~~/shared/domain'

interface Assignment { id: number; attemptId: number; level: Level; source: AssignmentSource; model: string | null; notice: string; content: AssignmentContent; editedByTeacher: boolean }
interface Attempt { id: number; lessonId: number; lessonTitle: string; studentNickname: string; correct: number; total: number; percent: number; level: Level; weakTopics: string[]; interests: InterestSelection }

const route = useRoute()
const id = computed(() => Number(route.params.id))
const { data, error, refresh } = await useFetch<{ assignment: Assignment; attempt: Attempt }>(() => `/api/teacher/assignments/${id.value}`)
useHead({ title: () => `Задание: ${data.value?.attempt.studentNickname ?? ''} — EduPath` })

const editing = ref(false)
const busy = ref<'save' | 'regen' | null>(null)
const err = ref<string | null>(null)
const info = ref<string | null>(null)

const listFields = [
  { key: 'steps', label: 'Пошаговые инструкции' },
  { key: 'requirements', label: 'Требования к результату' },
  { key: 'criteria', label: 'Критерии выполнения' },
  { key: 'hints', label: 'Подсказки' },
  { key: 'extraConditions', label: 'Дополнительные условия' },
] as const
type ListKey = (typeof listFields)[number]['key']

const form = reactive({
  title: '', personalization: '', context: '', task: '', estimatedMinutes: 30, level: 'basic' as Level,
  lists: {} as Record<ListKey, string>,
})
function startEdit() {
  const a = data.value!.assignment
  Object.assign(form, {
    title: a.content.title, personalization: a.content.personalization, context: a.content.context, task: a.content.task,
    estimatedMinutes: a.content.estimatedMinutes, level: a.level,
    lists: Object.fromEntries(listFields.map((f) => [f.key, a.content[f.key].join('\n')])),
  })
  err.value = info.value = null
  editing.value = true
}
const toList = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)

async function save() {
  busy.value = 'save'
  err.value = null
  try {
    const content: AssignmentContent = {
      title: form.title, personalization: form.personalization, context: form.context, task: form.task,
      estimatedMinutes: Number(form.estimatedMinutes),
      steps: toList(form.lists.steps), requirements: toList(form.lists.requirements), criteria: toList(form.lists.criteria),
      hints: toList(form.lists.hints), extraConditions: toList(form.lists.extraConditions),
    }
    await $fetch(`/api/teacher/assignments/${id.value}`, { method: 'PUT', body: { content, level: form.level } })
    await refresh()
    editing.value = false
    info.value = 'Изменения сохранены. Обучающийся увидит обновлённое задание.'
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = null
  }
}

const regenLevel = ref<Level>(data.value?.assignment.level ?? 'basic')
async function regenerate() {
  busy.value = 'regen'
  err.value = info.value = null
  try {
    await $fetch(`/api/teacher/assignments/${id.value}/regenerate`, { method: 'POST', body: { level: regenLevel.value } })
    await refresh()
    info.value = `Задание пересоздано для уровня «${LEVEL_INFO[regenLevel.value].short}».`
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
    <template v-if="data">
      <NuxtLink :to="`/teacher/lessons/${data.attempt.lessonId}/results`" class="link text-[0.95rem]">← Результаты занятия</NuxtLink>
      <div class="mt-4 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          <p class="eyebrow">{{ data.attempt.lessonTitle }}</p>
          <h1 class="mb-6 mt-2 text-[2.1rem]">Задание для «{{ data.attempt.studentNickname }}»</h1>
          <form v-if="editing" class="card space-y-5 p-6 md:p-8" @submit.prevent="save">
            <div>
              <label for="f-title" class="field-label">Название</label>
              <input id="f-title" v-model="form.title" class="input" required maxlength="160">
            </div>
            <div class="grid gap-5 sm:grid-cols-2">
              <div>
                <label for="f-level" class="field-label">Уровень сложности</label>
                <select id="f-level" v-model="form.level" class="input"><option v-for="l in LEVELS" :key="l" :value="l">{{ LEVEL_INFO[l].label }}</option></select>
                <p class="field-hint">Алгоритм назначил: {{ LEVEL_INFO[data.attempt.level].short.toLowerCase() }}.</p>
              </div>
              <div>
                <label for="f-min" class="field-label">Время, минут</label>
                <input id="f-min" v-model.number="form.estimatedMinutes" type="number" min="5" max="240" class="input">
              </div>
            </div>
            <div v-for="f in (['personalization', 'context', 'task'] as const)" :key="f">
              <label :for="`f-${f}`" class="field-label">{{ { personalization: 'Объяснение персонализации', context: 'Практический контекст', task: 'Условие задания' }[f] }}</label>
              <textarea :id="`f-${f}`" v-model="form[f]" rows="3" class="input" required />
            </div>
            <div v-for="f in listFields" :key="f.key">
              <label :for="`f-${f.key}`" class="field-label">{{ f.label }}</label>
              <textarea :id="`f-${f.key}`" v-model="form.lists[f.key]" rows="4" class="input" :aria-describedby="`h-${f.key}`" />
              <p :id="`h-${f.key}`" class="field-hint">Каждый пункт — с новой строки.</p>
            </div>
            <ErrorNote :message="err" />
            <div class="flex flex-wrap gap-3">
              <button class="btn btn-primary" :disabled="!!busy"><Save class="h-5 w-5" aria-hidden="true" /> Сохранить изменения</button>
              <button type="button" class="btn btn-ghost" @click="editing = false"><X class="h-5 w-5" aria-hidden="true" /> Отмена</button>
            </div>
          </form>
          <AssignmentView
            v-else :content="data.assignment.content" :level="data.assignment.level" :source="data.assignment.source"
            :model="data.assignment.model" :notice="data.assignment.notice" :edited="data.assignment.editedByTeacher"
          />
        </div>

        <aside class="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section class="card p-6">
            <h2 class="text-[1.3rem]">Основание</h2>
            <dl class="mt-3 space-y-2 text-[0.98rem]">
              <div><dt class="inline text-ink-soft">Результат: </dt><dd class="inline font-semibold">{{ data.attempt.correct }}/{{ data.attempt.total }} · {{ formatPercent(data.attempt.percent) }}</dd></div>
              <div><dt class="inline text-ink-soft">Уровень по алгоритму: </dt><dd class="inline font-semibold">{{ LEVEL_INFO[data.attempt.level].short }}</dd></div>
              <div><dt class="text-ink-soft">Темы для закрепления:</dt><dd>{{ data.attempt.weakTopics.join(', ') || 'нет' }}</dd></div>
              <div><dt class="text-ink-soft">Интересы:</dt><dd>{{ interestLabels(data.attempt.interests).join(', ') || 'без персонализации' }}</dd></div>
            </dl>
          </section>
          <section v-if="!editing" class="card space-y-4 p-6">
            <h2 class="text-[1.3rem]">Корректировка</h2>
            <button type="button" class="btn btn-primary w-full" @click="startEdit"><PenLine class="h-5 w-5" aria-hidden="true" /> Редактировать текст и уровень</button>
            <div class="border-t border-line pt-4">
              <label for="regen-level" class="field-label">Пересоздать задание для уровня</label>
              <select id="regen-level" v-model="regenLevel" class="input"><option v-for="l in LEVELS" :key="l" :value="l">{{ LEVEL_INFO[l].label }}</option></select>
              <button type="button" class="btn btn-ghost mt-3 w-full" :disabled="!!busy" @click="regenerate"><RefreshCw class="h-5 w-5" :class="busy === 'regen' ? 'animate-spin' : ''" aria-hidden="true" /> Пересоздать</button>
              <p class="field-hint">С ключом API задание составит ИИ, без ключа — подставится демо-пример. Текущий текст будет заменён.</p>
            </div>
            <WaitingDots v-if="busy === 'regen'" label="Готовим новое задание…" />
            <ErrorNote :message="err" />
            <p v-if="info" role="status" class="text-forest">{{ info }}</p>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>
