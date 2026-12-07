import { listStudents } from '../../lib/repo'
export default api(() => listStudents(useDb()))
