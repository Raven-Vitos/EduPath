<script setup lang="ts">
import { Check, ChartColumn } from 'lucide-vue-next'
const props = defineProps<{ lessonId: number; current: 'info' | 'material' | 'test' | 'publish' | 'results'; title?: string; status?: string }>()
const steps = [
  { key: 'info', label: 'Основное' },
  { key: 'material', label: 'Материал' },
  { key: 'test', label: 'Тест' },
  { key: 'publish', label: 'Просмотр и публикация' },
] as const
const idx = computed(() => steps.findIndex((s) => s.key === props.current))
</script>

<template>
  <div class="mb-8">
    <NuxtLink to="/teacher" class="link text-[0.95rem]">← Все занятия</NuxtLink>
    <div class="mt-3 flex flex-wrap items-center gap-3">
      <h1 class="text-[2rem] md:text-[2.4rem]">{{ title || 'Занятие' }}</h1>
      <span v-if="status" class="chip" :class="status === 'published' ? 'bg-forest text-white' : 'bg-ochre-soft'">{{ status === 'published' ? 'Опубликовано' : 'Черновик' }}</span>
    </div>
    <nav aria-label="Этапы подготовки занятия" class="mt-5">
      <ol class="flex flex-wrap gap-2">
        <li v-for="(s, i) in steps" :key="s.key">
          <NuxtLink
            :to="`/teacher/lessons/${lessonId}/${s.key}`"
            class="flex items-center gap-2 rounded-full border-2 py-1.5 pl-1.5 pr-4 font-medium transition"
            :class="s.key === current ? 'border-forest bg-forest text-white' : 'border-line bg-surface hover:border-sage-deep'"
            :aria-current="s.key === current ? 'step' : undefined"
          >
            <span class="flex h-7 w-7 items-center justify-center rounded-full text-[0.9rem] font-semibold" :class="s.key === current ? 'bg-white/20' : i < idx ? 'bg-sage text-forest' : 'bg-paper'">
              <Check v-if="i < idx" class="h-4 w-4" aria-hidden="true" /><template v-else>{{ i + 1 }}</template>
            </span>
            {{ s.label }}
          </NuxtLink>
        </li>
        <li class="sm:ml-auto">
          <NuxtLink
            :to="`/teacher/lessons/${lessonId}/results`"
            class="flex items-center gap-2 rounded-full border-2 px-4 py-1.5 font-medium transition"
            :class="current === 'results' ? 'border-forest bg-forest text-white' : 'border-line bg-surface hover:border-sage-deep'"
            :aria-current="current === 'results' ? 'page' : undefined"
          ><ChartColumn class="h-4 w-4" aria-hidden="true" /> Результаты</NuxtLink>
        </li>
      </ol>
    </nav>
  </div>
</template>
