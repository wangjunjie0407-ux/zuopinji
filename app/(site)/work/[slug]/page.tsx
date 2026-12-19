import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { BlockRenderer } from '@/components/blocks/registry'
import { groupProjects } from '@/lib/site/project-groups'
import {
  getPublicProjectBySlug,
  listPublicProjects,
  type PublicProjectDetail,
} from '@/server/queries/public'
import { getSiteSettings } from '@/server/queries/site'
import { ProjectMedia } from './ProjectMedia'
import styles from './detail.module.css'

export const dynamic = 'force-dynamic'

const getProject = cache(getPublicProjectBySlug)

// 只将明确标注集号的两部正片合并选集，访谈、花絮等视频仍在原位置展示。
function getShowcase(project: PublicProjectDetail) {
  const [film, second] = project.blocks.filter((block) => block.type === 'video')
  const episodeLabel = /^第 \d+ 集$/
  const episodic = episodeLabel.test(film?.data.caption ?? '')
  const nextEpisode = episodic && episodeLabel.test(second?.data.caption ?? '')
    && film.data.caption !== second.data.caption ? second : undefined
  const video =
    film?.data ?? (project.coverVideoUrl ? { url: project.coverVideoUrl, loop: false } : undefined)
  const frames = project.stills ?? []
  const original = film?.data.poster ?? project.posterUrl
  const sameFilm = video?.url === project.coverVideoUrl && original === project.posterUrl
  const stills = new Set<string>()
  const images = frames.length && sameFilm
    ? [...frames.slice(1), frames[0]]
    : [original, project.coverImageUrl, project.posterUrl]
  for (const url of images) {
    if (url) stills.add(url)
  }
  // 缩略图只做快速预览，图集的完整内容和说明仍由原模块呈现。
  const maxStills = 3
  for (const block of project.blocks) {
    if (stills.size >= maxStills) break
    if (block.type === 'image') stills.add(block.data.url)
    if (block.type === 'gallery') {
      for (const item of block.data.items) {
        stills.add(item.url)
        if (stills.size >= maxStills) break
      }
    }
  }

  return {
    videos: nextEpisode ? [film.data, nextEpisode.data] : video ? [video] : [],
    episodic,
    stills: [...stills],
    blocks: project.blocks.filter((block) => block !== film && block !== nextEpisode),
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [project, settings] = await Promise.all([
    getProject(slug),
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
  const [project, projects] = await Promise.all([getProject(slug), listPublicProjects()])
  if (!project) notFound()

  const groups = groupProjects(projects)
  const index = groups.findIndex((group) => group.some((item) => item.slug === slug))
  const series = groups[index] ?? []
  const previous = groups[index - 1]?.[0]
  const next = index >= 0 ? groups[index + 1]?.[0] : null
  const { videos, episodic, stills, blocks } = getShowcase(project)

  const meta = [
    project.categoryName,
    project.year,
    project.client ? `客户：${project.client}` : null,
  ].filter(Boolean)

  return (
    <article className={styles.detail}>
      <Link href="/work" className={styles.back}>
        <ArrowLeft aria-hidden="true" size={19} strokeWidth={1.6} />
        全部作品
      </Link>
      <header className={styles.heading}>
        <div>
          <h1>{project.title}</h1>
          {project.subtitle && <p>{project.subtitle}</p>}
        </div>
        {meta.length > 0 && <p>{meta.join(' · ')}</p>}
      </header>

      <ProjectMedia key={project.id} title={project.title} videos={videos} episodic={episodic} stills={stills}>
        <div className={styles.info}>
          {series.length > 1 && (
            <nav className={styles.series} aria-label="同名作品">
              {series.map((item, i) => (
                <Link
                  key={item.id}
                  href={`/work/${item.slug}`}
                  aria-current={item.slug === slug ? 'page' : undefined}
                >
                  作品 {String(i + 1).padStart(2, '0')}
                </Link>
              ))}
            </nav>
          )}
          {project.role.length > 0 && (
            <dl>
              <dt>我的角色</dt>
              <dd>{project.role.join('、')}</dd>
            </dl>
          )}
          {project.tools.length > 0 && (
            <dl>
              <dt>使用工具</dt>
              <dd>{project.tools.join('、')}</dd>
            </dl>
          )}
        </div>
      </ProjectMedia>

      {project.summary && <p className={styles.summary}>{project.summary}</p>}
      {blocks.length > 0 && (
        <div className="my-12 md:my-20">
          <BlockRenderer blocks={blocks} />
        </div>
      )}
      {(previous || next) && (
        <nav className={styles.neighbours} aria-label="继续浏览">
          {previous && (
            <Link href={`/work/${previous.slug}`}>
              <ArrowLeft aria-hidden="true" size={21} strokeWidth={1.6} />
              <span>上一个作品</span>
              <b>{previous.title}</b>
            </Link>
          )}
          {next && (
            <Link href={`/work/${next.slug}`} className={styles.next}>
              <span>下一个作品</span>
              <b>{next.title}</b>
              <ArrowRight aria-hidden="true" size={21} strokeWidth={1.6} />
            </Link>
          )}
        </nav>
      )}
    </article>
  )
}
