import Anthropic from '@anthropic-ai/sdk'
import { AiError, classifyAiError } from './errors'
import { parseJsonText, type AiProvider, type JsonRequest } from './provider'

export function createAnthropicProvider(apiKey: string, model: string, timeoutMs: number): AiProvider {
  // maxRetries: 1 — одна повторная попытка на сетевые сбои, без бесконечных повторов.
  const client = new Anthropic({ apiKey, timeout: timeoutMs, maxRetries: 1 })
  return {
    id: 'anthropic',
    model,
    async generateJson(req: JsonRequest) {
      let res: Anthropic.Message
      try {
        res = await client.messages.create({
          model,
          max_tokens: req.maxTokens,
          system: req.system,
          messages: [{ role: 'user', content: req.user }],
          output_config: { effort: 'low', format: { type: 'json_schema', schema: req.schema } },
        })
      } catch (e) {
        throw classifyAiError(e, 'anthropic')
      }
      if (res.stop_reason === 'refusal') throw new AiError('invalid_response', 'anthropic', 'модель отказалась отвечать')
      if (res.stop_reason === 'max_tokens') throw new AiError('invalid_response', 'anthropic', 'ответ обрезан')
      const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === 'text').map((b) => b.text).join('')
      try {
        return parseJsonText(text)
      } catch {
        throw new AiError('invalid_response', 'anthropic', 'не JSON')
      }
    },
  }
}
