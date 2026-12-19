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
  videos: Pick<VideoData, 'url' | 'loop' | 'caption' | 'poster'>[]
  episodic: boolean
  stills: string[]
  children: ReactNode
}

export function ProjectMedia({ title, videos, episodic, stills, children }: Props) {
  const player = useRef<HTMLVideoElement>(null)
  const [episode, setEpisode] = useState(0)
  const [portrait, setPortrait] = useState(false)
  const [selected, setSelected] = useState(0)
  const [watching, setWatching] = useState(false)
  const [failed, setFailed] = useState(false)
  const video = videos[episode]
  const hasChoices = videos.length > 1
  const still = hasChoices ? video.poster || stills[0] : stills[selected]
  const episodeName = episodic ? video.caption : ''

  function switchEpisode(index: number) {
    if (index === episode) return
    if (watching) player.current?.pause()
    setWatching(false)
    setFailed(false)
    setPortrait(false)
    setEpisode(index)
  }

  function showStill(index: number) {
    if (watching) player.current?.pause()
    setWatching(false)
    setSelected(index)
  }

  async function play() {
    const active = player.current
    if (!active) return
    setWatching(true)
    setFailed(false)
    try {
      await active.play()
    } catch (error) {
      if (active !== player.current) return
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
          {hasChoices && (
            <div className={styles.episodes} role="group" aria-label="选集">
              {videos.map((item, index) => (
                <button
                  key={item.caption}
                  type="button"
                  aria-pressed={episode === index}
                  onClick={() => switchEpisode(index)}
                >
                  {item.caption}
                </button>
              ))}
            </div>
          )}
          <div key={episode} className={watching ? styles.watching : styles.preview} data-portrait={portrait}>
            {video && (
              <video
                ref={player}
                src={toSelfHostedVideo(video.url)}
                aria-label={episodeName ? `${title} · ${episodeName}` : title}
                onLoadedMetadata={({ currentTarget }) => {
                  if (episodic) setPortrait(currentTarget.videoHeight > currentTarget.videoWidth)
                }}
                controls={watching}
                controlsList="nodownload"
                draggable={false}
                disablePictureInPicture
                playsInline
                loop={video.loop}
                preload={still ? 'none' : 'metadata'}
              />
            )}
            {!watching && still && (
              <CrossfadeImage
                src={still}
                alt={hasChoices ? `${title} · ${episodeName} 封面` : `${title} · 画面 ${selected + 1}`}
                sizes="(max-width: 1516px) 94vw, 1430px"
              />
            )}
            {!watching && video && (
              <button
                className={styles.play}
                type="button"
                aria-label={`播放《${title}》${episodeName ?? ''}`}
                onClick={play}
              >
                <Play aria-hidden="true" fill="currentColor" strokeWidth={0} />
              </button>
            )}
          </div>
          {!hasChoices && video?.caption && <figcaption className={styles.caption}>{video.caption}</figcaption>}
          {failed && <p role="alert" className={styles.caption}>视频暂时无法播放，请重试。</p>}
        </figure>
      ) : null}
      <div className={styles.credits}>
        {children}
        {!hasChoices && stills.length > 1 && (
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
