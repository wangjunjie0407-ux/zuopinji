import type { Metadata } from 'next'
import { ChangePasswordForm } from './ChangePasswordForm'

export const metadata: Metadata = {
  title: '设置 · 作品集后台',
  robots: { index: false, follow: false },
}

export default function AdminSettingsPage() {
  return (
    <div>
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">Settings</p>
      <h1 className="mt-4 font-display text-section text-ink">设置</h1>

      <section className="mt-16">
        <h2 className="font-display text-project text-ink">修改管理员密码</h2>
        <p className="mt-4 max-w-2xl text-body text-muted-foreground">
          修改后所有已登录的设备会立即失效，需要重新输入新密码。
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  )
}