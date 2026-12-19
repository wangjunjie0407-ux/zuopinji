import type { Metadata } from 'next'
import Link from 'next/link'
import { ProjectCard } from '@/components/site/ProjectCard'
import styles from '@/components/site/Works.module.css'
import { groupProjects } from '@/lib/site/project-groups'
import { listPublicProjects } from '@/server/queries/public'
import { getSiteSettings } from '@/server/queries/site'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return { title: `作品 · ${settings.siteTitle}` }
}

export default async function WorkPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const [projects, { category }] = await Promise.all([listPublicProjects(), searchParams])
  const categories = [...new Set(projects.flatMap((p) => p.categoryName ? [p.categoryName] : []))]
  const active = category && categories.includes(category) ? category : ''
  // 先按系列归组，避免同名作品中尚未分类的一集在筛选后丢失。
  const groups = groupProjects(projects).filter((group) =>
    !active || group.some((project) => project.categoryName === active),
  )

  return (
    <>
      <div className={styles.heading}>
        <h1>全部作品</h1>
        {categories.length > 1 && (
          <nav aria-label="作品分类" className={`portfolio-tabs ${styles.filters}`}>
            {['', ...categories].map((name) => (
              <Link
                key={name}
                href={name ? `/work?category=${encodeURIComponent(name)}` : '/work'}
                aria-current={name === active ? 'page' : undefined}
              >
                {name || '全部'}
              </Link>
            ))}
          </nav>
        )}
      </div>
      {groups.length ? (
        <ul key={active} className={styles.gallery}>
          {groups.map((group) => {
            const first = group.find((project) => project.categoryName === active) ?? group[0]
            return <li key={first.id}><ProjectCard project={first} count={group.length} /></li>
          })}
        </ul>
      ) : <p className="text-muted-foreground">这里还没有发布的作品。</p>}
    </>
  )
}
