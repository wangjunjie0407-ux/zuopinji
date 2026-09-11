import type { Metadata } from 'next'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = {
  title: '登录 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  const next = params.next?.startsWith('/admin') ? params.next : '/admin'

  return (
    <main className="flex min-h-screen flex-col justify-center px-6 md:px-10">
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        Portfolio Studio
      </p>
      <h1 className="mt-4 font-display text-section text-ink">登录</h1>
      <div className="mt-12">
        <LoginForm next={next} />
      </div>
    </main>
  )
}