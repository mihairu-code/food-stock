import type { Backend } from './backend'
import { createLocalBackend } from './localBackend'
import { createSupabaseBackend } from './supabaseBackend'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publicKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Автоматизированный браузер (превью, обходчик, e2e) видит демо-режим, чтобы не оставлять в базе анонимных пользователей. */
const automated = typeof navigator !== 'undefined' && navigator.webdriver === true

/** Без переменных окружения Supabase — демо-режим. */
export const backend: Backend =
  url && publicKey && !automated ? createSupabaseBackend(url, publicKey) : createLocalBackend()
