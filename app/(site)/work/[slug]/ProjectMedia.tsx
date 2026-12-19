'use client'

import { Play } from 'lucide-react'
import Image from 'next/image'
import { useRef, useState, type ReactNode } from 'react'
import { CrossfadeImage } from '@/components/site/CrossfadeImage'
import type { VideoData } from '@/lib/blocks/types'
import { toSelfHostedVideo } from '@/lib/media/self-hosted'
import styles from './detail.module.css'

type Props = {
  title: string
  video?: Pick<VideoData, 'url' | 'loop' | 'caption'>
  stills: string[]
  children: ReactNode
}

export function ProjectMedia({ title, video, stills, children }: Props) {
  const player = useRef<HTMLVideoElement>(null)
  const [selected, setSelected] = useState(0)
  const [watching, setWatching] = useState(false)
  const [failed, setFailed] = useState(false)
  const still = stills[selected]

  function showStill(index: number) {
    if (watching) player.current?.pause()
    setWatching(false)
    setSelected(index)
  }

  async function play() {
    if (!player.current) return
    setWatching(true)
    setFailed(false)
    try {
      await player.current.play()
    } catch (error) {
      // 切换剧照会主动中断尚未开始的播放。
      if (error instanceof DOMException && error.name === 'AbortError') return
      setWatching(false)
      setFailed(true)
    }
  }

  return (
    <>
      {video || still ? (
        <figure>
          <div className={watching ? styles.watching : styles.preview}>
            {video && (
              <video
                ref={player}
                src={toSelfHostedVideo(video.url)}
                aria-label={title}
                controls={watching}
                controlsList="nodownload"
                draggable={false}
                disablePictureInPicture
                playsInline
                loop={video.loop}
                preload={stills.length ? 'none' : 'metadata'}
              />
            )}
            {!watching && still && (
              <CrossfadeImage
                src={still}
                alt={`${title} · 画面 ${selected + 1}`}
                sizes="(max-width: 1516px) 94vw, 1430px"
              />
            )}
            {!watching && video && (
              <button
                className={styles.play}
                type="button"
                aria-label={`播放《${title}》`}
                onClick={play}
              >
                <Play aria-hidden="true" fill="currentColor" strokeWidth={0} />
              </button>
            )}
          </div>
          {video?.caption && <figcaption className={styles.caption}>{video.caption}</figcaption>}
          {failed && <p role="alert" className={styles.caption}>视频暂时无法播放，请重试。</p>}
        </figure>
      ) : null}
      <div className={styles.credits}>
        {children}
        {stills.length > 1 && (
          <div className={styles.stills} role="group" aria-label="画面预览">
            {stills.map((url, index) => (
              <button
                key={url}
                type="button"
                aria-label={`查看画面 ${index + 1}`}
                aria-pressed={!watching && index === selected}
                onClick={() => showStill(index)}
              >
                <Image
                  src={url}
                  alt=""
                  fill
                  sizes="(max-width: 750px) 30vw, 112px"
                  draggable={false}
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
