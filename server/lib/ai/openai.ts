import OpenAI from 'openai'
import { AiError, classifyAiError } from './errors'
import { parseJsonText, type AiProvider, type JsonRequest } from './provider'

export function createOpenAiProvider(apiKey: string, model: string, timeoutMs: number): AiProvider {
  const client = new OpenAI({ apiKey, timeout: timeoutMs, maxRetries: 0 })
  return {
    id: 'openai',
    model,
    async generateJson(req: JsonRequest) {
      let text: string | null | undefined
      try {
        const res = await client.chat.completions.create({
          model,
          max_completion_tokens: req.maxTokens,
          messages: [
            { role: 'system', content: req.system },
            { role: 'user', content: req.user },
          ],
          response_format: { type: 'json_schema', json_schema: { name: req.schemaName, strict: true, schema: req.schema } },
        })
        const choice = res.choices[0]
        if (choice?.finish_reason === 'length') throw new AiError('invalid_response', 'openai', 'ответ обрезан')
        if (choice?.message?.refusal) throw new AiError('invalid_response', 'openai', 'модель отказалась отвечать')
        text = choice?.message?.content
      } catch (e) {
        throw classifyAiError(e, 'openai')
      }
      if (!text) throw new AiError('invalid_response', 'openai', 'пустой ответ')
      try {
        return parseJsonText(text)
      } catch {
        throw new AiError('invalid_response', 'openai', 'не JSON')
      }
    },
  }
}
