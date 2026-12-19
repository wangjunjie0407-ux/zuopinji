'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { toSelfHostedVideo } from '@/lib/media/self-hosted'
import type { PublicProjectCard } from '@/server/queries/public'
import styles from './Works.module.css'

export function ProjectCard({
  project, count = 1, featured = false,
}: {
  project: PublicProjectCard
  count?: number
  featured?: boolean
}) {
  const [phase, setPhase] = useState<'idle' | 'loading' | 'playing' | 'leaving'>('idle')
  const video = useRef<HTMLVideoElement>(null)
  const cover = project.coverImageUrl || project.posterUrl
  const preview = toSelfHostedVideo(project.coverVideoUrl)
  const category = project.categoryName || (preview ? '视频' : '')
  const info = count > 1 ? `${count} 部` : project.year
  const Heading = featured ? 'h3' : 'h2'

  // 淡出途中移回时让 CSS 反向过渡。尚未显现的预览没有过渡，可直接释放。
  useEffect(() => {
    if (phase !== 'leaving') return
    let cancelled = false
    const transitions = video.current?.getAnimations?.() ?? []
    Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
      if (!cancelled) setPhase('idle')
    })
    return () => { cancelled = true }
  }, [phase])

  return (
    <Link
      href={`/work/${project.slug}`}
      className={styles.card}
      onPointerEnter={(event) => {
        if (preview && event.pointerType === 'mouse' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setPhase(phase === 'leaving' ? 'playing' : 'loading')
        }
      }}
      onPointerLeave={() => setPhase(cover && phase === 'playing' ? 'leaving' : 'idle')}
      onPointerCancel={() => setPhase('idle')}
    >
      <div className={styles.cover}>
        {cover && (
          <Image
            src={cover}
            alt=""
            fill
            sizes={featured
              ? '(max-width: 750px) 90vw, (max-width: 1516px) 31vw, 467px'
              : '(max-width: 750px) 90vw, (max-width: 1516px) 47vw, 705px'}
            className="object-cover"
            draggable={false}
          />
        )}
        {preview && (phase !== 'idle' || !cover) ? (
          <video
            key={phase === 'idle' ? 'poster' : 'preview'}
            ref={video}
            src={preview}
            autoPlay={phase !== 'idle'}
            data-preview={cover ? phase : undefined}
            onPlaying={() => { if (phase === 'loading') setPhase('playing') }}
            onError={() => setPhase('idle')}
            preload="metadata"
            muted
            loop
            playsInline
            aria-hidden="true"
            controlsList="nodownload"
            disablePictureInPicture
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        {!preview && !cover && <span>暂无封面</span>}
      </div>
      <div className={styles.caption}>
        <Heading>{project.title}</Heading>
        <p>{featured ? category : [category, info].filter(Boolean).join(' · ')}</p>
      </div>
    </Link>
  )
}
