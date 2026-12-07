// Удаляет локальную базу. При следующем запуске она создаётся заново с демо-данными.
import { rmSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
const file = resolve(process.env.DATABASE_PATH || './data/edupath.sqlite')
for (const f of [file, file + '-wal', file + '-shm']) if (existsSync(f)) rmSync(f)
console.log('База удалена:', file, '— будет пересоздана при запуске.')
