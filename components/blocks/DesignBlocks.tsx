import Image from 'next/image'
import type {
  CharacterDesignData,
  ImageTextData,
  SceneDesignData,
  StoryboardData,
} from '@/lib/blocks/types'

export function ImageTextBlock({ data }: { data: ImageTextData }) {
  const imageFirst = data.imageSide === 'left'
  return (
    <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
      <div className={imageFirst ? 'md:order-1' : 'md:order-2'}>
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
          <Image
            src={data.image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 700px"
            className="object-cover"
            draggable={false}
          />
        </div>
      </div>
      <div className={imageFirst ? 'md:order-2' : 'md:order-1'}>
        {data.title ? (
          <h3 className="font-display text-project leading-[1.2] text-ink">{data.title}</h3>
        ) : null}
        <p className="mt-6 max-w-[58ch] whitespace-pre-line text-body leading-[1.95] text-muted-foreground">
          {data.body}
        </p>
      </div>
    </div>
  )
}

export function StoryboardBlock({ data }: { data: StoryboardData }) {
  const items = (
    <>
      {data.items.map((item, index) => (
        <li
          key={`${item.shotNo}-${index}`}
          className={data.layout === 'strip' ? 'w-[78vw] shrink-0 snap-start sm:w-[360px]' : ''}
        >
          <figure>
            <div className="relative aspect-video w-full overflow-hidden bg-surface">
              <Image
                src={item.image}
                alt={item.description ?? ''}
                fill
                sizes="(max-width: 768px) 80vw, 420px"
                className="object-cover"
                draggable={false}
              />
            </div>
            <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-meta font-mono tracking-[0.2em] text-brand">
                {item.shotNo}
              </span>
              {item.description ? (
                <span className="text-meta leading-relaxed text-muted-foreground">
                  {item.description}
                </span>
              ) : null}
              {item.duration ? (
                <span className="text-meta font-mono text-muted-foreground">
                  {item.duration}
                </span>
              ) : null}
            </figcaption>
          </figure>
        </li>
      ))}
    </>
  )

  if (data.layout === 'strip') {
    return (
      <ul className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4">{items}</ul>
    )
  }

  return <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{items}</ul>
}

export function CharacterDesignBlock({ data }: { data: CharacterDesignData }) {
  return (
    <ul className="grid gap-14 lg:grid-cols-2">
      {data.items.map((item, index) => (
        <li key={`${item.name}-${index}`}>
          <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface">
              <Image
                src={item.image}
                alt={item.name}
                fill
                sizes="(max-width: 640px) 100vw, 240px"
                className="object-cover"
                draggable={false}
              />
            </div>
            <div>
              <h3 className="font-display text-[clamp(22px,2vw,30px)] text-ink">
                {item.name}
              </h3>
              {item.description ? (
                <p className="mt-4 whitespace-pre-line text-body leading-[1.9] text-muted-foreground">
                  {item.description}
                </p>
              ) : null}
            </div>
          </div>

          {item.turnaround.length > 0 ? (
            <ul className="mt-6 flex gap-4 overflow-x-auto pb-2">
              {item.turnaround.map((url, turnIndex) => (
                <li
                  key={`${url}-${turnIndex}`}
                  className="relative h-32 w-24 shrink-0 overflow-hidden bg-surface"
                >
                  <Image
                    src={url}
                    alt={`${item.name} 转面图 ${turnIndex + 1}`}
                    fill
                    sizes="120px"
                    className="object-cover"
                    draggable={false}
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export function SceneDesignBlock({ data }: { data: SceneDesignData }) {
  return (
    <ul className="grid gap-12 lg:grid-cols-2">
      {data.items.map((item, index) => (
        <li key={`${item.name}-${index}`}>
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface">
            <Image
              src={item.image}
              alt={item.name}
              fill
              sizes="(max-width: 1024px) 100vw, 700px"
              className="object-cover"
              draggable={false}
            />
          </div>
          <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <h3 className="font-display text-[clamp(22px,2vw,30px)] text-ink">
              {item.name}
            </h3>
            {item.mood ? (
              <span className="text-meta font-mono uppercase tracking-[0.24em] text-brand">
                {item.mood}
              </span>
            ) : null}
          </div>
          {item.description ? (
            <p className="mt-4 whitespace-pre-line text-body leading-[1.9] text-muted-foreground">
              {item.description}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  )
}