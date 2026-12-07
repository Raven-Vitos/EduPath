<script setup lang="ts">
import { Sparkles, FlaskConical } from 'lucide-vue-next'
const route = useRoute()
const { data: ai } = useAiStatus()
const nav = [
  { to: '/demo', label: 'Демонстрация' },
  { to: '/teacher', label: 'Преподаватель' },
  { to: '/student', label: 'Обучающийся' },
]
const isActive = (to: string) => route.path === to || route.path.startsWith(to + '/')
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">Перейти к содержанию</a>
    <header class="border-b border-line/70 bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75 sticky top-0 z-30">
      <div class="container-page grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2 md:flex md:flex-wrap lg:gap-x-6">
        <NuxtLink to="/" class="flex items-center gap-2.5 rounded-lg" aria-label="EduPath — на главную">
          <BrandMark class="h-9 w-9 shrink-0" />
          <span class="font-display text-[1.35rem] font-semibold tracking-tight">EduPath</span>
        </NuxtLink>
        <nav aria-label="Основная навигация" class="order-3 col-span-2 grid w-full grid-cols-3 items-center gap-1 md:order-none md:flex md:w-auto">
          <NuxtLink
            v-for="n in nav" :key="n.to" :to="n.to"
            class="inline-flex min-h-11 items-center justify-center rounded-full px-1 text-[0.72rem] font-medium whitespace-nowrap transition hover:bg-sage/70 md:px-1.5 md:text-[0.79rem] lg:px-3.5 lg:text-base"
            :class="isActive(n.to) ? 'bg-sage text-forest' : 'text-ink-soft'"
            :aria-current="isActive(n.to) ? 'page' : undefined"
          >{{ n.label }}</NuxtLink>
        </nav>
        <div class="ml-auto shrink-0 md:max-lg:ml-0">
          <span
            v-if="ai" class="chip text-[0.8rem] lg:text-[0.9rem]"
            :class="ai.mode === 'ai' ? 'bg-sage text-forest' : 'bg-ochre-soft text-ink'"
            :title="ai.reason"
          >
            <Sparkles v-if="ai.mode === 'ai'" class="h-4 w-4" aria-hidden="true" />
            <FlaskConical v-else class="h-4 w-4" aria-hidden="true" />
            <template v-if="ai.mode === 'ai'">ИИ: {{ ai.provider === 'openai' ? 'OpenAI' : 'Anthropic' }}</template>
            <template v-else>Демо<span class="md:max-lg:sr-only">-режим без ИИ</span></template>
          </span>
        </div>
      </div>
    </header>
    <main id="main" class="flex-1">
      <slot />
    </main>
    <footer class="mt-20 border-t border-line/70 py-8 text-[0.95rem] text-ink-soft">
      <div class="container-page flex flex-wrap items-center justify-between gap-3">
        <p>EduPath 0.1.1 — демонстрационный MVP хакатона. Кабинеты не защищены паролем, данные хранятся локально.</p>
        <p class="font-display italic">Одна лекция. Разные интересы. Индивидуальная практика.</p>
      </div>
    </footer>
  </div>
</template>
