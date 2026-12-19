import Link from 'next/link'
import type { HomepageSectionView } from '@/server/queries/public'

const links: Record<string, { href: string; label: string }> = {
  workflow: { href: '/about#workflow', label: '创作流程' },
  about_preview: { href: '/about', label: '关于我' },
  skills: { href: '/about#skills', label: '技能与工具' },
  contact: { href: '/contact', label: '联系我' },
}

export function SiteFooter({ sections }: { sections: HomepageSectionView[] }) {
  return (
    <footer className="portfolio-footer">
      <p>© {new Date().getFullYear()}　站内作品仅供浏览</p>
      <nav aria-label="更多信息">
        {sections.map(({ key, title, subtitle }) => {
          const link = links[key]
          return link ? (
            <Link key={key} href={link.href} title={subtitle || undefined}>
              {title || link.label}
            </Link>
          ) : null
        })}
      </nav>
    </footer>
  )
}
