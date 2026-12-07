<script setup lang="ts">
import { GraduationCap, UserRound, ArrowRight, BookOpen, ClipboardCheck, Route, Sparkles } from 'lucide-vue-next'
useHead({ title: 'EduPath — одна лекция, разные интересы, индивидуальная практика' })
const steps = [
  { icon: BookOpen, title: 'Лекция', text: 'Преподаватель добавляет материал и цели занятия.' },
  { icon: ClipboardCheck, title: 'Тест', text: 'Обучающийся проверяет себя. Результат считает алгоритм, а не ИИ.' },
  { icon: Route, title: 'Уровень', text: 'Меньше 50% — базовый, до 80% — средний, от 80% — продвинутый.' },
  { icon: Sparkles, title: 'Своя практика', text: 'Задание закрывает пробелы и звучит на языке интересов.' },
]
</script>

<template>
  <div>
    <section class="container-page grid items-center gap-10 pb-14 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-16">
      <div>
        <p class="eyebrow rise">Адаптивная практика для учебной группы</p>
        <h1 class="rise rise-1 mt-4 text-[2.6rem] md:text-[3.6rem]">
          Одна лекция.<br>Разные интересы.<br><span class="relative whitespace-nowrap text-forest">Индивидуальная практика<svg class="absolute -bottom-2 left-0 h-3 w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><path class="draw-path" d="M2 9 C 80 2, 200 2, 298 7" stroke="#DBB67D" stroke-width="4" fill="none" stroke-linecap="round" /></svg></span>.
        </h1>
        <p class="rise rise-2 mt-7 max-w-xl text-[1.15rem] text-ink-soft">
          EduPath превращает результат теста по лекции в персональное практическое задание: сложность — по уровню усвоения, акцент — на допущенных ошибках, сюжет — из мира интересов обучающегося.
        </p>
        <div class="rise rise-3 mt-8 flex flex-wrap gap-3">
          <NuxtLink to="/teacher" class="btn btn-primary"><GraduationCap class="h-5 w-5" aria-hidden="true" /> Войти как преподаватель</NuxtLink>
          <NuxtLink to="/student" class="btn btn-ghost"><UserRound class="h-5 w-5" aria-hidden="true" /> Войти как обучающийся</NuxtLink>
        </div>
        <NuxtLink to="/demo" class="rise rise-4 link mt-6 inline-flex items-center gap-1.5">Посмотреть, как одна лекция становится тремя заданиями <ArrowRight class="h-4 w-4" aria-hidden="true" /></NuxtLink>
      </div>
      <div class="rise rise-2">
        <PathIllustration />
      </div>
    </section>

    <section class="border-y border-line/70 bg-surface/60 py-14" aria-labelledby="how">
      <div class="container-page">
        <h2 id="how" class="text-[2rem] md:text-[2.4rem]">Как это работает</h2>
        <ol class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <li v-for="(s, i) in steps" :key="s.title" class="relative">
            <div class="flex items-center gap-3">
              <span class="font-display text-[2.4rem] leading-none text-ochre">{{ i + 1 }}</span>
              <component :is="s.icon" class="h-6 w-6 text-forest" aria-hidden="true" />
            </div>
            <h3 class="mt-3 text-[1.3rem]">{{ s.title }}</h3>
            <p class="mt-1 text-ink-soft">{{ s.text }}</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="container-page py-14">
      <div class="grid gap-8 md:grid-cols-2">
        <blockquote class="font-display text-[1.6rem] leading-snug md:text-[1.9rem]">
          «Интересы меняют контекст задания, но не его образовательную цель».
        </blockquote>
        <div class="space-y-3 text-ink-soft">
          <p>Задание по закону Ома для меломана — про подсветку домашней студии, для любителя игр — про RGB-подсветку компьютера. Формулы и критерии оценки — одни и те же, из целей занятия.</p>
          <p>Преподаватель видит каждое задание, может поправить текст или изменить уровень сложности вручную.</p>
        </div>
      </div>
    </section>
  </div>
</template>
