import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AdminNav } from '@/components/admin/AdminNav'
import { getAdminSession } from '@/lib/auth/guard'
import { logoutAction } from './actions'

const actionClass =
  'text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground transition-colors duration-200 hover:text-ink'

export default async function StudioLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // 第二道守卫：middleware 之后，页面自身再校验一次会话版本
  const session = await getAdminSession()
  if (!session) redirect('/admin/login')

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* 移动端：顶部横向滚动导航 */}
      <div className="border-b border-line md:hidden">
        <div className="flex items-center justify-between px-5 py-5">
          <Link href="/admin" className="flex flex-col gap-1">
            <span className="text-meta font-mono uppercase tracking-[0.3em] text-ink">
              Portfolio Studio
            </span>
            <span className="font-display text-body text-muted-foreground">
              作品集后台
            </span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className={actionClass}>
              退出
            </button>
          </form>
        </div>
        <AdminNav orientation="horizontal" />
      </div>

      {/* 桌面端：左侧固定侧边栏 */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-line md:flex">
        <div className="px-6 py-9">
          <Link href="/admin" className="flex flex-col gap-2">
            <span className="text-meta font-mono uppercase tracking-[0.3em] text-ink">
              Portfolio Studio
            </span>
            <span className="font-display text-[22px] text-muted-foreground">
              作品集后台
            </span>
          </Link>
        </div>

        <AdminNav />

        <div className="mt-auto flex flex-col items-start gap-4 border-t border-line px-6 py-7">
          <Link href="/" target="_blank" className={actionClass}>
            查看前台 ↗
          </Link>
          <form action={logoutAction}>
            <button type="submit" className={`${actionClass} cursor-pointer`}>
              退出登录
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 px-5 py-10 md:px-14 md:py-16">{children}</main>
    </div>
  )
}