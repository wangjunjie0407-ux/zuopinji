/**
 * 全站字体的唯一决策点。
 *
 * 两个栈以 CSS 自定义属性的形式注入到 <html>（见 app/layout.tsx），
 * app/globals.css 里的 --font-display / --font-body 引用它们。
 * 因此字体决策只此一处，不存在 CSS 与 TS 两份定义（此前的那份重复已消除）。
 *
 * 字体文件由 @fontsource-variable 自托管（在 app/layout.tsx 引入）：
 *   - 不依赖 Google Fonts，国内网络可直接构建
 *   - 按 unicode-range 分成 101 个分片，浏览器只下载页面实际用到的字符所在分片
 *   - 用可变字体而非静态多字重，体积从 83MB 降到 6MB
 *
 * 标题用中文衬线（宋体类）是刻意的：它是电影标题与编辑式排版最典型的字形，
 * 系统默认的微软雅黑属于「后台管理界面」的观感，做不出作品集要的质感。
 */
export const FONT_STACKS = {
  display:
    "'Noto Serif SC Variable', 'Songti SC', 'Source Han Serif SC', 'SimSun', serif",
  body: "'Noto Sans SC Variable', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', system-ui, sans-serif",
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const

export type FontRole = keyof typeof FONT_STACKS

/** 注入到 <html> 上的 CSS 自定义属性 */
export const FONT_VARIABLES: Record<string, string> = {
  '--font-display-stack': FONT_STACKS.display,
  '--font-body-stack': FONT_STACKS.body,
  '--font-mono-stack': FONT_STACKS.mono,
}