<script setup lang="ts">
import { Music, Trophy, Gamepad2, Clapperboard, Plane, Palette, Cpu, Check } from 'lucide-vue-next'
import { INTERESTS, type InterestId, type InterestSelection } from '~~/shared/domain'
const model = defineModel<InterestSelection>({ required: true })
const icons: Record<InterestId, any> = { music: Music, sport: Trophy, games: Gamepad2, cinema: Clapperboard, travel: Plane, art: Palette, tech: Cpu }
const none = computed(() => model.value.ids.length === 0 && !model.value.custom.trim())
function toggle(id: InterestId) {
  const ids = model.value.ids.includes(id) ? model.value.ids.filter((x) => x !== id) : [...model.value.ids, id].slice(-3)
  model.value = { ...model.value, ids }
}
function clear() {
  model.value = { ids: [], custom: '' }
}
</script>

<template>
  <fieldset>
    <legend class="sr-only">Интересы</legend>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      <button
        v-for="it in INTERESTS" :key="it.id" type="button"
        class="group relative flex min-h-24 flex-col items-start justify-between gap-3 rounded-2xl border-2 p-4 text-left font-semibold transition active:scale-[0.98]"
        :class="model.ids.includes(it.id) ? 'border-forest bg-sage' : 'border-line bg-surface hover:border-sage-deep'"
        :aria-pressed="model.ids.includes(it.id)"
        @click="toggle(it.id)"
      >
        <component :is="icons[it.id]" class="h-6 w-6 text-forest" aria-hidden="true" />
        {{ it.label }}
        <Check v-if="model.ids.includes(it.id)" class="absolute right-3 top-3 h-5 w-5 text-forest" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="flex min-h-24 flex-col items-start justify-between gap-3 rounded-2xl border-2 p-4 text-left font-semibold transition active:scale-[0.98]"
        :class="none ? 'border-forest bg-sage' : 'border-line bg-surface hover:border-sage-deep'"
        :aria-pressed="none"
        @click="clear"
      >
        <span class="text-2xl leading-none text-forest" aria-hidden="true">∅</span>
        Без персонализации
      </button>
    </div>
    <div class="mt-5 max-w-md">
      <label for="custom-interest" class="field-label">Собственный вариант</label>
      <input
        id="custom-interest" class="input" maxlength="60" placeholder="Например: шахматы, кулинария, астрономия"
        :value="model.custom" @input="model = { ...model, custom: ($event.target as HTMLInputElement).value }"
      >
      <p class="field-hint">Можно выбрать до трёх интересов. Они меняют сюжет задания, но не его учебную цель.</p>
    </div>
  </fieldset>
</template>
