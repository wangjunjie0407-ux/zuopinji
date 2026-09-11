'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import type { PublicProjectCard } from '@/server/queries/public'

/**
 * 作品卡片。
 *
 * 客户端组件只为了一件事：鼠标悬停时用预览视频替换静帧。
 * 这是「hover 动效只在能提升预览价值时才用」的典型场景 ——
 * 静态封面看不出镜头运动，而作品集里镜头运动恰恰是要展示的东西。
 */
export function ProjectCard({
  project,
  index,
}: {
  project: PublicProjectCard
  index: number
}) {
  const [hovering, setHovering] = useState(false)
  const cover = project.coverImageUrl ?? project.posterUrl
  const preview = project.coverVideoUrl

  return (
    <Link
      href={`/work/${project.slug}`}
      className="group block"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface">
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 720px"
            className={
              'object-cover transition-all duration-700 ease-out group-hover:scale-[1.03] ' +
              (hovering && preview ? 'opacity-0' : 'opacity-100')
            }
            draggable={false}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            暂无封面
          </div>
        )}

        {hovering && preview ? (
          <video
            src={preview}
            poster={cover ?? undefined}
            autoPlay
            muted
            loop
            playsInline
            controlsList="nodownload"
            disablePictureInPicture
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
      </div>

      <div className="mt-6 flex items-baseline gap-5">
        <span className="text-meta font-mono tracking-[0.2em] text-brand">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-[clamp(24px,2.4vw,36px)] leading-tight text-ink transition-opacity duration-200 group-hover:opacity-80">
            {project.title}
          </h3>
          <p className="mt-3 text-meta font-mono uppercase tracking-[0.22em] text-muted-foreground">
            {[project.categoryName, project.year].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
    </Link>
  )
}