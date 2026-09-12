import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BlockRenderer } from '@/components/blocks/registry'
import { getProjectNeighbours, getPublicProjectBySlug } from '@/server/queries/public-content'
import { getSiteSettings } from '@/server/queries/public-content'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [project, settings] = await Promise.all([
    getPublicProjectBySlug(slug),
    getSiteSettings(),
  ])
  if (!project) return { title: `未找到 · ${settings.siteTitle}` }

  return {
    title: `${project.title} · ${settings.siteTitle}`,
    description: project.summary ?? undefined,
    openGraph: project.coverImageUrl ? { images: [project.coverImageUrl] } : undefined,
  }
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const project = await getPublicProjectBySlug(slug)
  if (!project) notFound()

  const { previous, next } = await getProjectNeighbours(slug)

  const meta = [
    project.categoryName,
    project.year,
    project.client ? `客户：${project.client}` : null,
  ].filter(Boolean) as string[]

  return (
    <article>
      {/* 封面 */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface" data-reveal data-reveal-media>
        {project.coverImageUrl ? (
          <Image
            src={project.coverImageUrl}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
            draggable={false}
          />
        ) : null}
      </div>

      <header className="mx-auto max-w-[1600px] px-6 pt-16 md:px-10 md:pt-24">
        <h1 className="font-display text-[clamp(40px,6vw,110px)] leading-[1.02] tracking-[-0.02em] text-ink" data-reveal>
          {project.title}
        </h1>
        {project.subtitle ? (
          <p className="mt-6 max-w-[52ch] text-body leading-relaxed text-muted-foreground">
            {project.subtitle}
          </p>
        ) : null}

        {meta.length > 0 ? (
          <p className="mt-8 text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            {meta.join(' · ')}
          </p>
        ) : null}

        <dl className="mt-14 grid gap-px border border-line bg-line sm:grid-cols-2" data-reveal>
          {project.role.length > 0 ? (
            <div className="bg-bg px-6 py-6">
              <dt className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                我的角色
              </dt>
              <dd className="mt-3 text-body text-ink">{project.role.join(' · ')}</dd>
            </div>
          ) : null}
          {project.tools.length > 0 ? (
            <div className="bg-bg px-6 py-6">
              <dt className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                使用工具
              </dt>
              <dd className="mt-3 text-body text-ink">{project.tools.join(' · ')}</dd>
            </div>
          ) : null}
        </dl>

        {project.summary ? (
          <p data-reveal className="mt-12 max-w-[62ch] whitespace-pre-line text-body leading-[1.95] text-muted-foreground">
            {project.summary}
          </p>
        ) : null}
      </header>

      <div className="mx-auto max-w-[1600px] px-6 py-section-sm md:px-10">
        <BlockRenderer blocks={project.blocks} />
      </div>

      {/* 继续浏览 */}
      {previous || next ? (
        <nav className="mx-auto max-w-[1600px] border-t border-line px-6 py-section-sm md:px-10">
          <div className="grid gap-10 sm:grid-cols-2">
            <div>
              {previous ? (
                <Link href={`/work/${previous.slug}`} className="group block">
                  <span className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                    ← 上一个
                  </span>
                  <span className="mt-3 block font-display text-[clamp(22px,2.2vw,32px)] text-ink transition-opacity duration-200 group-hover:opacity-70">
                    {previous.title}
                  </span>
                </Link>
              ) : null}
            </div>
            <div className="sm:text-right">
              {next ? (
                <Link href={`/work/${next.slug}`} className="group block">
                  <span className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                    下一个 →
                  </span>
                  <span className="mt-3 block font-display text-[clamp(22px,2.2vw,32px)] text-ink transition-opacity duration-200 group-hover:opacity-70">
                    {next.title}
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        </nav>
      ) : null}
    </article>
  )
}