import { getLessonForStudent } from '../../../lib/repo'
// Правильные ответы и объяснения в этот ответ не входят.
export default api((event) => getLessonForStudent(useDb(), idParam(event)))
