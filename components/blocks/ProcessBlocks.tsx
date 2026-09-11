import Image from 'next/image'
import type { AiWorkflowData, StatsData } from '@/lib/blocks/types'

export function AiWorkflowBlock({ data }: { data: AiWorkflowData }) {
  return (
    <ol className="border-t border-line">
      {data.steps.map((step, index) => (
        <li
          key={`${step.step}-${index}`}
          className="grid gap-4 border-b border-line py-8 md:grid-cols-[72px_1fr] md:gap-8 md:py-10"
        >
          <span className="text-meta font-mono tracking-[0.2em] text-brand">
            {String(index + 1).padStart(2, '0')}
          </span>

          <div className="min-w-0">
            <h3 className="font-display text-[clamp(22px,2.2vw,32px)] leading-tight text-ink">
              {step.step}
            </h3>

            {step.tool ? (
              <p className="mt-3 text-meta font-mono uppercase tracking-[0.22em] text-muted-foreground">
                {step.tool}
              </p>
            ) : null}

            {step.note ? (
              <p className="mt-4 max-w-[62ch] text-body leading-[1.9] text-muted-foreground">
                {step.note}
              </p>
            ) : null}

            {step.prompt ? (
              <pre className="mt-5 max-w-[80ch] overflow-x-auto whitespace-pre-wrap border border-line bg-surface p-5 text-meta leading-relaxed text-muted-foreground">
                {step.prompt}
              </pre>
            ) : null}

            {step.image ? (
              <div className="relative mt-6 aspect-video w-full max-w-3xl overflow-hidden bg-surface">
                <Image
                  src={step.image}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 768px"
                  className="object-cover"
                  draggable={false}
                />
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function StatsBlock({ data }: { data: StatsData }) {
  return (
    <ul className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {data.items.map((item, index) => (
        <li key={`${item.label}-${index}`} className="bg-bg px-6 py-7">
          <p className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            {item.label}
          </p>
          <p className="mt-4 font-display text-[clamp(28px,2.6vw,42px)] leading-none text-ink">
            {item.value}
          </p>
        </li>
      ))}
    </ul>
  )
}