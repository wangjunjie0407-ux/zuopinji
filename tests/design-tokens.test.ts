import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'app', 'globals.css'), 'utf8')

describe('设计 token', () => {
  it('包含规范要求的四个基础颜色', () => {
    expect(css).toContain('--color-bg: #0b0b0b')
    expect(css).toContain('--color-surface: #121212')
    expect(css).toContain('--color-ink: #f2f0ea')
    expect(css).toContain('--color-muted: #969696')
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
})