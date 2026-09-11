import 'server-only'

import { cookies } from 'next/headers'
import { getAdminClient } from '@/lib/supabase/admin'
import {
  SESSION_COOKIE,
  verifySessionToken,
  type AdminSession,
} from './session'

/**
 * 数据级守卫。
 *
 * middleware 只负责「页面级」拦截，Server Action 可以被直接调用、绕过 middleware，
 * 所以每一个后台写操作都必须自己调用 requireAdmin()。两道防线缺一不可。
 */

export class UnauthorizedError extends Error {
  constructor() {
    super('未登录或会话已失效')
    this.name = 'UnauthorizedError'
  }
}

/** 读取并校验当前会话；无效返回 null */
export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null

  const session = await verifySessionToken(token)
  if (!session) return null

  // 会话版本必须与数据库一致：改密码后 session_version + 1，旧会话立即失效。
  // 这一步要查库，所以只在这一层做，middleware 只验签名。
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('admin_credentials')
    .select('session_version')
    .eq('id', 1)
    .maybeSingle()

  if (error || !data) return null
  if (data.session_version !== session.sessionVersion) return null

  return session
}

/** 后台写操作的第一行必须是它 */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession()
  if (!session) throw new UnauthorizedError()
  return session
}