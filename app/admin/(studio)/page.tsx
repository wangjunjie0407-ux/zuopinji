import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '后台 · 作品集',
  robots: { index: false, follow: false },
}

export default function AdminDashboard() {
  return (
    <div>
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        Dashboard
      </p>
      <h1 className="mt-4 font-display text-section text-ink">你好</h1>
      <p className="mt-8 max-w-2xl text-body text-muted-foreground">
        登录已经打通。后台的九个模块会在接下来的阶段逐个接上。
      </p>

      <dl className="mt-16 grid gap-px border border-line bg-line sm:grid-cols-3">
        <div className="bg-bg p-6">
          <dt className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
            已完成
          </dt>
          <dd className="mt-3 text-body text-ink">脚手架与设计系统</dd>
        </div>
        <div className="bg-bg p-6">
          <dt className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
            已完成
          </dt>
          <dd className="mt-3 text-body text-ink">数据库与模块化内容系统</dd>
        </div>
        <div className="bg-bg p-6">
          <dt className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
            当前
          </dt>
          <dd className="mt-3 text-body text-ink">登录认证</dd>
        </div>
      </dl>
    </div>
  )
}