import type { Metadata } from 'next'
import { ContactManager } from '@/components/admin/ContactManager'
import { PageHeader } from '@/components/admin/PageHeader'
import { listContactChannels } from '@/server/queries/site'

export const metadata: Metadata = {
  title: '联系 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminContactPage() {
  const channels = await listContactChannels()

  return (
    <div>
      <PageHeader
        eyebrow="Contact"
        title="联系"
        description="邮箱、微信、电话与社交账号，会展示在前台的联系区块。"
      />
      <ContactManager channels={channels} />
    </div>
  )
}