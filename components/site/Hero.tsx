type HeroProps = {
  name: string
  role: string
  tagline: string
}

export function Hero({ name, role, tagline }: HeroProps) {
  return (
    <section className="flex min-h-screen flex-col justify-end px-6 pb-16 md:px-10 md:pb-24">
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        {role}
      </p>
      <h1 className="mt-6 font-display text-hero text-ink">{name}</h1>
      <p className="mt-6 max-w-2xl text-body text-muted-foreground">{tagline}</p>
    </section>
  )
}