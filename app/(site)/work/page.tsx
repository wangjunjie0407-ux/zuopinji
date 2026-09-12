import type { Metadata } from 'next'
import Link from 'next/link'
import { ProjectCard } from '@/components/site/ProjectCard'
import { revealDelay } from '@/lib/reveal'
import { listPublicProjects } from '@/server/queries/public-content'
import { getSiteSettings } from '@/server/queries/public-content'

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
  const [projects, params] = await Promise.all([listPublicProjects(), searchParams])
  const categories = [...new Set(projects.map((p) => p.categoryName).filter(Boolean))] as string[]
  const active = params.category ?? null
  const visible = active ? projects.filter((p) => p.categoryName === active) : projects

  return (
    <div className="mx-auto max-w-[1600px] px-6 py-section-sm md:px-10">
      <p className="text-meta font-mono uppercase tracking-[0.3em] text-brand">Work</p>
      <h1 className="mt-5 font-display text-section leading-[1.08] text-ink">作品</h1>

      {categories.length > 1 ? (
        <ul className="mt-12 flex flex-wrap gap-3">
          <li>
            <Link
              href="/work"
              className={
                'block px-4 py-2 text-meta font-mono uppercase tracking-[0.22em] transition-colors duration-200 ' +
                (active === null
                  ? 'bg-ink text-bg'
                  : 'border border-line text-muted-foreground hover:border-ink hover:text-ink')
              }
            >
              全部
            </Link>
          </li>
          {categories.map((category) => (
            <li key={category}>
              <Link
                href={`/work?category=${encodeURIComponent(category)}`}
                className={
                  'block px-4 py-2 text-meta font-mono uppercase tracking-[0.22em] transition-colors duration-200 ' +
                  (active === category
                    ? 'bg-ink text-bg'
                    : 'border border-line text-muted-foreground hover:border-ink hover:text-ink')
                }
              >
                {category}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {visible.length === 0 ? (
        <p className="mt-20 text-body text-muted-foreground">
          这里还没有发布的作品。
        </p>
      ) : (
        <ul className="mt-20 grid gap-x-8 gap-y-20 md:grid-cols-2">
          {visible.map((project, index) => (
            <li key={project.id} data-reveal style={revealDelay(index, 80)}>
              <ProjectCard project={project} index={index} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}