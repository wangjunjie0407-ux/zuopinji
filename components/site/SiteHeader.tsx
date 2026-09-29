'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/work', label: '作品' },
  { href: '/about', label: '关于' },
  { href: '/resume', label: '简历' },
  { href: '/contact', label: '联系' },
]

/** /work 与 /work/xxx 都算「作品」处于当前位置 */
function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteHeader({ siteTitle }: { siteTitle: string }) {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3 md:px-10 md:py-4">
        <Link
          href="/"
          className="py-2 font-display text-[19px] tracking-tight text-ink transition-opacity duration-200 hover:opacity-70"
        >
          {siteTitle}
        </Link>

        {/* 链接用内边距撑出 ≥44px 的点击区域，负外边距抵消视觉间距，手机上更好点中 */}
        <nav aria-label="站点导航" className="-mr-3 flex md:gap-3">
          {LINKS.map((link) => {
            const active = isActive(pathname, link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={
                  'relative px-3 py-4 text-meta font-mono uppercase tracking-[0.26em] transition-colors duration-200 hover:text-ink ' +
                  (active ? 'text-ink' : 'text-muted-foreground')
                }
              >
                {link.label}
                {/* 当前页下方一条品牌色短线 */}
                <span
                  aria-hidden
                  className={
                    'absolute inset-x-3 bottom-2.5 h-px bg-brand transition-transform duration-300 ease-out ' +
                    (active ? 'scale-x-100' : 'scale-x-0')
                  }
                />
              </Link>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
