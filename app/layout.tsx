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
    <html lang="zh-CN" style={FONT_VARIABLES as React.CSSProperties}>
      <body>{children}</body>
    </html>
  )
}
