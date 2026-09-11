import { describe, expect, it } from 'vitest'

describe('测试框架', () => {
  it('可以运行', () => {
    expect(1 + 1).toBe(2)
  })

  it('可以解析 at 路径别名', async () => {
    const { FONT_STACKS } = await import('@/lib/fonts')
    expect(FONT_STACKS.body).toBeTruthy()
  })
})