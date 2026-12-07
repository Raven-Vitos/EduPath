import { getLesson, DomainError } from '../../../../lib/repo'
import { resolveAi } from '../../../../lib/ai/config'
import { AiError } from '../../../../lib/ai/errors'
import { generateTestWithAi } from '../../../../lib/ai/generation'

export default api(async (event) => {
  const lesson = getLesson(useDb(), idParam(event))
  const b = (await readBody(event)) ?? {}
  const count = b.count ?? 10
  if (!Number.isInteger(count) || count < 3 || count > 15) throw new DomainError(400, 'Укажите число вопросов от 3 до 15')
  if (lesson.lecture.trim().length < 200) throw new DomainError(400, 'Сначала добавьте текст лекции (не меньше 200 символов)')
  const { provider } = resolveAi()
  if (!provider) throw new AiError('no_key', 'none')
  const questions = await generateTestWithAi(provider, lesson, count)
  return { questions, source: provider.id, model: provider.model }
})
