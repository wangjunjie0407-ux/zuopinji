/**
 * 登录冷却的纯逻辑。
 *
 * 这里刻意不导入任何东西（尤其是 server-only 与数据库）：判断规则应该能被
 * 直接单测覆盖，而不必起数据库或模拟 Supabase。
 */

export const LOCKOUT_THRESHOLD = 5
export const LOCKOUT_WINDOW_MS = 15 * 60 * 1000

export type LockoutStatus = {
  failures: number
  locked: boolean
  retryAfterMs: number
}

/** 给定最近失败的时间戳与当前时间，判断是否处于冷却中 */
export function lockoutStatus(
  failedAt: readonly number[],
  now: number,
): LockoutStatus {
  const recent = failedAt.filter((t) => t <= now && now - t < LOCKOUT_WINDOW_MS)
  const failures = recent.length

  if (failures < LOCKOUT_THRESHOLD) {
    return { failures, locked: false, retryAfterMs: 0 }
  }

  // 冷却是滑动的：最早那次失败滑出窗口时自动解锁
  const oldest = Math.min(...recent)
  const retryAfterMs = Math.max(0, LOCKOUT_WINDOW_MS - (now - oldest))
  return { failures, locked: true, retryAfterMs }
}