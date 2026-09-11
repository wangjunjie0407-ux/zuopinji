import type { Metadata } from 'next'
import { ModulePlaceholder } from '@/components/admin/ModulePlaceholder'
import { getNavItem } from '@/lib/admin/nav'

export const metadata: Metadata = {
  title: 'resume · 作品集后台',
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <ModulePlaceholder
      item={getNavItem('/admin/resume')}
      phase="Phase 5"
      description="上传与替换简历 PDF，自动转为逐页图片用于预览（原文不上公网）。"
    />
  )
}