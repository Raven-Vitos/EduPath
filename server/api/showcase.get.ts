import { getShowcase } from '../lib/assignments'
export default api(() => getShowcase(useDb()))
