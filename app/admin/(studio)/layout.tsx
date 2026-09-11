import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminSession } from '@/lib/auth/guard'
import { logoutAction } from './actions'

export default async function StudioLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // 第二道守卫：middleware 之后，页面自身再校验一次会话版本
  const session = await getAdminSession()
  if (!session) redirect('/admin/login')

  return (
    <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col px-6 md:px-10">
      <header className="flex items-center justify-between border-b border-line py-6">
        <Link
          href="/admin"
          className="text-meta font-mono uppercase tracking-[0.2em] text-ink"
        >
          Portfolio Studio
        </Link>
        <div className="flex items-center gap-6">
          <Link
            href="/admin/settings"
            className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 hover:text-ink"
          >
            设置
          </Link>
          <Link
            href="/"
            className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 hover:text-ink"
          >
            查看前台
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 hover:text-ink"
            >
              退出
            </button>
          </form>
        </div>
      </header>
      <main className="flex-1 py-section-sm">{children}</main>
    </div>
  )
}