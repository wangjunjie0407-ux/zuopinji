import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FONT_STACKS, FONT_VARIABLES } from '@/lib/fonts'

const read = (...segments: string[]) =>
  readFileSync(join(process.cwd(), ...segments), 'utf8')

describe('字体架构', () => {
  it('标题用中文衬线字体，正文用中文无衬线字体', () => {
    expect(FONT_STACKS.display).toContain('Noto Serif SC Variable')
    expect(FONT_STACKS.body).toContain('Noto Sans SC Variable')
  })

  it('保留系统中文字体兜底，避免字体加载失败时空白', () => {
    expect(FONT_STACKS.display).toContain('SimSun')
    expect(FONT_STACKS.body).toContain('Microsoft YaHei')
    expect(FONT_STACKS.body).toContain('PingFang SC')
  })

  it('字体栈不做中文 Web 字体之外的额外依赖', () => {
    const layout = read('app', 'layout.tsx')
    expect(layout).toContain('@fontsource-variable/noto-serif-sc')
    expect(layout).toContain('@fontsource-variable/noto-sans-sc')
    // 绝不依赖 Google Fonts：国内网络会构建失败
    expect(layout).not.toContain('next/font/google')
  })

  it('globals.css 通过变量引用字体栈，而不是再写一份', () => {
    const css = read('app', 'globals.css')
    expect(css).toContain('var(--font-display-stack)')
    expect(css).toContain('var(--font-body-stack)')
    expect(css).not.toContain('--font-display-stack: "PingFang SC"')
  })

  it('注入的变量名与 CSS 中引用的一致', () => {
    expect(Object.keys(FONT_VARIABLES)).toContain('--font-display-stack')
    expect(Object.keys(FONT_VARIABLES)).toContain('--font-body-stack')
  })
})