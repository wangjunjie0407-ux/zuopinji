import Link from 'next/link'

const LINKS = [
  { href: '/work', label: '作品' },
  { href: '/about', label: '关于' },
  { href: '/resume', label: '简历' },
  { href: '/contact', label: '联系' },
]

export function SiteHeader({ siteTitle }: { siteTitle: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-5 md:px-10">
        <Link
          href="/"
          className="font-display text-[19px] tracking-tight text-ink transition-opacity duration-200 hover:opacity-70"
        >
          {siteTitle}
        </Link>

        <nav aria-label="站点导航" className="flex gap-6 md:gap-9">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-meta font-mono uppercase tracking-[0.26em] text-muted-foreground transition-colors duration-200 hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}