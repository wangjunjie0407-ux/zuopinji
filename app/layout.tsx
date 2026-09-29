import type { Metadata } from 'next'
// 自托管中文字体：不依赖 Google Fonts，构建与运行都不需要外网
import '@fontsource-variable/noto-serif-sc'
import '@fontsource-variable/noto-sans-sc'
import { FONT_VARIABLES } from '@/lib/fonts'
import './globals.css'

export const metadata: Metadata = {
  title: '作品集',
  description: 'AI 视觉创作作品集',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning：前台布局的内联脚本会在水合前给 <html> 打上
    // data-reveal-ready 标记（见 app/(site)/layout.tsx），属性差异是预期内的。
    // 该选项只作用于 <html> 自身属性，不会掩盖子树里的不一致。
    <html lang="zh-CN" style={FONT_VARIABLES as React.CSSProperties} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
