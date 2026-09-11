import { describe, expect, it } from 'vitest'
import { FONT_CLASS, FONT_STACKS } from '@/lib/fonts'

describe('字体架构', () => {
  it('提供 display 与 body 两套栈', () => {
    expect(FONT_STACKS.display).toContain('Microsoft YaHei')
    expect(FONT_STACKS.body).toContain('Microsoft YaHei')
  })

  it('包含中文系统字体兜底', () => {
    expect(FONT_STACKS.display).toContain('PingFang SC')
    expect(FONT_STACKS.body).toContain('PingFang SC')
  })

  it('不直接依赖完整中文 Web 字体包', () => {
    expect(FONT_STACKS.display).not.toContain('Noto Serif SC')
    expect(FONT_CLASS).toBeTypeOf('string')
  })
})