import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AdminNav } from '@/components/admin/AdminNav'
import { getAdminSession } from '@/lib/auth/guard'
import { logoutAction } from './actions'

const brandClass =
  'text-meta font-mono uppercase tracking-[0.2em] text-ink'
const actionClass =
  'text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 hover:text-ink'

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
        <div className="flex items-center justify-between px-4 py-4">
          <Link href="/admin" className={brandClass}>
            Portfolio Studio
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
        <div className="px-6 py-8">
          <Link href="/admin" className={brandClass}>
            Portfolio Studio
          </Link>
        </div>

        <AdminNav />

        <div className="mt-auto flex flex-col items-start gap-3 border-t border-line p-6">
          <Link href="/" target="_blank" className={actionClass}>
            查看前台
          </Link>
          <form action={logoutAction}>
            <button type="submit" className={actionClass}>
              退出
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 px-6 py-10 md:px-12 md:py-16">{children}</main>
    </div>
  )
}