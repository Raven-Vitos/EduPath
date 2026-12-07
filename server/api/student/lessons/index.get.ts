import { listLessons } from '../../../lib/repo'
export default api(() => listLessons(useDb(), { publishedOnly: true }).map(({ attemptCount, ...l }) => l))
