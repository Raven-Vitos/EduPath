<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <div class="flex items-center gap-3" role="status" aria-live="polite">
    <span class="flex gap-1.5" aria-hidden="true">
      <span v-for="i in 3" :key="i" class="dot-wait h-2.5 w-2.5 rounded-full bg-forest" :style="{ animationDelay: `${(i - 1) * 0.18}s` }" />
    </span>
    <span>{{ label }}</span>
  </div>
</template>
