import type { Metadata } from 'next'
import { ModulePlaceholder } from '@/components/admin/ModulePlaceholder'
import { getNavItem } from '@/lib/admin/nav'

export const metadata: Metadata = {
  title: 'projects · 作品集后台',
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <ModulePlaceholder
      item={getNavItem('/admin/projects')}
      phase="Phase 4"
      description="新建、编辑、排序、发布与隐藏作品，以及作品详情页的模块化内容编辑。"
    />
  )
}