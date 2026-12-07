<script setup lang="ts">
// Безопасный рендер текста лекции: только текстовые узлы, без v-html.
// Поддерживает: «## Заголовок», списки «- пункт», блоки кода ``` и абзацы.
const props = defineProps<{ text: string }>()

type Block = { type: 'h' | 'p' | 'code'; text: string } | { type: 'ul'; items: string[] }

const blocks = computed<Block[]>(() => {
  const out: Block[] = []
  const lines = props.text.replace(/\r/g, '').split('\n')
  let para: string[] = []
  let list: string[] = []
  const flush = () => {
    if (para.length) out.push({ type: 'p', text: para.join(' ') })
    if (list.length) out.push({ type: 'ul', items: list })
    para = []
    list = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (line.trim().startsWith('```')) {
      flush()
      const code: string[] = []
      while (++i < lines.length && !lines[i]!.trim().startsWith('```')) code.push(lines[i]!)
      out.push({ type: 'code', text: code.join('\n') })
    } else if (/^#{1,3}\s/.test(line)) {
      flush()
      out.push({ type: 'h', text: line.replace(/^#+\s*/, '') })
    } else if (/^\s*[-•]\s+/.test(line)) {
      if (para.length) { out.push({ type: 'p', text: para.join(' ') }); para = [] }
      list.push(line.replace(/^\s*[-•]\s+/, ''))
    } else if (!line.trim()) {
      flush()
    } else {
      if (list.length) { out.push({ type: 'ul', items: list }); list = [] }
      para.push(line.trim())
    }
  }
  flush()
  return out
})
</script>

<template>
  <div class="lecture space-y-5 text-[1.05rem] leading-[1.75]">
    <template v-for="(b, i) in blocks" :key="i">
      <h2 v-if="b.type === 'h'" class="pt-4 text-[1.6rem] text-ink">{{ b.text }}</h2>
      <p v-else-if="b.type === 'p'">{{ b.text }}</p>
      <pre v-else-if="b.type === 'code'" class="overflow-x-auto rounded-xl border border-line bg-[#fbfaf5] px-5 py-4 font-mono text-[0.92rem] leading-relaxed text-ink"><code>{{ b.text }}</code></pre>
      <ul v-else-if="b.type === 'ul'" class="space-y-2 pl-1">
        <li v-for="(it, j) in b.items" :key="j" class="flex gap-3"><span class="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-ochre" aria-hidden="true" />{{ it }}</li>
      </ul>
    </template>
  </div>
</template>
