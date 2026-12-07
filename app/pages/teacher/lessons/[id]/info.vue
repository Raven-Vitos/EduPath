<script setup lang="ts">
const { id, data: lesson, error, refresh } = await useTeacherLesson()
useHead({ title: () => `Основное: ${lesson.value?.title ?? ''} — EduPath` })
const busy = ref(false)
const err = ref<string | null>(null)
async function save(v: { title: string; subject: string }) {
  busy.value = true
  err.value = null
  try {
    await $fetch(`/api/teacher/lessons/${id.value}`, { method: 'PUT', body: v })
    await refresh()
    await navigateTo(`/teacher/lessons/${id.value}/material`)
  } catch (e) {
    err.value = apiError(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="container-page pt-10">
    <ErrorNote :message="error ? apiError(error) : null" />
    <template v-if="lesson">
      <LessonStepper :lesson-id="id" current="info" :title="lesson.title" :status="lesson.status" />
      <LessonInfoForm :title="lesson.title" :subject="lesson.subject" submit-label="Сохранить и далее" :busy="busy" @submit="save">
        <ErrorNote :message="err" />
      </LessonInfoForm>
    </template>
  </div>
</template>
