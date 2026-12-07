// Единая классификация ошибок ИИ-провайдеров. Сообщения безопасны для показа пользователю
// и никогда не содержат ключей или тела ответа провайдера.
export type AiErrorCode = 'no_key' | 'unavailable' | 'auth' | 'rate_limit' | 'timeout' | 'invalid_response'

export const AI_ERROR_MESSAGES: Record<AiErrorCode, string> = {
  no_key: 'Ключ API не настроен — используется демонстрационный режим.',
  unavailable: 'Сервис ИИ сейчас недоступен. Попробуйте позже.',
  auth: 'Сервис ИИ отклонил ключ API (ошибка авторизации). Проверьте ключ в файле .env.',
  rate_limit: 'Исчерпан лимит запросов к сервису ИИ. Подождите немного и повторите.',
  timeout: 'Сервис ИИ не ответил вовремя (тайм-аут).',
  invalid_response: 'Сервис ИИ вернул ответ в неожиданном формате.',
}

export class AiError extends Error {
  constructor(public code: AiErrorCode, public provider: string, detail?: string) {
    super(AI_ERROR_MESSAGES[code] + (detail ? ` (${detail})` : ''))
    this.name = 'AiError'
  }
}

/** Приводит ошибку SDK (OpenAI или Anthropic) к AiError по имени класса и HTTP-статусу. */
export function classifyAiError(err: unknown, provider: string): AiError {
  if (err instanceof AiError) return err
  const e = err as { name?: string; status?: number; constructor?: { name?: string } }
  const name = `${e?.constructor?.name ?? ''} ${e?.name ?? ''}`
  const status = typeof e?.status === 'number' ? e.status : undefined
  if (/Timeout/i.test(name) || status === 408 || status === 504) return new AiError('timeout', provider)
  if (/Authentication|PermissionDenied/i.test(name) || status === 401 || status === 403) return new AiError('auth', provider)
  if (/RateLimit/i.test(name) || status === 429) return new AiError('rate_limit', provider)
  if (status === 402) return new AiError('rate_limit', provider, 'недостаточно средств на счёте')
  if (/LengthFinishReason/i.test(name)) return new AiError('invalid_response', provider, 'ответ обрезан')
  if (/BadRequest|UnprocessableEntity|NotFound/i.test(name) || status === 400 || status === 404 || status === 422) {
    return new AiError('unavailable', provider, 'запрос отклонён — проверьте идентификатор модели')
  }
  return new AiError('unavailable', provider)
}
