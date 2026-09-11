import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60svh] max-w-[1600px] flex-col justify-center px-6 py-section-sm md:px-10">
      <p className="text-meta font-mono uppercase tracking-[0.3em] text-brand">404</p>
      <h1 className="mt-6 font-display text-section leading-[1.08] text-ink">
        这里没有内容
      </h1>
      <p className="mt-6 max-w-[46ch] text-body leading-relaxed text-muted-foreground">
        你要找的页面不存在，或者作品还没有发布。
      </p>
      <div className="mt-10 flex gap-4">
        <Link
          href="/"
          className="bg-ink px-7 py-4 text-meta font-mono uppercase tracking-[0.26em] text-bg transition-colors duration-200 hover:bg-brand"
        >
          回到首页
        </Link>
        <Link
          href="/work"
          className="border border-line px-7 py-4 text-meta font-mono uppercase tracking-[0.26em] text-muted-foreground transition-colors duration-200 hover:border-ink hover:text-ink"
        >
          查看作品
        </Link>
      </div>
    </div>
  )
}