import { listLessons } from '../../../lib/repo'
export default api(() => listLessons(useDb()))
