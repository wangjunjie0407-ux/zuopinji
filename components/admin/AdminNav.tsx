'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ADMIN_NAV, isNavItemActive } from '@/lib/admin/nav'

const base =
  'group relative flex items-center gap-3 py-3 pr-3 pl-4 text-body transition-colors duration-200'
const active = 'text-ink'
const inactive = 'text-muted-foreground hover:text-ink'

/** 激活态左侧的一道细金线：比整块高亮更克制，也和前台的语言一致 */
function ActiveBar() {
  return (
    <span
      aria-hidden
      className="absolute top-1/2 left-0 h-5 w-px -translate-y-1/2 bg-brand"
    />
  )
}

export function AdminNav({
  orientation = 'vertical',
}: {
  orientation?: 'vertical' | 'horizontal'
}) {
  const pathname = usePathname()

  if (orientation === 'horizontal') {
    return (
      <nav aria-label="后台导航" className="flex gap-1 overflow-x-auto px-4 pb-3">
        {ADMIN_NAV.map((item) => {
          const isActive = isNavItemActive(item.href, pathname)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={
                'shrink-0 px-4 py-2 text-meta font-mono uppercase tracking-[0.2em] transition-colors duration-200 ' +
                (isActive ? 'bg-surface-2 text-ink' : 'text-muted-foreground')
              }
            >
              {item.zh}
            </Link>
          )
        })}
      </nav>
    )
  }

  return (
    <nav aria-label="后台导航" className="flex flex-col">
      {ADMIN_NAV.map((item) => {
        const isActive = isNavItemActive(item.href, pathname)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`${base} ${isActive ? active : inactive}`}
          >
            {isActive ? <ActiveBar /> : null}
            <span className="w-16 shrink-0">{item.zh}</span>
            <span className="text-meta font-mono uppercase tracking-[0.2em] opacity-60">
              {item.en}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}