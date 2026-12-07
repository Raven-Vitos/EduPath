<script setup lang="ts">
import { CircleAlert } from 'lucide-vue-next'
defineProps<{ message: string | null | undefined }>()
</script>

<template>
  <Transition name="fade">
    <p v-if="message" role="alert" class="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-danger">
      <CircleAlert class="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{{ message }}</span>
    </p>
  </Transition>
</template>
