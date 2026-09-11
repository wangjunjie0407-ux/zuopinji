import type { Metadata } from 'next'
import { ModulePlaceholder } from '@/components/admin/ModulePlaceholder'
import { getNavItem } from '@/lib/admin/nav'

export const metadata: Metadata = {
  title: 'contact · 作品集后台',
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <ModulePlaceholder
      item={getNavItem('/admin/contact')}
      phase="Phase 5"
      description="维护邮箱、微信、电话、链接等联系方式与二维码。"
    />
  )
}