import 'server-only'

import { createHash } from 'node:crypto'
import { getAdminClient } from '@/lib/supabase/admin'
import { LOCKOUT_WINDOW_MS } from './lockout'

/**
 * 登录限流的数据库读写。
 *
 * 只存 IP 的哈希（加盐后 sha256），不存明文 IP：限流够用，同时不留下
 * 可识别个人的日志。判断规则在 ./lockout.ts，这里只负责存取。
 */

export function hashIp(ip: string): string {
  const salt = process.env.ADMIN_SESSION_SECRET ?? ''
  return createHash('sha256').update(`${ip}:${salt}`).digest('hex')
}

export async function getRecentFailures(ipHash: string): Promise<number[]> {
  const supabase = getAdminClient()
  const since = new Date(Date.now() - LOCKOUT_WINDOW_MS).toISOString()

  const { data, error } = await supabase
    .from('admin_login_attempts')
    .select('attempted_at')
    .eq('ip_hash', ipHash)
    .eq('success', false)
    .gte('attempted_at', since)

  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => new Date(row.attempted_at).getTime())
}

export async function recordLoginAttempt(
  ipHash: string,
  success: boolean,
): Promise<void> {
  const supabase = getAdminClient()
  const { error } = await supabase
    .from('admin_login_attempts')
    .insert({ ip_hash: ipHash, success })

  if (error) {
    // 记录失败不应阻断登录流程本身，但要留下痕迹
    console.error('[auth] 写入登录尝试记录失败：', error.message)
  }
}