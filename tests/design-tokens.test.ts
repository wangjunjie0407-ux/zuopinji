import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'app', 'globals.css'), 'utf8')

describe('设计 token', () => {
  it('包含规范要求的四个基础颜色', () => {
    expect(css).toContain('--bg: #0b0b0b')
    expect(css).toContain('--surface: #121212')
    expect(css).toContain('--ink: #f2f0ea')
    expect(css).toContain('--muted-foreground: #969696')
  })

  it('包含三级大字号层级', () => {
    expect(css).toContain('--text-hero: clamp(64px, 10vw, 180px)')
    expect(css).toContain('--text-section: clamp(40px, 6vw, 96px)')
    expect(css).toContain('--text-project: clamp(32px, 4vw, 72px)')
  })

  it('包含动效时长 token', () => {
    expect(css).toContain('--duration-micro: 160ms')
    expect(css).toContain('--duration-hover: 280ms')
    expect(css).toContain('--duration-reveal: 700ms')
    expect(css).toContain('--duration-hero: 1000ms')
  })

  it('尊重 prefers-reduced-motion', () => {
    expect(css).toContain('prefers-reduced-motion: reduce')
  })

  it('shadcn 语义变量被映射到深色，而不是保留浅色默认值', () => {
    expect(css).toContain('--background: var(--bg)')
    expect(css).toContain('--foreground: var(--ink)')
    // 浅色主题的纯白背景绝不能出现在这里
    expect(css).not.toContain('oklch(1 0 0)')
  })

  it('品牌色与灰色文字避开了 shadcn 的 accent / muted 语义', () => {
    expect(css).toContain('--brand: #c8a24a')
    expect(css).toContain('--accent: var(--surface-2)')
    expect(css).toContain('--muted: var(--surface-2)')
  })
})