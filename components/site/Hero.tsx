'use client'

import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toSelfHostedVideo } from '@/lib/media/self-hosted'
import type { PublicProjectCard } from '@/server/queries/public'
import { CrossfadeImage } from './CrossfadeImage'
import styles from './Hero.module.css'

type Slide = Pick<PublicProjectCard, 'slug' | 'title' | 'coverImageUrl' | 'posterUrl' | 'coverVideoUrl'>

type HeroProps = {
  name: string
  role: string
  tagline: string
  mediaUrl?: string | null
  mediaType?: 'image' | 'video' | null
  posterUrl?: string | null
  projects?: Slide[]
}

function counter(n: number) {
  return String(n).padStart(2, '0')
}

export function Hero({
  name, role, tagline, mediaUrl, mediaType, posterUrl, projects = [],
}: HeroProps) {
  const [index, setIndex] = useState(0)
  // 后台的独立主视觉不冒充某个作品的封面，放在轮播末尾。
  const showIntro = mediaUrl && mediaType && !projects.some((project) =>
    [project.coverVideoUrl, project.coverImageUrl, project.posterUrl].includes(mediaUrl),
  )
  const count = Math.max(1, projects.length + (showIntro ? 1 : 0))
  const current = index % count
  const project = projects[current]
  const image = project
    ? project.coverImageUrl || project.posterUrl
    : mediaType === 'image' ? mediaUrl : null
  const video = project
    ? (!image && project.coverVideoUrl)
    : mediaType === 'video' && mediaUrl
  const shift = (delta: number) => setIndex((old) => (old + delta + count) % count)

  return (
    <section
      className={styles.hero}
      aria-label="作品轮播"
      onKeyDown={(event) => {
        if (event.target instanceof HTMLVideoElement) return
        if (event.key === 'ArrowLeft') shift(-1)
        if (event.key === 'ArrowRight') shift(1)
      }}
    >
      {image ? (
        <CrossfadeImage
          src={image}
          alt=""
          fetchPriority="high"
          sizes="(max-width: 1516px) 95vw, 1430px"
        />
      ) : video ? (
        <video
          key={video}
          src={toSelfHostedVideo(video)}
          poster={project ? undefined : posterUrl || undefined}
          controls={!project}
          playsInline
          muted
          preload="metadata"
          controlsList="nodownload"
          disablePictureInPicture
          className="h-full w-full object-cover"
        />
      ) : null}

      <div className={styles.overlay} data-controls={!!video && !project}>
        <div aria-live="polite" aria-atomic="true" className={styles.caption}>
          {project ? (
            <>
              <h1 className="sr-only">{name} · {role || '作品集'}</h1>
              <Link href={`/work/${project.slug}`} className={styles.title}>
                {project.coverVideoUrl && (
                  <span className={styles.play}><Play aria-hidden fill="currentColor" strokeWidth={0} /></span>
                )}
                <span key={project.slug}>{project.title}</span>
              </Link>
            </>
          ) : (
            <div className={styles.intro}>
              {role && <p>{role}</p>}
              <h1 className="text-hero font-display">{name}</h1>
              {tagline && <p>{tagline}</p>}
              <Link href="/work">查看作品 →</Link>
            </div>
          )}
        </div>
        {count > 1 && (
          <div className={styles.controls}>
            <span>{counter(current + 1)} / {counter(count)}</span>
            <button type="button" aria-label="上一个画面" onClick={() => shift(-1)}>
              <ArrowLeft aria-hidden size={28} strokeWidth={1.5} />
            </button>
            <button type="button" aria-label="下一个画面" onClick={() => shift(1)}>
              <ArrowRight aria-hidden size={28} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
