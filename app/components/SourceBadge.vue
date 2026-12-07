<script setup lang="ts">
import { Sparkles, FlaskConical, PenLine } from 'lucide-vue-next'
import type { AssignmentSource } from '~~/shared/domain'
defineProps<{ source: AssignmentSource; edited?: boolean; model?: string | null }>()
</script>

<template>
  <span class="inline-flex flex-wrap gap-2">
    <span v-if="source === 'demo'" class="chip border border-ochre bg-ochre-soft text-ink">
      <FlaskConical class="h-4 w-4" aria-hidden="true" /> Демо-пример, без ИИ
    </span>
    <span v-else class="chip bg-sage text-forest">
      <Sparkles class="h-4 w-4" aria-hidden="true" /> ИИ: {{ source === 'openai' ? 'OpenAI' : 'Anthropic' }}<template v-if="model"> · {{ model }}</template>
    </span>
    <span v-if="edited" class="chip border border-forest/30 bg-surface text-forest">
      <PenLine class="h-4 w-4" aria-hidden="true" /> Проверено и изменено преподавателем
    </span>
  </span>
</template>
