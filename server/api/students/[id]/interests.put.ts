import { setStudentInterests } from '../../../lib/repo'
export default api(async (event) => setStudentInterests(useDb(), idParam(event), await readBody(event)))
