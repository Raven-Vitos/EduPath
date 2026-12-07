import { getOrCreateStudentAssignment } from '../../../../lib/assignments'
// Создаёт задание один раз; повторный вызов возвращает сохранённое.
export default api(async (event) => {
  return await getOrCreateStudentAssignment(useDb(), idParam(event))
})
