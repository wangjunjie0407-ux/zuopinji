// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { slugify, uniqueSlug } from '@/lib/slug'

describe('slug 生成', () => {
  it('把中文标题转成拼音', () => {
    expect(slugify('竹林追逐')).toBe('zhu-lin-zhui-zhu')
  })

  it('中英混排时保留英文与数字', () => {
    expect(slugify('AI 短片 2025')).toBe('ai-duan-pian-2025')
  })

  it('去掉空格、标点与多余连字符', () => {
    expect(slugify('《夜行》· 第二幕')).toBe('ye-xing-di-er-mu')
    expect(slugify('a   b---c')).toBe('a-b-c')
  })

  it('首尾不留下连字符', () => {
    const result = slugify('  测试  ')
    expect(result.startsWith('-')).toBe(false)
    expect(result.endsWith('-')).toBe(false)
  })

  it('无法转写时回退到一个可用值', () => {
    expect(slugify('···')).toBe('project')
    expect(slugify('')).toBe('project')
  })

  it('长度受限，且截断后不以连字符结尾', () => {
    const long = slugify('这是一个非常非常非常非常非常非常非常非常非常长的作品标题用来测试长度限制')
    expect(long.length).toBeLessThanOrEqual(60)
    expect(long.endsWith('-')).toBe(false)
  })
})

describe('slug 去重', () => {
  it('未占用时原样返回', () => {
    expect(uniqueSlug('zhulin', new Set())).toBe('zhulin')
  })

  it('已占用时追加序号', () => {
    expect(uniqueSlug('zhulin', new Set(['zhulin']))).toBe('zhulin-2')
    expect(uniqueSlug('zhulin', new Set(['zhulin', 'zhulin-2']))).toBe('zhulin-3')
  })

  it('序号被跳号占用时继续向后找', () => {
    expect(uniqueSlug('a', new Set(['a', 'a-2', 'a-3', 'a-5']))).toBe('a-4')
  })
})