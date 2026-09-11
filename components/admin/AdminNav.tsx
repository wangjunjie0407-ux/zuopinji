'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ADMIN_NAV, isNavItemActive } from '@/lib/admin/nav'

export function AdminNav({
  orientation = 'vertical',
}: {
  orientation?: 'vertical' | 'horizontal'
}) {
  const pathname = usePathname()
  const vertical = orientation === 'vertical'

  return (
    <nav
      aria-label="后台导航"
      className={
        vertical
          ? 'flex flex-col gap-1 px-3'
          : 'flex gap-1 overflow-x-auto px-4 pb-3'
      }
    >
      {ADMIN_NAV.map((item) => {
        const active = isNavItemActive(item.href, pathname)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={
              'whitespace-nowrap px-3 py-2 text-meta uppercase tracking-[0.16em] transition-colors duration-200 ' +
              (vertical ? 'font-mono ' : 'font-mono ') +
              (active
                ? 'bg-surface-2 text-ink'
                : 'text-muted-foreground hover:text-ink')
            }
          >
            <span className="font-sans text-body normal-case tracking-normal">
              {item.zh}
            </span>
            <span className="ml-3 text-meta text-muted-foreground">
              {item.en}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}