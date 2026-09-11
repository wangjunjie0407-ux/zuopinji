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
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      {/* 氛围层：顶部极淡的径向光晕。大面积纯黑会显得像没做完，一点光就够了。 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 70% at 50% -10%, rgba(242,240,234,0.07) 0%, rgba(11,11,11,0) 55%)',
        }}
      />

      <header className="relative z-10 flex items-center justify-between px-8 py-8 md:px-12 md:py-10">
        <span className="text-meta font-mono uppercase tracking-[0.3em] text-muted-foreground">
          Portfolio Studio
        </span>
        <span className="text-meta font-mono uppercase tracking-[0.3em] text-muted-foreground">
          Admin
        </span>
      </header>

      <div className="relative z-10 flex flex-1 items-center px-8 md:px-12">
        <div className="w-full max-w-[440px]">
          <p className="text-meta font-mono uppercase tracking-[0.3em] text-brand">
            仅限本人
          </p>
          <h1 className="mt-8 font-display text-[clamp(44px,5vw,72px)] leading-[1.06] tracking-[-0.01em] text-ink">
            作品集
            <br />
            管理后台
          </h1>
          <p className="mt-8 text-body text-muted-foreground">
            输入管理密码进入。
          </p>
          <div className="mt-14">
            <LoginForm next={next} />
          </div>
        </div>
      </div>

      <footer className="relative z-10 px-8 py-8 md:px-12 md:py-10">
        <span className="text-meta font-mono uppercase tracking-[0.3em] text-muted-foreground">
          表单内按回车即可进入
        </span>
      </footer>
    </main>
  )
}