import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { SiteSettingsForm } from '@/components/admin/SiteSettingsForm'
import { getSiteSettings } from '@/server/queries/site'
import { ChangePasswordForm } from './ChangePasswordForm'

export const metadata: Metadata = {
  title: '设置 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings()

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="设置"
        description="站点信息、搜索与分享、外观、上传策略，以及管理员凭据。"
      />

      <SiteSettingsForm settings={settings} />

      <section className="mt-20 max-w-xl">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          管理员凭据
        </h2>
        <p className="mt-5 text-body text-muted-foreground">
          修改后所有已登录的设备会立即失效，需要重新输入新密码。
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  )
}