<script setup lang="ts">
import { UserPlus, ArrowRight } from 'lucide-vue-next'
import { interestLabels } from '~~/shared/domain'
import type { StudentProfile } from '~/composables/student'
useHead({ title: 'Вход для обучающегося — EduPath' })
const { data: students, error } = await useFetch<StudentProfile[]>('/api/students')
const nickname = ref('')
const busy = ref(false)
const err = ref<string | null>(null)
const demo = computed(() => students.value?.filter((s) => s.isDemo) ?? [])
const own = computed(() => students.value?.filter((s) => !s.isDemo) ?? [])

async function create() {
  busy.value = true
  err.value = null
  try {
    const s = await $fetch<StudentProfile>('/api/students', { method: 'POST', body: { nickname: nickname.value } })
    await navigateTo(`/student/${s.id}`)
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="container-page pt-10">
    <p class="eyebrow">Кабинет обучающегося</p>
    <h1 class="mt-2 text-[2.3rem] md:text-[2.8rem]">Кто сегодня учится?</h1>
    <p class="mt-2 max-w-xl text-ink-soft">Выберите демонстрационный профиль или создайте свой с псевдонимом. Настоящее имя не нужно.</p>
    <ErrorNote class="mt-6" :message="error ? apiError(error) : null" />

    <div class="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
      <section aria-labelledby="demo-profiles">
        <h2 id="demo-profiles" class="mb-4 text-[1.5rem]">Демонстрационные профили</h2>
        <ul class="grid gap-4 sm:grid-cols-3">
          <li v-for="(s, i) in demo" :key="s.id" class="rise" :class="`rise-${i + 1}`">
            <NuxtLink :to="`/student/${s.id}`" class="card flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-forest">
              <span class="flex h-12 w-12 items-center justify-center rounded-full bg-sage font-display text-[1.4rem] text-forest" aria-hidden="true">{{ s.nickname[0] }}</span>
              <span class="mt-3 font-display text-[1.3rem] font-semibold">{{ s.nickname }}</span>
              <span class="text-[0.92rem] text-ink-soft">{{ s.bio }}</span>
              <span class="mt-3 flex flex-wrap gap-1.5"><span v-for="l in interestLabels(s.interests)" :key="l" class="chip bg-sage text-[0.85rem] text-forest">{{ l }}</span></span>
            </NuxtLink>
          </li>
        </ul>
        <template v-if="own.length">
          <h2 class="mb-4 mt-10 text-[1.5rem]">Созданные профили</h2>
          <ul class="flex flex-wrap gap-3">
            <li v-for="s in own" :key="s.id"><NuxtLink :to="`/student/${s.id}`" class="btn btn-ghost">{{ s.nickname }} <ArrowRight class="h-4 w-4" aria-hidden="true" /></NuxtLink></li>
          </ul>
        </template>
      </section>
      <section aria-labelledby="new-profile">
        <form class="card space-y-4 p-6" @submit.prevent="create">
          <h2 id="new-profile" class="text-[1.5rem]">Новый профиль</h2>
          <div>
            <label for="nickname" class="field-label">Псевдоним</label>
            <input id="nickname" v-model="nickname" class="input" required minlength="2" maxlength="30" autocomplete="off" placeholder="Например: Звездочёт" aria-describedby="nick-hint">
            <p id="nick-hint" class="field-hint">От 2 до 30 символов. Не используйте реальное имя.</p>
          </div>
          <ErrorNote :message="err" />
          <button class="btn btn-primary w-full" :disabled="busy || nickname.trim().length < 2"><UserPlus class="h-5 w-5" aria-hidden="true" /> Создать и войти</button>
        </form>
      </section>
    </div>
  </div>
</template>
