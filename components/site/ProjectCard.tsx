'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { toSelfHostedVideo } from '@/lib/media/self-hosted'
import type { PublicProjectCard } from '@/server/queries/public'

/**
 * 作品卡片。
 *
 * 预览方式按设备能力分两种：
 *   有悬停能力（鼠标）：鼠标移入时用预览视频替换静帧。
 *   没有悬停能力（手机 / 平板）：卡片滑到屏幕中间时自动静音播放，滑出去就停。
 *
 * 手机自动播放必须同时满足：muted、playsInline、用户没开省流模式；
 * 另外尊重「减少动效」的系统设置 —— 那是用户明确的意愿，不该被自动播放覆盖。
 *
 * 视频只在需要时挂载：滑出视口即卸载，避免在后台持续下载与解码。
 */
export function ProjectCard({
  project,
  index,
}: {
  project: PublicProjectCard
  index: number
}) {
  const [hovering, setHovering] = useState(false)
  const [inView, setInView] = useState(false)
  const frameRef = useRef<HTMLDivElement>(null)

  // 只有「没有悬停能力、没开减少动效、没开省流」的设备才走视口自动播放。
  // 惰性初始化而不是放进 effect：首屏渲染时 inView 与 hovering 都是 false，
  // 这个值不会影响 DOM，因此不存在水合不一致的问题。
  const [viewportMode] = useState(() => {
    if (typeof window === 'undefined') return false
    const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    return !hoverCapable && !reduced && !connection?.saveData
  })

  const cover = project.coverImageUrl ?? project.posterUrl
  const preview = toSelfHostedVideo(project.coverVideoUrl)
  const meta = [project.categoryName, project.year].filter(Boolean).join(' · ')


  // 滑到屏幕中间才播：收缩观察区域，并要求卡片大部分可见
  useEffect(() => {
    if (!viewportMode || !preview) return
    const element = frameRef.current
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setInView(entry.isIntersecting)
      },
      { threshold: 0.6, rootMargin: '-12% 0px -12% 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [viewportMode, preview])

  const playing = Boolean(preview) && (viewportMode ? inView : hovering)

  return (
    <Link
      href={`/work/${project.slug}`}
      className="group block"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div
        ref={frameRef}
        className="relative aspect-video w-full overflow-hidden border border-line bg-surface transition-colors duration-500 group-hover:border-ink/25"
      >
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            sizes="(max-width: 1600px) 100vw, 1600px"
            className={
              'object-cover transition-all duration-700 ease-out group-hover:scale-[1.03] ' +
              (playing ? 'opacity-0' : 'opacity-100')
            }
            draggable={false}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            暂无封面
          </div>
        )}

        {playing && preview ? (
          <video
            src={preview}
            poster={cover ?? undefined}
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            controlsList="nodownload"
            disablePictureInPicture
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}

        {/* 有动态预览的作品给一个极轻的提示，告诉访客这里可以看镜头运动 */}
        {preview ? (
          <span
            aria-hidden
            className="pointer-events-none absolute right-5 top-4 text-meta leading-none text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          >
            ▶
          </span>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <span className="text-meta font-mono tracking-[0.2em] text-brand">
          {String(index + 1).padStart(2, '0')}
        </span>
        <h3 className="min-w-0 flex-1 font-display text-[clamp(26px,2.6vw,40px)] leading-tight text-ink transition-colors duration-200 group-hover:text-muted-foreground">
          {project.title}
        </h3>
        {meta ? (
          <span className="text-meta font-mono uppercase tracking-[0.22em] text-muted-foreground">
            {meta}
          </span>
        ) : null}
      </div>
    </Link>
  )
}