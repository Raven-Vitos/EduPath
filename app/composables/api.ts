/** Достаёт понятное сообщение из ошибки $fetch. */
export function apiError(e: any): string {
  return e?.data?.data?.message || e?.data?.message || e?.statusMessage || 'Не удалось связаться с сервером. Проверьте, что приложение запущено.'
}

export interface AiStatus {
  mode: 'ai' | 'demo'
  provider: 'openai' | 'anthropic' | null
  model: string | null
  reason: string
}

export function useAiStatus() {
  return useFetch<AiStatus>('/api/ai-status', { key: 'ai-status' })
}

export function formatPercent(p: number) {
  return `${Math.round(p)}%`
}

export function formatDate(s: string) {
  const d = new Date(s.replace(' ', 'T') + 'Z')
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
}
