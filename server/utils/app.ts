import type { H3Event } from 'h3'
import { openDb, type Db } from '../lib/db'
import { DomainError } from '../lib/repo'
import { AiError } from '../lib/ai/errors'

let db: Db | null = null

export function useDb(): Db {
  if (!db) db = openDb(process.env.DATABASE_PATH || './data/edupath.sqlite')
  return db
}

export function idParam(event: H3Event, name = 'id'): number {
  const n = Number(getRouterParam(event, name))
  if (!Number.isSafeInteger(n) || n <= 0) throw createError({ statusCode: 400, message: 'Bad id', data: { message: 'Некорректный идентификатор' } })
  return n
}

/** Обёртка обработчика: доменные и ИИ-ошибки превращаются в понятные HTTP-ответы. */
export function api<T>(fn: (event: H3Event) => T | Promise<T>) {
  return defineEventHandler(async (event) => {
    try {
      return await fn(event)
    } catch (e: any) {
      if (e instanceof DomainError) throw createError({ statusCode: e.statusCode, message: e.message, data: { message: e.message } })
      if (e instanceof AiError) throw createError({ statusCode: e.code === 'no_key' ? 409 : 502, statusMessage: 'AI error', data: { message: e.message, code: e.code } })
      if (e?.statusCode) throw e
      console.error('[EduPath] Internal request error')
      throw createError({ statusCode: 500, message: 'Internal error', data: { message: 'Что-то пошло не так. Попробуйте обновить страницу.' } })
    }
  })
}
