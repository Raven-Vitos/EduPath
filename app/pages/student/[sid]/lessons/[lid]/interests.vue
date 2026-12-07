<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next'
import type { InterestSelection } from '~~/shared/domain'
const route = useRoute()
const lid = computed(() => Number(route.params.lid))
const { sid, data } = await useStudentProfile()
useHead({ title: 'Интересы — EduPath' })
const sel = ref<InterestSelection>(data.value ? { ...data.value.student.interests, ids: [...data.value.student.interests.ids] } : { ids: [], custom: '' })
const busy = ref(false)
const err = ref<string | null>(null)
async function next() {
  busy.value = true
  err.value = null
  try {
    await $fetch(`/api/students/${sid.value}/interests`, { method: 'PUT', body: sel.value })
    await navigateTo(`/student/${sid.value}/lessons/${lid.value}/test`)
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="container-page pt-10">
    <NuxtLink :to="`/student/${sid}/lessons/${lid}`" class="link text-[0.95rem]">← К лекции</NuxtLink>
    <p class="eyebrow mt-5">Шаг 2 из 3 — интересы (по желанию)</p>
    <h1 class="mt-2 text-[2.3rem] md:text-[2.8rem]">Что тебе интересно?</h1>
    <p class="mb-8 mt-2 max-w-2xl text-ink-soft">Мы построим практическое задание вокруг твоих увлечений. Выбор необязателен — можно продолжить без персонализации.</p>
    <InterestPicker v-model="sel" />
    <ErrorNote class="mt-6" :message="err" />
    <div class="mt-8 flex flex-wrap gap-3">
      <button type="button" class="btn btn-primary" :disabled="busy" @click="next">Начать тест <ArrowRight class="h-5 w-5" aria-hidden="true" /></button>
    </div>
  </div>
</template>
