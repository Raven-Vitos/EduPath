import { DomainError } from '../lib/repo'
import { generateShowcaseLive } from '../lib/assignments'
import { resolveAi } from '../lib/ai/config'
import { AiError } from '../lib/ai/errors'
// Живая генерация для страницы демонстрации. Результат не сохраняется и не заменяет подготовленные примеры.
export default api(async (event) => {
  const b = (await readBody(event)) ?? {}
  const { provider } = resolveAi()
  if (!provider) throw new AiError('no_key', 'none')
  if (typeof b.studentKey !== 'string') throw new DomainError(400, 'Не указан профиль')
  return await generateShowcaseLive(useDb(), provider, b.studentKey)
})
