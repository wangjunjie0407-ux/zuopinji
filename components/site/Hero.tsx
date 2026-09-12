import Image from 'next/image'
import Link from 'next/link'
import { toSelfHostedVideo } from '@/lib/media/self-hosted'

export function Hero({
  name,
  role,
  tagline,
  mediaUrl,
  mediaType,
  posterUrl,
}: {
  name: string
  role: string
  tagline: string
  mediaUrl?: string | null
  mediaType?: 'image' | 'video' | null
  posterUrl?: string | null
}) {
  const hasMedia = Boolean(mediaUrl && mediaType)

  return (
    <section className="relative flex min-h-[88svh] flex-col justify-end overflow-hidden px-6 pb-16 md:px-10 md:pb-24">
      {hasMedia ? (
        <div aria-hidden className="absolute inset-0">
          {mediaType === 'video' ? (
            <video
              src={toSelfHostedVideo(mediaUrl) as string}
              poster={posterUrl ?? undefined}
              autoPlay
              muted
              loop
              playsInline
              controlsList="nodownload"
              disablePictureInPicture
              className="h-full w-full object-cover opacity-60"
            />
          ) : (
            <Image
              src={mediaUrl as string}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover opacity-60"
              draggable={false}
            />
          )}
          {/* 底部压暗：保证文字压在画面上仍然清晰 */}
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-transparent" />
        </div>
      ) : (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 70% at 50% -10%, rgba(242,240,234,0.07) 0%, rgba(11,11,11,0) 55%)',
          }}
        />
      )}

      <div className="relative z-10 mx-auto w-full max-w-[1600px]">
        <p className="hero-line text-meta font-mono uppercase tracking-[0.3em] text-brand" style={{ animationDelay: '0ms' }}>{role}</p>

        <h1 className="hero-line mt-6 font-display text-hero leading-[0.95] tracking-[-0.02em] text-ink" style={{ animationDelay: '120ms' }}>
          {name}
        </h1>

        <p className="hero-line mt-8 max-w-2xl text-body leading-relaxed text-muted-foreground" style={{ animationDelay: '260ms' }}>
          {tagline}
        </p>

        <div className="hero-line mt-12 flex flex-wrap gap-4" style={{ animationDelay: '400ms' }}>
          <Link
            href="/work"
            className="cursor-pointer bg-ink px-7 py-4 text-meta font-mono uppercase tracking-[0.26em] text-bg transition-colors duration-200 hover:bg-brand"
          >
            查看作品
          </Link>
          <Link
            href="/about"
            className="cursor-pointer border border-line px-7 py-4 text-meta font-mono uppercase tracking-[0.26em] text-muted-foreground transition-colors duration-200 hover:border-ink hover:text-ink"
          >
            关于我
          </Link>
        </div>
      </div>
    </section>
  )
}