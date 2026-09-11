import type { Metadata } from 'next'
import { FONT_CLASS } from '@/lib/fonts'
import './globals.css'

export const metadata: Metadata = {
  title: '作品集',
  description: 'AI 视觉创作作品集',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={FONT_CLASS}>
      <body>{children}</body>
    </html>
  )
}