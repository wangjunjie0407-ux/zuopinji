import type { Metadata } from 'next'
import { ModulePlaceholder } from '@/components/admin/ModulePlaceholder'
import { getNavItem } from '@/lib/admin/nav'

export const metadata: Metadata = {
  title: 'about · 作品集后台',
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <ModulePlaceholder
      item={getNavItem('/admin/about')}
      phase="Phase 5"
      description="编辑个人介绍、标题与头像。"
    />
  )
}