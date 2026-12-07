<script setup lang="ts">
import { ArrowUp, ArrowDown, Trash2 } from 'lucide-vue-next'
import { questionProblems } from '~~/shared/domain'
import type { TeacherQuestion } from '~/composables/teacher'
const q = defineModel<TeacherQuestion>({ required: true })
const props = defineProps<{ index: number; total: number }>()
const emit = defineEmits<{ remove: []; move: [dir: -1 | 1] }>()
const problems = computed(() => questionProblems(q.value))
const uid = computed(() => `q${props.index}`)
const letters = ['А', 'Б', 'В', 'Г']
</script>

<template>
  <fieldset class="card p-5 md:p-6" :aria-labelledby="`${uid}-legend`">
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <legend :id="`${uid}-legend`" class="font-display text-[1.3rem] font-semibold">Вопрос {{ index + 1 }}</legend>
      <span v-if="problems.length" class="chip bg-ochre-soft text-[0.85rem]">Не заполнено: {{ problems.join(', ') }}</span>
      <span class="ml-auto flex gap-1">
        <button type="button" class="btn btn-quiet btn-sm !px-2.5" :disabled="index === 0" :aria-label="`Переместить вопрос ${index + 1} выше`" @click="emit('move', -1)"><ArrowUp class="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" class="btn btn-quiet btn-sm !px-2.5" :disabled="index === total - 1" :aria-label="`Переместить вопрос ${index + 1} ниже`" @click="emit('move', 1)"><ArrowDown class="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" class="btn btn-quiet btn-sm !px-2.5 text-danger" :aria-label="`Удалить вопрос ${index + 1}`" @click="emit('remove')"><Trash2 class="h-4 w-4" aria-hidden="true" /></button>
      </span>
    </div>
    <div class="grid gap-4 md:grid-cols-[1fr_260px]">
      <div>
        <label :for="`${uid}-text`" class="field-label">Формулировка</label>
        <textarea :id="`${uid}-text`" v-model="q.text" rows="3" class="input" />
      </div>
      <div>
        <label :for="`${uid}-topic`" class="field-label">Тема / цель</label>
        <input :id="`${uid}-topic`" v-model="q.topic" class="input" placeholder="Например: Цикл while">
        <p class="field-hint">По темам ошибок строится задание.</p>
      </div>
    </div>
    <div class="mt-4">
      <p :id="`${uid}-opts`" class="field-label">Варианты ответа <span class="font-normal text-ink-soft">— отметьте правильный</span></p>
      <div class="grid gap-3 sm:grid-cols-2" role="radiogroup" :aria-labelledby="`${uid}-opts`">
        <div v-for="(o, i) in q.options" :key="i" class="flex items-center gap-2 rounded-xl border-2 p-1.5 pl-3 transition" :class="q.correctIndex === i ? 'border-forest bg-sage/60' : 'border-line'">
          <input :id="`${uid}-c${i}`" v-model="q.correctIndex" type="radio" :name="`${uid}-correct`" :value="i" class="h-5 w-5 accent-[#316B55]" :aria-label="`Вариант ${letters[i]} — правильный`">
          <label :for="`${uid}-o${i}`" class="w-5 font-semibold text-ink-soft">{{ letters[i] }}</label>
          <input :id="`${uid}-o${i}`" v-model="q.options[i]" class="input !border-0 !bg-transparent !px-2 !py-2">
        </div>
      </div>
    </div>
    <div class="mt-4">
      <label :for="`${uid}-exp`" class="field-label">Объяснение правильного ответа</label>
      <textarea :id="`${uid}-exp`" v-model="q.explanation" rows="2" class="input" />
    </div>
  </fieldset>
</template>
