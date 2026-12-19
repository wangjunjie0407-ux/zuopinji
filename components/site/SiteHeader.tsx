'use client'

import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/work', label: '作品' },
  { href: '/about', label: '关于' },
  { href: '/resume', label: '简历' },
  { href: '/contact', label: '联系' },
]

export function SiteHeader({ name, role }: { name: string; role: string | null }) {
  const path = usePathname()
  return (
    <header className="portfolio-header">
      <Link href="/" className="portfolio-brand">
        <strong>{name}</strong>
        {role && <span>{role}</span>}
      </Link>
      <nav aria-label="站点导航" className="portfolio-tabs">
        {LINKS.map(({ href, label }) => {
          const inSection = path.startsWith(href + '/') || (path === '/' && href === '/work')
          return (
            <Link
              href={href}
              key={href}
              aria-current={path === href ? 'page' : inSection ? 'location' : undefined}
            >
              {label}
              {href === '/contact' && <ArrowUpRight aria-hidden size={18} strokeWidth={1.6} />}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
