<script setup lang="ts">
useHead({ title: 'Новое занятие — EduPath' })
const busy = ref(false)
const err = ref<string | null>(null)
async function create(v: { title: string; subject: string }) {
  busy.value = true
  err.value = null
  try {
    const { id } = await $fetch<{ id: number }>('/api/teacher/lessons', { method: 'POST', body: v })
    await navigateTo(`/teacher/lessons/${id}/material`)
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="container-page pt-10">
    <NuxtLink to="/teacher" class="link text-[0.95rem]">← Все занятия</NuxtLink>
    <p class="eyebrow mt-4">Шаг 1 из 4 · Основная информация</p>
    <h1 class="mb-8 mt-2 text-[2.3rem]">Новое занятие</h1>
    <LessonInfoForm submit-label="Создать и перейти к материалу" :busy="busy" @submit="create">
      <ErrorNote :message="err" />
    </LessonInfoForm>
  </div>
</template>
