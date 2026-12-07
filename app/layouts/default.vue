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
      <div class="container-page flex min-h-16 flex-wrap items-center gap-x-6 gap-y-2 py-2">
        <NuxtLink to="/" class="flex items-center gap-2.5 rounded-lg" aria-label="EduPath — на главную">
          <BrandMark class="h-9 w-9" />
          <span class="font-display text-[1.35rem] font-semibold tracking-tight">EduPath</span>
        </NuxtLink>
        <nav aria-label="Основная навигация" class="order-3 -mx-2 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          <NuxtLink
            v-for="n in nav" :key="n.to" :to="n.to"
            class="rounded-full px-3.5 py-2 font-medium whitespace-nowrap transition hover:bg-sage/70"
            :class="isActive(n.to) ? 'bg-sage text-forest' : 'text-ink-soft'"
            :aria-current="isActive(n.to) ? 'page' : undefined"
          >{{ n.label }}</NuxtLink>
        </nav>
        <div class="ml-auto">
          <span
            v-if="ai" class="chip"
            :class="ai.mode === 'ai' ? 'bg-sage text-forest' : 'bg-ochre-soft text-ink'"
            :title="ai.reason"
          >
            <Sparkles v-if="ai.mode === 'ai'" class="h-4 w-4" aria-hidden="true" />
            <FlaskConical v-else class="h-4 w-4" aria-hidden="true" />
            {{ ai.mode === 'ai' ? `ИИ: ${ai.provider === 'openai' ? 'OpenAI' : 'Anthropic'}` : 'Демо-режим без ИИ' }}
          </span>
        </div>
      </div>
    </header>
    <main id="main" class="flex-1">
      <slot />
    </main>
    <footer class="mt-20 border-t border-line/70 py-8 text-[0.95rem] text-ink-soft">
      <div class="container-page flex flex-wrap items-center justify-between gap-3">
        <p>EduPath 0.1 — демонстрационный MVP хакатона. Кабинеты не защищены паролем, данные хранятся локально.</p>
        <p class="font-display italic">Одна лекция. Разные интересы. Индивидуальная практика.</p>
      </div>
    </footer>
  </div>
</template>
