import { createAnthropicProvider } from './anthropic'
import { createOpenAiProvider } from './openai'
import type { AiProvider } from './provider'

export const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini'
export const DEFAULT_ANTHROPIC_MODEL = 'claude-opus-5-5'

type Env = Record<string, string | undefined>

export interface AiStatus {
  mode: 'ai' | 'demo'
  provider: 'openai' | 'anthropic' | null
  model: string | null
  requested: string
  reason: string
  available: { openai: boolean; anthropic: boolean }
}

/** Определяет провайдера по переменным окружения. Ключи не попадают в результат. */
export function resolveAi(env: Env = process.env): { status: AiStatus; provider: AiProvider | null } {
  const openaiKey = env.API_KEY_OPENAI_AI_AND_ROBOT_EDU?.trim()
  const anthropicKey = env.API_KEY_CLAUDE_AI_AND_ROBOT_EDU?.trim()
  const requested = (env.AI_PROVIDER || 'auto').trim().toLowerCase()
  const timeout = Math.min(Math.max(Number(env.AI_TIMEOUT_MS) || 60000, 5000), 180000)
  const available = { openai: !!openaiKey, anthropic: !!anthropicKey }
  const demo = (reason: string) => ({
    status: { mode: 'demo' as const, provider: null, model: null, requested, reason, available },
    provider: null,
  })

  let choice: 'openai' | 'anthropic' | null = null
  if (requested === 'demo') return demo('Демонстрационный режим включён в настройках (AI_PROVIDER=demo).')
  if (requested === 'openai' || requested === 'anthropic') choice = requested
  else choice = anthropicKey ? 'anthropic' : openaiKey ? 'openai' : null

  if (!choice) return demo('Ключи API не заданы — работает демонстрационный режим.')
  if (choice === 'openai' && !openaiKey) return demo('Выбран OpenAI, но ключ API_KEY_OPENAI_AI_AND_ROBOT_EDU не задан.')
  if (choice === 'anthropic' && !anthropicKey) return demo('Выбран Anthropic, но ключ API_KEY_CLAUDE_AI_AND_ROBOT_EDU не задан.')

  const model = choice === 'openai'
    ? env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL
    : env.ANTHROPIC_MODEL?.trim() || DEFAULT_ANTHROPIC_MODEL
  const provider = choice === 'openai'
    ? createOpenAiProvider(openaiKey!, model, timeout)
    : createAnthropicProvider(anthropicKey!, model, timeout)
  return {
    status: { mode: 'ai', provider: choice, model, requested, reason: `Подключён ${choice === 'openai' ? 'OpenAI' : 'Anthropic'}`, available },
    provider,
  }
}
