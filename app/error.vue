<script setup lang="ts">
import type { NuxtError } from '#app'
const props = defineProps<{ error: NuxtError }>()
const is404 = computed(() => props.error.statusCode === 404)
</script>

<template>
  <NuxtLayout>
    <div class="container-read py-20 text-center">
      <p class="font-display text-[4rem] text-ochre">{{ error.statusCode }}</p>
      <h1 class="text-[2.2rem]">{{ is404 ? 'Такой страницы нет' : 'Что-то пошло не так' }}</h1>
      <p class="mt-3 text-ink-soft">{{ is404 ? 'Возможно, ссылка устарела.' : 'Попробуйте обновить страницу.' }}</p>
      <button type="button" class="btn btn-primary mt-8" @click="clearError({ redirect: '/' })">На главную</button>
    </div>
  </NuxtLayout>
</template>
