<script setup lang="ts">
const props = defineProps<{ value: number; max: number; label: string }>()
const pct = computed(() => (props.max ? Math.round((props.value / props.max) * 100) : 0))
</script>

<template>
  <div>
    <div class="mb-2 flex justify-between text-[0.95rem] text-ink-soft">
      <span>{{ label }}</span><span aria-hidden="true">{{ pct }}%</span>
    </div>
    <div class="h-2.5 overflow-hidden rounded-full bg-sage" role="progressbar" :aria-valuenow="value" aria-valuemin="0" :aria-valuemax="max" :aria-label="label">
      <div class="h-full rounded-full bg-forest transition-[width] duration-500 ease-out" :style="{ width: pct + '%' }" />
    </div>
  </div>
</template>
