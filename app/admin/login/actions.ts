'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { LOCKOUT_THRESHOLD, lockoutStatus } from '@/lib/auth/lockout'
import { ensureAdminInitialized, verifyPassword } from '@/lib/auth/password'
import {
  getRecentFailures,
  hashIp,
  recordLoginAttempt,
} from '@/lib/auth/rate-limit'
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession } from '@/lib/auth/session'
import { getAdminClient } from '@/lib/supabase/admin'

export type LoginState = { error: string | null }

export const INITIAL_LOGIN_STATE: LoginState = { error: null }

async function getClientIp(): Promise<string> {
  const headerStore = await headers()
  const forwarded = headerStore.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return headerStore.get('x-real-ip') ?? 'unknown'
}

function formatWait(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60000))
  return `${minutes} 分钟`
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const password = String(formData.get('password') ?? '')
  const rawNext = String(formData.get('next') ?? '')
  // 只接受站内相对路径，避免开放重定向
  const next = rawNext.startsWith('/admin') ? rawNext : '/admin'

  if (!password) {
    return { error: '请输入密码' }
  }

  // 首次使用时用环境变量里的密码初始化（仅当数据库里还没有凭据）
  const init = await ensureAdminInitialized()
  if (init.status === 'error') {
    return { error: '服务端错误：' + init.message }
  }
  if (init.status === 'missing-env') {
    return { error: '尚未初始化管理员密码，请在 .env.local 中配置 ADMIN_PASSWORD 后重启服务' }
  }

  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('admin_credentials')
    .select('password_hash, session_version')
    .eq('id', 1)
    .maybeSingle()

  if (error) return { error: '服务端错误：' + error.message }
  if (!data) return { error: '管理员凭据尚未初始化' }

  // 限流：同 IP 15 分钟内失败 5 次进入冷却
  const ipHash = hashIp(await getClientIp())
  const failures = await getRecentFailures(ipHash)
  const status = lockoutStatus(failures, Date.now())
  if (status.locked) {
    return {
      error: `尝试次数过多，请在 ${formatWait(status.retryAfterMs)}后重试`,
    }
  }

  const ok = await verifyPassword(data.password_hash, password)
  if (!ok) {
    await recordLoginAttempt(ipHash, false)
    const remaining = LOCKOUT_THRESHOLD - status.failures - 1
    return {
      error:
        remaining > 0
          ? `密码不正确（再失败 ${remaining} 次将暂时锁定）`
          : '密码不正确，已暂时锁定，请稍后重试',
    }
  }

  await recordLoginAttempt(ipHash, true)

  const token = await signSession(data.session_version)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })

  // redirect 会抛出特殊信号，必须放在 try/catch 之外
  redirect(next)
}