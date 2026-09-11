// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

// 模拟「浏览器没有携带任何会话 cookie」
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
  headers: async () => ({ get: () => null }),
}))

describe('未登录时的服务端防线', () => {
  it('requireAdmin 抛出 UnauthorizedError', async () => {
    const { requireAdmin, UnauthorizedError } = await import('@/lib/auth/guard')
    await expect(requireAdmin()).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('getAdminSession 返回 null', async () => {
    const { getAdminSession } = await import('@/lib/auth/guard')
    expect(await getAdminSession()).toBeNull()
  })

  it('修改密码的 Server Action 被拒绝，不会执行任何写操作', async () => {
    const { changePasswordAction } = await import(
      '@/app/admin/(studio)/settings/actions'
    )
    const { INITIAL_CHANGE_PASSWORD_STATE } = await import(
      '@/app/admin/(studio)/settings/state'
    )
    const result = await changePasswordAction(
      INITIAL_CHANGE_PASSWORD_STATE,
      new FormData(),
    )
    expect(result.success).toBe(false)
    expect(result.error).toContain('会话已失效')
  })
})