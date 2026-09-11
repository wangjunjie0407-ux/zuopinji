import type { Metadata } from 'next'
import { AboutForm } from '@/components/admin/AboutForm'
import { PageHeader } from '@/components/admin/PageHeader'
import { getAboutProfile } from '@/server/queries/site'

export const metadata: Metadata = {
  title: '关于 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminAboutPage() {
  const profile = await getAboutProfile()

  return (
    <div>
      <PageHeader
        eyebrow="About"
        title="关于"
        description="个人介绍会出现在关于页与首页的简介区块。"
      />
      <AboutForm profile={profile} />
    </div>
  )
}