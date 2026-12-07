<script setup lang="ts">
const props = defineProps<{ title?: string; subject?: string; busy?: boolean; submitLabel: string }>()
const emit = defineEmits<{ submit: [{ title: string; subject: string }] }>()
const title = ref(props.title ?? '')
const subject = ref(props.subject ?? '')
const suggestions = ['Информатика', 'Математика', 'Физика', 'Химия', 'Биология', 'История', 'Литература', 'Английский язык']
</script>

<template>
  <form class="card max-w-2xl space-y-6 p-6 md:p-8" @submit.prevent="emit('submit', { title, subject })">
    <div>
      <label for="lesson-title" class="field-label">Название занятия</label>
      <input id="lesson-title" v-model="title" class="input" required maxlength="200" placeholder="Например: Закон Ома для участка цепи">
    </div>
    <div>
      <label for="lesson-subject" class="field-label">Учебная дисциплина</label>
      <input id="lesson-subject" v-model="subject" class="input" required maxlength="100" list="subjects" placeholder="Например: Физика">
      <datalist id="subjects"><option v-for="s in suggestions" :key="s" :value="s" /></datalist>
    </div>
    <slot />
    <button class="btn btn-primary" :disabled="busy || !title.trim() || !subject.trim()">{{ submitLabel }}</button>
  </form>
</template>
