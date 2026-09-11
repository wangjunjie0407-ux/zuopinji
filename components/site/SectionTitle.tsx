type SectionTitleProps = {
  index: string
  title: string
}

export function SectionTitle({ index, title }: SectionTitleProps) {
  return (
    <div className="flex items-baseline gap-6">
      <span className="text-meta font-mono text-muted-foreground">{index}</span>
      <h2 className="font-display text-section text-ink">{title}</h2>
    </div>
  )
}