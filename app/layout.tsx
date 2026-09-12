import type { Metadata } from 'next'
// 自托管中文字体：不依赖 Google Fonts，构建与运行都不需要外网
import '@fontsource-variable/noto-serif-sc'
import '@fontsource-variable/noto-sans-sc'
import { FONT_VARIABLES } from '@/lib/fonts'
import './globals.css'

/**
 * 站内媒体地址是相对路径（见 lib/media/url.ts），分享卡片与绝对链接
 * 需要基地址才能生成完整 URL。部署时由 NEXT_PUBLIC_SITE_URL 提供。
 */
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  '',
)

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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