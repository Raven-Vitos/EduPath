<script setup lang="ts">
import { Clock, Lightbulb, ListChecks, Target, Footprints, Puzzle, Wand2 } from 'lucide-vue-next'
import type { AssignmentContent, AssignmentSource, Level } from '~~/shared/domain'
defineProps<{
  content: AssignmentContent
  level: Level
  source: AssignmentSource
  model?: string | null
  notice?: string
  edited?: boolean
}>()
</script>

<template>
  <article class="card rise overflow-hidden">
    <header class="relative border-b border-line bg-sage/50 px-6 py-6 md:px-9 md:py-8">
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <LevelBadge :level="level" />
        <SourceBadge :source="source" :model="model" :edited="edited" />
        <span class="chip bg-surface text-ink-soft"><Clock class="h-4 w-4" aria-hidden="true" /> ≈ {{ content.estimatedMinutes }} мин</span>
      </div>
      <h2 class="text-[1.9rem] md:text-[2.3rem]">{{ content.title }}</h2>
      <p class="mt-4 flex gap-3 rounded-xl bg-surface/80 px-4 py-3 text-ink-soft">
        <Wand2 class="mt-1 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
        <span><strong class="text-ink">Почему такое задание.</strong> {{ content.personalization }}</span>
      </p>
    </header>

    <div class="space-y-8 px-6 py-7 md:px-9 md:py-9">
      <section class="rise rise-1">
        <h3 class="eyebrow mb-2">Ситуация</h3>
        <p class="font-display text-[1.2rem] font-medium leading-relaxed italic [font-synthesis:none]">{{ content.context }}</p>
      </section>

      <section class="rise rise-2">
        <h3 class="eyebrow mb-2">Задание</h3>
        <p class="text-[1.1rem]">{{ content.task }}</p>
      </section>

      <section v-if="content.steps.length" class="rise rise-2">
        <h3 class="mb-3 flex items-center gap-2 text-[1.3rem]"><Footprints class="h-5 w-5 text-forest" aria-hidden="true" /> Шаг за шагом</h3>
        <ol class="space-y-3">
          <li v-for="(s, i) in content.steps" :key="i" class="flex gap-4">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest font-semibold text-white">{{ i + 1 }}</span>
            <span class="pt-0.5">{{ s }}</span>
          </li>
        </ol>
      </section>

      <section v-if="content.extraConditions.length" class="rise rise-3 rounded-2xl border-2 border-dashed border-ochre px-5 py-4">
        <h3 class="mb-2 flex items-center gap-2 text-[1.3rem]"><Puzzle class="h-5 w-5 text-forest" aria-hidden="true" /> Дополнительные условия</h3>
        <ul class="list-disc space-y-1.5 pl-6"><li v-for="(c, i) in content.extraConditions" :key="i">{{ c }}</li></ul>
      </section>

      <div class="grid gap-6 md:grid-cols-2">
        <section class="rise rise-3">
          <h3 class="mb-3 flex items-center gap-2 text-[1.3rem]"><Target class="h-5 w-5 text-forest" aria-hidden="true" /> Что нужно сдать</h3>
          <ul class="space-y-2"><li v-for="(r, i) in content.requirements" :key="i" class="flex gap-3"><span class="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />{{ r }}</li></ul>
        </section>
        <section class="rise rise-3">
          <h3 class="mb-3 flex items-center gap-2 text-[1.3rem]"><ListChecks class="h-5 w-5 text-forest" aria-hidden="true" /> Критерии выполнения</h3>
          <ul class="space-y-2"><li v-for="(c, i) in content.criteria" :key="i" class="flex gap-3"><span class="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-forest" aria-hidden="true" />{{ c }}</li></ul>
        </section>
      </div>

      <section v-if="content.hints.length" class="rise rise-4">
        <h3 class="mb-3 flex items-center gap-2 text-[1.3rem]"><Lightbulb class="h-5 w-5 text-forest" aria-hidden="true" /> Подсказки</h3>
        <div class="space-y-2">
          <details v-for="(h, i) in content.hints" :key="i" class="group rounded-xl border border-line bg-paper/60 px-4 py-3">
            <summary class="cursor-pointer font-semibold text-forest marker:text-ochre">Подсказка {{ i + 1 }}</summary>
            <p class="mt-2">{{ h }}</p>
          </details>
        </div>
      </section>

      <p v-if="notice" class="border-t border-line pt-5 text-[0.95rem] text-ink-soft">{{ notice }}</p>
    </div>
  </article>
</template>
