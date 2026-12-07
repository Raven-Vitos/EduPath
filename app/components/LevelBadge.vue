<script setup lang="ts">
import { LEVEL_INFO, type Level } from '~~/shared/domain'
const props = withDefaults(defineProps<{ level: Level; size?: 'sm' | 'md' }>(), { size: 'md' })
const styles: Record<Level, string> = {
  basic: 'bg-ochre-soft text-ink',
  intermediate: 'bg-sage text-forest',
  advanced: 'bg-forest text-white',
}
const bars: Record<Level, number> = { basic: 1, intermediate: 2, advanced: 3 }
</script>

<template>
  <span class="chip" :class="[styles[props.level], props.size === 'sm' ? 'text-[0.85rem]' : '']">
    <span class="flex items-end gap-0.5" aria-hidden="true">
      <span v-for="i in 3" :key="i" class="w-1 rounded-sm" :style="{ height: `${4 + i * 3}px` }" :class="i <= bars[props.level] ? 'bg-current' : 'bg-current/25'" />
    </span>
    {{ LEVEL_INFO[props.level].label }}
  </span>
</template>
