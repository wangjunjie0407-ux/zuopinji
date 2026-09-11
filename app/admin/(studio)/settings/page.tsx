import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { ChangePasswordForm } from './ChangePasswordForm'

export const metadata: Metadata = {
  title: '设置 · 作品集后台',
  robots: { index: false, follow: false },
}

export default function AdminSettingsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="设置"
        description="站点全局配置与管理员凭据。"
      />

      <section className="mt-14 max-w-xl">
        <h2 className="font-display text-[clamp(24px,2.2vw,32px)] text-ink">
          修改管理员密码
        </h2>
        <p className="mt-4 text-body text-muted-foreground">
          修改后所有已登录的设备会立即失效，需要重新输入新密码。
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  )
}