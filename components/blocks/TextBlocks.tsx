import type {
  DividerData,
  HeadingData,
  QuoteData,
  TextData,
} from '@/lib/blocks/types'

export function HeadingBlock({ data }: { data: HeadingData }) {
  if (data.level === 2) {
    return (
      <h2 className="font-display text-section leading-[1.1] text-ink">{data.text}</h2>
    )
  }
  if (data.level === 3) {
    return (
      <h3 className="font-display text-project leading-[1.15] text-ink">{data.text}</h3>
    )
  }
  return (
    <h4 className="text-meta font-mono uppercase tracking-[0.28em] text-muted-foreground">
      {data.text}
    </h4>
  )
}

export function TextBlock({ data }: { data: TextData }) {
  return (
    <p className="max-w-[62ch] whitespace-pre-line text-body leading-[1.95] text-muted-foreground">
      {data.body}
    </p>
  )
}

export function QuoteBlock({ data }: { data: QuoteData }) {
  return (
    <blockquote className="border-l border-brand pl-6 md:pl-10">
      <p className="font-display text-[clamp(24px,2.6vw,38px)] leading-[1.5] text-ink">
        {data.text}
      </p>
      {data.cite ? (
        <footer className="mt-5 text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          {data.cite}
        </footer>
      ) : null}
    </blockquote>
  )
}

export function DividerBlock({ data }: { data: DividerData }) {
  if (data.style === 'space') {
    return <div aria-hidden className="h-16 md:h-28" />
  }
  return <hr className="border-t border-line" />
}