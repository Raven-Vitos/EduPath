export interface JsonRequest {
  system: string
  user: string
  schemaName: string
  /** JSON Schema: все поля required, additionalProperties: false. */
  schema: Record<string, unknown>
  maxTokens: number
}

/** Общий интерфейс провайдера: получить JSON по схеме. Проверку содержимого делает вызывающий код. */
export interface AiProvider {
  id: 'openai' | 'anthropic'
  model: string
  generateJson(req: JsonRequest): Promise<unknown>
}

export function parseJsonText(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  return JSON.parse(cleaned)
}
