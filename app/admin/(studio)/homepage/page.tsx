import type { Metadata } from 'next'
import { ModulePlaceholder } from '@/components/admin/ModulePlaceholder'
import { getNavItem } from '@/lib/admin/nav'

export const metadata: Metadata = {
  title: 'homepage · 作品集后台',
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <ModulePlaceholder
      item={getNavItem('/admin/homepage')}
      phase="Phase 5"
      description="配置首页 Hero、区块顺序与显隐，以及指定首页精选作品。"
    />
  )
}