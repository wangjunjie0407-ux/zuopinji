import Image from 'next/image'
import { toSelfHostedVideo } from '@/lib/media/self-hosted'
import type {
  BeforeAfterData,
  GalleryData,
  ImageData,
  VideoData,
} from '@/lib/blocks/types'

function Caption({ text }: { text?: string | null }) {
  if (!text) return null
  return (
    <figcaption className="mt-4 max-w-[62ch] text-meta leading-relaxed text-muted-foreground">
      {text}
    </figcaption>
  )
}

export function ImageBlock({ data }: { data: ImageData }) {
  const ratioMap: Record<string, string | undefined> = {
    auto: undefined,
    '16:9': '16 / 9',
    '3:2': '3 / 2',
    '4:5': '4 / 5',
    '9:16': '9 / 16',
  }
  const aspectRatio = ratioMap[data.ratio]

  return (
    <figure>
      {aspectRatio ? (
        <div className="relative w-full overflow-hidden bg-surface" style={{ aspectRatio }}>
          <Image
            src={data.url}
            alt={data.alt ?? ''}
            fill
            sizes="(max-width: 768px) 100vw, 1400px"
            className="object-cover"
            draggable={false}
          />
        </div>
      ) : (
        <Image
          src={data.url}
          alt={data.alt ?? ''}
          width={1800}
          height={1013}
          sizes="(max-width: 768px) 100vw, 1400px"
          className="h-auto w-full bg-surface"
          draggable={false}
        />
      )}
      <Caption text={data.caption} />
    </figure>
  )
}

export function GalleryBlock({ data }: { data: GalleryData }) {
  const columnClass =
    data.columns === 2
      ? 'sm:grid-cols-2'
      : data.columns === 4
        ? 'sm:grid-cols-2 lg:grid-cols-4'
        : 'sm:grid-cols-2 lg:grid-cols-3'

  return (
    <ul className={`grid gap-6 ${columnClass}`}>
      {data.items.map((item, index) => (
        <li key={`${item.url}-${index}`}>
          <figure>
            <div className="relative aspect-[3/2] w-full overflow-hidden bg-surface">
              <Image
                src={item.url}
                alt={item.alt ?? ''}
                fill
                sizes="(max-width: 768px) 100vw, 640px"
                className="object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                draggable={false}
              />
            </div>
            <Caption text={item.caption} />
          </figure>
        </li>
      ))}
    </ul>
  )
}

export function VideoBlock({ data }: { data: VideoData }) {
  return (
    <figure>
      <div className="relative w-full overflow-hidden bg-bg">
        <video
          src={toSelfHostedVideo(data.url)}
          poster={data.poster}
          controls
          controlsList="nodownload"
          disablePictureInPicture
          playsInline
          muted={data.autoplay}
          autoPlay={data.autoplay}
          loop={data.loop}
          preload="metadata"
          className="h-auto w-full"
        />
      </div>
      <Caption text={data.caption} />
    </figure>
  )
}

export function BeforeAfterBlock({ data }: { data: BeforeAfterData }) {
  return (
    <div>
      <div className="grid gap-6 sm:grid-cols-2">
        {[
          { src: data.before, label: '调整前' },
          { src: data.after, label: '最终版' },
        ].map((item) => (
          <figure key={item.label}>
            <div className="relative aspect-[3/2] w-full overflow-hidden bg-surface">
              <Image
                src={item.src}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 700px"
                className="object-cover"
                draggable={false}
              />
            </div>
            <figcaption className="mt-3 text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
              {item.label}
            </figcaption>
          </figure>
        ))}
      </div>
      {data.label ? (
        <p className="mt-5 max-w-[62ch] text-body text-muted-foreground">{data.label}</p>
      ) : null}
    </div>
  )
}